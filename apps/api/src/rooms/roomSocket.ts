import {
  applyRoomAction,
  roomCodeSchema,
  roomRequestSchema,
  type ClientToServerEvents,
  type Room,
  type RoomAction,
  type RoomReply,
  type ServerToClientEvents,
} from '@dartsapp/shared';
import type { Server } from 'socket.io';
import type { GameStore } from '@/games/gameStore';
import type { RoomStore } from '@/rooms/roomStore';

export type RoomServer = Server<ClientToServerEvents, ServerToClientEvents>;

const tryAction = (room: Room, action: RoomAction) => {
  try {
    return applyRoomAction(room, action);
  } catch {
    return null;
  }
};

const record = async (games: GameStore, before: Room, after: Room) => {
  try {
    await games.record(before, after);
  } catch (error) {
    console.error(`Game of room ${after.code} was not recorded`, error);
  }
};

const act = async (rooms: RoomStore, games: GameStore, payload: unknown): Promise<RoomReply> => {
  const request = roomRequestSchema.safeParse(payload);
  if (!request.success) return { ok: false, error: 'rejected' };

  const { code, version, action } = request.data;
  const room = await rooms.get(code);
  if (!room) return { ok: false, error: 'not-found' };
  if (room.version !== version) return { ok: false, error: 'conflict', room };

  const changed = tryAction(room, action);
  if (!changed) return { ok: false, error: 'rejected', room };
  if (await rooms.save(changed, version)) {
    await record(games, room, changed);
    return { ok: true, room: changed };
  }

  const current = await rooms.get(code);
  return current
    ? { ok: false, error: 'conflict', room: current }
    : { ok: false, error: 'not-found' };
};

type Reply = ((reply: RoomReply) => void) | undefined;

const answer = async (reply: Reply, work: () => Promise<RoomReply>) => {
  if (typeof reply !== 'function') return;
  try {
    reply(await work());
  } catch (error) {
    console.error('Room request failed', error);
    reply({ ok: false, error: 'unavailable' });
  }
};

export const handleRooms = (io: RoomServer, rooms: RoomStore, games: GameStore) => {
  io.on('connection', (socket) => {
    socket.on('room:watch', (payload: unknown, reply: Reply) => {
      void answer(reply, async () => {
        const code = roomCodeSchema.safeParse(payload);
        if (!code.success) return { ok: false, error: 'not-found' };

        await socket.join(code.data);
        const room = await rooms.get(code.data);
        if (room) return { ok: true, room };

        await socket.leave(code.data);
        return { ok: false, error: 'not-found' };
      });
    });

    socket.on('room:act', (payload: unknown, reply: Reply) => {
      void answer(reply, async () => {
        const result = await act(rooms, games, payload);
        if (result.ok) socket.to(result.room.code).emit('room:state', result.room);
        return result;
      });
    });
  });
};
