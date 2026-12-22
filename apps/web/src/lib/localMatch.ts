import { matchSchema, playMatch, type Match, type X01Settings } from '@dartsapp/shared';

const KEY = 'dartsapp.match';

export const createMatch = (settings: X01Settings, names: string[]): Match => ({
  settings,
  sides: names.map((name, index) => ({ players: [{ id: String(index), name }] })),
  sets: [],
});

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
