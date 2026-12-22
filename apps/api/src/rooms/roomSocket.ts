import { randomUUID } from 'node:crypto';
import {
  applyRoomAction,
  controlAnswerSchema,
  controlAskSchema,
  isRoomPlaying,
  matchActionSchema,
  roomCodeSchema,
  roomRequestSchema,
  type ClientToServerEvents,
  type Room,
  type RoomAccess,
  type RoomAction,
  type RoomReply,
  type ServerToClientEvents,
} from '@dartsapp/shared';
import type { Logger } from 'pino';
import type { Server } from 'socket.io';
import type { GameStore } from '@/games/gameStore';
import { recordGame } from '@/games/recordGame';
import { logger } from '@/logger';
import { accessChannel, deviceIdOf, type AccessStore } from '@/rooms/accessStore';
import type { RoomPlayers } from '@/rooms/roomPlayers';
import type { RoomStore } from '@/rooms/roomStore';
import { tvChannel, type TvStore } from '@/rooms/tvStore';

export type RoomServer = Server<ClientToServerEvents, ServerToClientEvents>;

const tryAction = (room: Room, action: RoomAction) => {
  try {
    return applyRoomAction(room, action);
  } catch {
    return null;
  }
};

type RoomServices = {
  rooms: RoomStore;
  players: RoomPlayers;
  games: GameStore;
  tvs: TvStore;
  access: AccessStore;
};

const isAllowed = (role: RoomAccess['role'], action: RoomAction) =>
  role === 'player' ||
  action.type === 'join' ||
  (role === 'granted' && matchActionSchema.safeParse(action).success);

const act = async (
  { rooms, players, games, access }: RoomServices,
  device: string | null,
  payload: unknown,
  log: Logger,
): Promise<RoomReply> => {
  const request = roomRequestSchema.safeParse(payload);
  if (!request.success) return { ok: false, error: 'rejected' };

  const { code, version, action } = request.data;
  const room = await rooms.get(code);
  if (!room) return { ok: false, error: 'not-found' };
  if (!device || !isAllowed((await access.get(code, device)).role, action)) {
    return { ok: false, error: 'forbidden', room };
  }
  if (room.version !== version) return { ok: false, error: 'conflict', room };

  let changed = tryAction(room, action);
  if (!changed) return { ok: false, error: 'rejected', room };

  const isJoining = action.type === 'join';
  const isStarting = !isRoomPlaying(room) && isRoomPlaying(changed);
  if (changed.ownerId && (isJoining || isStarting)) {
    changed = { ...changed, match: await players.linkAccounts(changed.match) };
    const busy = await players.findBusy(changed.match, code);
    if (busy) return { ok: false, error: 'player-busy', room, busy };
    if (isStarting) await players.markPlaying(changed.match, code);
  }
  if (await rooms.save(changed, version)) {
    await access.keep(code);
    await recordGame(log, games, room, changed);
    return { ok: true, room: changed };
  }

  const current = await rooms.get(code);
  return current
    ? { ok: false, error: 'conflict', room: current }
    : { ok: false, error: 'not-found' };
};

type Reply = ((reply: RoomReply) => void) | undefined;

const answer = async (
  event: keyof ClientToServerEvents,
  reply: Reply,
  work: (log: Logger) => Promise<RoomReply>,
) => {
  if (typeof reply !== 'function') return;
  const log = logger.child({ requestId: randomUUID(), event });
  try {
    const result = await work(log);
    log.debug(
      { code: result.room?.code, error: result.ok ? undefined : result.error },
      'Room request',
    );
    reply(result);
  } catch (err) {
    log.error({ err }, 'Room request failed');
    reply({ ok: false, error: 'unavailable' });
  }
};

export const handleRooms = (io: RoomServer, services: RoomServices) => {
  const { rooms, access } = services;

  const tell = (code: string, device: string, current: RoomAccess) => {
    io.to(accessChannel(code, device)).emit('room:access', current);
  };

  const tellPlayers = async (code: string) => {
    for (const { device, access: current } of await access.list(code)) {
      if (current.role === 'player') tell(code, device, current);
    }
  };

  const changePlayers = async (code: string, device: string, action: RoomAction, room: Room) => {
    if (action.type === 'join') {
      await access.addPlayer(code, device, room.match.sides.at(-1)?.players[0]?.id);
      await tellPlayers(code);
    }
    if (action.type === 'remove') {
      const removed = await access.removePlayer(code, action.playerId);
      for (const other of removed) tell(code, other, await access.get(code, other));
    }
  };

  io.on('connection', (socket) => {
    const device = deviceIdOf(socket.handshake.auth.device);

    const answerDone = (
      event: 'room:close' | 'control:ask' | 'control:answer',
      reply: ((isDone: boolean) => void) | undefined,
      work: (ownDevice: string) => Promise<boolean>,
    ) => {
      if (typeof reply !== 'function') return;
      const done = device ? work(device) : Promise.resolve(false);
      done.then(reply).catch((err: unknown) => {
        logger.error({ err, event }, 'Room request failed');
        reply(false);
      });
    };

    socket.on('room:watch', (payload: unknown, reply: Reply) => {
      void answer('room:watch', reply, async () => {
        const code = roomCodeSchema.safeParse(payload);
        if (!code.success) return { ok: false, error: 'not-found' };

        await socket.join(code.data);
        if (device) await socket.join(accessChannel(code.data, device));
        const room = await rooms.get(code.data);
        if (room) {
          const noAccess: RoomAccess = { role: null, isWaiting: false, requests: [] };
          return {
            ok: true,
            room,
            access: device ? await access.get(code.data, device) : noAccess,
          };
        }

        await socket.leave(code.data);
        return { ok: false, error: 'not-found' };
      });
    });

    socket.on('room:act', (payload: unknown, reply: Reply) => {
      void answer('room:act', reply, async (log) => {
        const result = await act(services, device, payload, log);
        if (result.ok && device) {
          const { code, action } = roomRequestSchema.parse(payload);
          await changePlayers(code, device, action, result.room);
          socket.to(code).emit('room:state', result.room);
        }
        return result;
      });
    });

    socket.on('room:close', (payload: unknown, reply) => {
      answerDone('room:close', reply, async (ownDevice) => {
        const code = roomCodeSchema.safeParse(payload);
        const room = code.success && (await rooms.get(code.data));
        if (!room || room.isStarted) return false;
        if ((await access.get(room.code, ownDevice)).role !== 'player') return false;
        if (!(await rooms.remove(room))) return false;
        await access.clear(room.code);
        io.to(room.code).emit('room:closed');
        return true;
      });
    });

    socket.on('control:ask', (payload: unknown, reply) => {
      answerDone('control:ask', reply, async (ownDevice) => {
        const ask = controlAskSchema.safeParse(payload);
        if (!ask.success || !(await rooms.get(ask.data.code))) return false;
        const { code, name } = ask.data;
        if (!(await access.ask(code, ownDevice, name))) return false;
        tell(code, ownDevice, await access.get(code, ownDevice));
        await tellPlayers(code);
        return true;
      });
    });

    socket.on('control:answer', (payload: unknown, reply) => {
      answerDone('control:answer', reply, async (ownDevice) => {
        const given = controlAnswerSchema.safeParse(payload);
        if (!given.success) return false;
        const { code, id, isAccepted } = given.data;
        if ((await access.get(code, ownDevice)).role !== 'player') return false;
        const asking = await access.answer(code, id, isAccepted);
        if (asking) tell(code, asking, await access.get(code, asking));
        await tellPlayers(code);
        return asking !== null;
      });
    });

    socket.on('tv:wait', (reply: ((token: string) => void) | undefined) => {
      if (typeof reply !== 'function') return;
      services.tvs
        .create()
        .then(async (token) => {
          await socket.join(tvChannel(token));
          reply(token);
        })
        .catch((err: unknown) => {
          logger.error({ err, event: 'tv:wait' }, 'Room request failed');
        });
    });
  });
};
