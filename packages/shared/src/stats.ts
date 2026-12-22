import type { Match } from './match';
import { playTurn, type X01TurnResult } from './x01';

export type SideStats = {
  points: number;
  darts: number;
  bestTurn: number;
  checkout: number;
  average: number;
  lastTurn: { points: number; result: X01TurnResult['result'] } | null;
};

export const threeDartAverage = (points: number, darts: number) =>
  darts === 0 ? 0 : (points / darts) * 3;

export const sideStats = ({ sides, sets, settings }: Match): SideStats[] =>
  sides.map(({ players }) => {
    const ids = players.map(({ id }) => id);
    let scored = 0;
    let dartsThrown = 0;
    let bestTurn = 0;
    let checkout = 0;
    let lastTurn: SideStats['lastTurn'] = null;

    for (const { turns } of sets.flatMap(({ legs }) => legs)) {
      let remaining: number = settings.startScore;

      for (const turn of turns.filter(({ playerId }) => ids.includes(playerId))) {
        const played = playTurn(remaining, turn, settings);
        const points = remaining - played.remaining;
        scored += points;
        dartsThrown += 'darts' in turn ? turn.darts.length : turn.dartCount;
        bestTurn = Math.max(bestTurn, points);
        if (played.result === 'won') checkout = Math.max(checkout, points);
        lastTurn = { points, result: played.result };
        remaining = played.remaining;
      }
    }

    return {
      points: scored,
      darts: dartsThrown,
      bestTurn,
      checkout,
      average: threeDartAverage(scored, dartsThrown),
      lastTurn,
    };
  });
