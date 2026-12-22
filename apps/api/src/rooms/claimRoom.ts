import { isRoomPlaying, type BusyPlayer, type Room } from '@dartsapp/shared';
import type { Logger } from 'pino';
import type { GameStore } from '@/games/gameStore';
import { recordGame } from '@/games/recordGame';
import type { RoomPlayers } from '@/rooms/roomPlayers';
import type { RoomStore } from '@/rooms/roomStore';

const MAX_ATTEMPTS = 5;

type ClaimServices = { rooms: RoomStore; players: RoomPlayers; games: GameStore };

export const claimRoom = async (
  { rooms, players, games }: ClaimServices,
  code: string,
  userId: string,
  log: Logger,
): Promise<{ room: Room } | { busy: BusyPlayer } | 'not-found'> => {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const room = await rooms.get(code);
    if (!room) return 'not-found';
    if (room.ownerId) return { room };

    const match = await players.linkAccounts(room.match);
    const claimed = { ...room, match, ownerId: userId, version: room.version + 1 };
    if (isRoomPlaying(claimed)) {
      const busy = await players.findBusy(match, code);
      if (busy) return { busy };
      await players.markPlaying(match, code);
    }
    if (await rooms.save(claimed, room.version)) {
      await recordGame(log, games, room, claimed);
      return { room: claimed };
    }
  }
  throw new Error('Room kept changing');
};
