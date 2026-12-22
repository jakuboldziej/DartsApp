import type { Match } from './match';
import { playTurn, type X01TurnResult } from './x01';

export type SideStats = {
  average: number;
  lastTurn: { points: number; result: X01TurnResult['result'] } | null;
};

export const sideStats = ({ sides, sets, settings }: Match): SideStats[] =>
  sides.map(({ players }) => {
    const ids = players.map(({ id }) => id);
    let scored = 0;
    let dartsThrown = 0;
    let lastTurn: SideStats['lastTurn'] = null;

    for (const { turns } of sets.flatMap(({ legs }) => legs)) {
      let remaining: number = settings.startScore;

      for (const turn of turns.filter(({ playerId }) => ids.includes(playerId))) {
        const played = playTurn(remaining, turn, settings);
        const points = remaining - played.remaining;
        scored += points;
        dartsThrown += 'darts' in turn ? turn.darts.length : turn.dartCount;
        lastTurn = { points, result: played.result };
        remaining = played.remaining;
      }
    }

    return { average: dartsThrown === 0 ? 0 : (scored / dartsThrown) * 3, lastTurn };
  });
