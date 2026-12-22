import { DARTS_PER_TURN, turnSchema, type Dart, type Match, type Turn } from './match';
import { playMatch } from './x01';

const replaceTurns = (match: Match, set: number, leg: number, turns: Turn[]): Match => {
  const previousLegs = match.sets[set]?.legs.slice(0, leg) ?? [];
  const legs = turns.length > 0 ? [...previousLegs, { turns }] : previousLegs;
  const previousSets = match.sets.slice(0, set);
  return { ...match, sets: legs.length > 0 ? [...previousSets, { legs }] : previousSets };
};

const currentTurn = (match: Match) => {
  const { next, isTurnOpen } = playMatch(match);
  if (!next) throw new Error('Match is over');

  const turns = match.sets[next.set]?.legs[next.leg]?.turns ?? [];
  return { ...next, turns, isTurnOpen };
};

const addTurn = (match: Match, set: number, leg: number, turns: Turn[], turn: Turn) => {
  const updated = replaceTurns(match, set, leg, [...turns, turnSchema.parse(turn)]);
  playMatch(updated);
  return updated;
};

export const addDart = (match: Match, dart: Dart): Match => {
  const { set, leg, playerId, turns, isTurnOpen } = currentTurn(match);
  const open = isTurnOpen ? turns.at(-1) : undefined;

  if (open && 'darts' in open) {
    const turn = { playerId, darts: [...open.darts, dart] };
    return addTurn(match, set, leg, turns.slice(0, -1), turn);
  }
  return addTurn(match, set, leg, turns, { playerId, darts: [dart] });
};

export const addTotal = (match: Match, total: number, dartCount = DARTS_PER_TURN): Match => {
  const { set, leg, playerId, turns } = currentTurn(match);
  return addTurn(match, set, leg, turns, { playerId, total, dartCount });
};

export const undoMove = (match: Match): Match => {
  const set = match.sets.findLastIndex(({ legs }) => legs.some(({ turns }) => turns.length > 0));
  const legs = match.sets[set]?.legs ?? [];
  const leg = legs.findLastIndex(({ turns }) => turns.length > 0);
  const turns = legs[leg]?.turns ?? [];
  const last = turns.at(-1);
  if (!last) return match;

  const earlier = turns.slice(0, -1);
  if ('darts' in last && last.darts.length > 1) {
    earlier.push({ ...last, darts: last.darts.slice(0, -1) });
  }
  return replaceTurns(match, set, leg, earlier);
};
