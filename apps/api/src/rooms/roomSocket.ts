import { randomUUID } from 'node:crypto';
import {
  applyRoomAction,
  isRoomPlaying,
  roomCodeSchema,
  roomRequestSchema,
  type ClientToServerEvents,
  type Room,
  type RoomAction,
  type RoomReply,
  type ServerToClientEvents,
} from '@dartsapp/shared';
import type { Logger } from 'pino';
import type { Server } from 'socket.io';
import type { GameStore } from '@/games/gameStore';
import { recordGame } from '@/games/recordGame';
import { logger } from '@/logger';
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

type RoomServices = { rooms: RoomStore; players: RoomPlayers; games: GameStore; tvs: TvStore };

const act = async (
  { rooms, players, games }: RoomServices,
  payload: unknown,
  log: Logger,
): Promise<RoomReply> => {
  const request = roomRequestSchema.safeParse(payload);
  if (!request.success) return { ok: false, error: 'rejected' };

  const { code, version, action } = request.data;
  const room = await rooms.get(code);
  if (!room) return { ok: false, error: 'not-found' };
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
  io.on('connection', (socket) => {
    socket.on('room:watch', (payload: unknown, reply: Reply) => {
      void answer('room:watch', reply, async () => {
        const code = roomCodeSchema.safeParse(payload);
        if (!code.success) return { ok: false, error: 'not-found' };

        await socket.join(code.data);
        const room = await services.rooms.get(code.data);
        if (room) return { ok: true, room };

        await socket.leave(code.data);
        return { ok: false, error: 'not-found' };
      });
    });

    socket.on('room:act', (payload: unknown, reply: Reply) => {
      void answer('room:act', reply, async (log) => {
        const result = await act(services, payload, log);
        if (result.ok) socket.to(result.room.code).emit('room:state', result.room);
        return result;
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
