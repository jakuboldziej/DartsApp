import { matchSchema, playMatch, type Match } from '@dartsapp/shared';

const KEY = 'dartsapp.match';

export const saveMatch = (match: Match) => {
  localStorage.setItem(KEY, JSON.stringify(match));
};

export const loadMatch = (): Match | null => {
  try {
    const match = matchSchema.parse(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
    playMatch(match);
    return match;
  } catch {
    return null;
  }
};

export const isInProgress = (match: Match) =>
  match.sets.length > 0 && playMatch(match).next !== null;
