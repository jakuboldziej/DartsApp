import { z } from 'zod';
import {
  DARTS_PER_TURN,
  dartSchema,
  MAX_PLAYERS,
  turnSchema,
  type Dart,
  type Match,
  type Side,
  type Turn,
  type X01Settings,
} from './match';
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

export const matchSteps = (match: Match): Match[] => {
  const steps = [match];
  let current = match;
  for (let earlier = undoMove(current); earlier !== current; earlier = undoMove(current)) {
    steps.push(earlier);
    current = earlier;
  }
  return steps.reverse();
};

export const createMatch = (
  settings: X01Settings,
  names: string[],
  isRandomOrder?: boolean,
): Match => ({
  settings,
  sides: names.map((name, index) => ({ players: [{ id: String(index), name }] })),
  sets: [],
  isRandomOrder,
});

export const matchActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('dart'), dart: dartSchema }),
  z.object({ type: z.literal('total'), total: z.int(), dartCount: z.int() }),
  z.object({ type: z.literal('undo') }),
  z.object({
    type: z.literal('rematch'),
    order: z.array(z.string()).max(MAX_PLAYERS).optional(),
  }),
]);

export type MatchAction = z.infer<typeof matchActionSchema>;

const inOrder = (sides: Side[], playerIds: string[]) => {
  const position = ({ players }: Side) => playerIds.indexOf(players[0]?.id ?? '');
  return sides.toSorted((a, b) => position(a) - position(b));
};

export const applyMatchAction = (match: Match, action: MatchAction): Match => {
  switch (action.type) {
    case 'dart':
      return addDart(match, action.dart);
    case 'total':
      return addTotal(match, action.total, action.dartCount);
    case 'undo':
      return undoMove(match);
    case 'rematch':
      if (playMatch(match).next) throw new Error('Match is not over');
      return { ...match, sides: inOrder(match.sides, action.order ?? []), sets: [] };
  }
};
