import type { Room } from '@dartsapp/shared';
import type { Logger } from 'pino';
import type { GameStore } from '@/games/gameStore';

export const recordGame = async (log: Logger, games: GameStore, before: Room, after: Room) => {
  try {
    await games.record(before, after);
  } catch (err) {
    log.error({ err, code: after.code }, 'Game was not recorded');
  }
};
