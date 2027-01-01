import { z } from 'zod';
import { suggestCheckout } from './checkouts';
import type { Match, Turn } from './match';
import { threeDartAverage } from './stats';
import { playTurn, type X01TurnResult } from './x01';

const TURNS_IN_FIRST_NINE = 3;

export type PlayedTurn = X01TurnResult & {
  turn: Turn;
  side: number;
  before: number;
  points: number;
  dartCount: number;
};

export type PlayedLeg = { set: number; leg: number; turns: PlayedTurn[]; winner: number };

const countSchema = z.int().min(0);

export const sideDetailsSchema = z.object({
  firstNineAverage: z.number(),
  tons: z.object({ from100: countSchema, from140: countSchema, max: countSchema }),
  checkouts: z.object({ hit: countSchema, tried: countSchema }),
});

export type SideDetails = z.infer<typeof sideDetailsSchema>;

export type SideLeg = { turns: PlayedTurn[]; settings: Match['settings'] };

export const playedLegs = ({ sides, sets, settings }: Match): PlayedLeg[] =>
  sets.flatMap(({ legs }, set) =>
    legs.map((leg, index) => {
      const remaining: number[] = sides.map(() => settings.startScore);
      const turns = leg.turns.map((turn): PlayedTurn => {
        const side = sides.findIndex(({ players }) => players.some((p) => p.id === turn.playerId));
        const before = remaining[side] ?? settings.startScore;
        const played = playTurn(before, turn, settings);
        remaining[side] = played.remaining;
        const dartCount = 'darts' in turn ? turn.darts.length : turn.dartCount;
        return { ...played, turn, side, before, dartCount, points: before - played.remaining };
      });
      const winner = turns.find(({ result }) => result === 'won')?.side ?? -1;
      return { set, leg: index, turns, winner };
    }),
  );

export const averageOf = (turns: PlayedTurn[]) =>
  threeDartAverage(
    turns.reduce((sum, { points }) => sum + points, 0),
    turns.reduce((sum, { dartCount }) => sum + dartCount, 0),
  );

const checkoutTries = ({ turn, before }: PlayedTurn, settings: Match['settings']) => {
  if (!('darts' in turn)) return 0;
  return turn.darts.filter((_, index) => {
    const thrown = { playerId: turn.playerId, darts: turn.darts.slice(0, index) };
    return suggestCheckout(playTurn(before, thrown, settings).remaining, settings.out, 1) !== null;
  }).length;
};

export const sideLegs = (match: Match, side: number): SideLeg[] =>
  playedLegs(match).map(({ turns }) => ({
    turns: turns.filter((turn) => turn.side === side),
    settings: match.settings,
  }));

export const detailsOf = (legs: SideLeg[]): SideDetails => {
  const turns = legs.flatMap((leg) => leg.turns);
  const countBetween = (from: number, to: number) =>
    turns.filter(({ points }) => points >= from && points < to).length;

  return {
    firstNineAverage: averageOf(legs.flatMap((leg) => leg.turns.slice(0, TURNS_IN_FIRST_NINE))),
    tons: {
      from100: countBetween(100, 140),
      from140: countBetween(140, 180),
      max: countBetween(180, 181),
    },
    checkouts: {
      hit: turns.filter(({ turn, result }) => 'darts' in turn && result === 'won').length,
      tried: legs
        .flatMap((leg) => leg.turns.map((turn) => checkoutTries(turn, leg.settings)))
        .reduce((sum, tries) => sum + tries, 0),
    },
  };
};

export const sideDetails = (match: Match): SideDetails[] =>
  match.sides.map((_, side) => detailsOf(sideLegs(match, side)));
