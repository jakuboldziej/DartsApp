import { gameSides, playMatch, type GameSide, type Match } from '@dartsapp/shared';

type SavedMatch = Pick<Match, 'settings' | 'sets'> & { sides: GameSide[] };

const RESULT_FIELDS = ['place', 'points', 'darts', 'bestTurn', 'checkout'] as const;

export const recalculateSides = (match: SavedMatch): GameSide[] => {
  if (playMatch(match).next !== null) throw new Error('Saved throws do not finish the game');
  return gameSides(match);
};

export const hasSameResults = (a: GameSide[], b: GameSide[]) =>
  a.every((side, index) => RESULT_FIELDS.every((field) => side[field] === b[index]?.[field]));
