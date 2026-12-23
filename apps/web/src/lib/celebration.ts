import { playMatch, sideStats, undoMove, type Match } from '@dartsapp/shared';
import { useState } from 'react';

const HIGHEST_TURN = 180;

export type Celebration = 'leg' | 'highest-turn';

export const lastLegWinner = (match: Match) => {
  const before = playMatch(undoMove(match));
  const after = playMatch(match);
  return match.sides.findIndex(
    (_, side) =>
      (after.setsWon[side] ?? 0) > (before.setsWon[side] ?? 0) ||
      (after.legsWon[side] ?? 0) > (before.legsWon[side] ?? 0),
  );
};

export const thrownDarts = (match: Match) =>
  sideStats(match).reduce((sum, { darts }) => sum + darts, 0);

export const celebrationOf = (match: Match): Celebration | null => {
  if (lastLegWinner(match) !== -1) return 'leg';
  const playerId = match.sets.at(-1)?.legs.at(-1)?.turns.at(-1)?.playerId;
  const side = match.sides.findIndex(({ players }) => players.some(({ id }) => id === playerId));
  return sideStats(match)[side]?.lastTurn?.points === HIGHEST_TURN ? 'highest-turn' : null;
};

export const useCelebration = (match: Match) => {
  const darts = thrownDarts(match);
  const [shown, setShown] = useState<{ darts: number; celebration: Celebration | null }>({
    darts,
    celebration: null,
  });
  if (darts !== shown.darts) {
    setShown({ darts, celebration: darts > shown.darts ? celebrationOf(match) : null });
  }
  return shown;
};
