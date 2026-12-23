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

export type SideDetails = {
  firstNineAverage: number;
  tons: { from100: number; from140: number; max: number };
  checkouts: { hit: number; tried: number };
};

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

export const sideDetails = (match: Match): SideDetails[] => {
  const legs = playedLegs(match);

  return match.sides.map((_, side) => {
    const turnsByLeg = legs.map(({ turns }) => turns.filter((turn) => turn.side === side));
    const turns = turnsByLeg.flat();
    const countBetween = (from: number, to: number) =>
      turns.filter(({ points }) => points >= from && points < to).length;

    return {
      firstNineAverage: averageOf(turnsByLeg.flatMap((own) => own.slice(0, TURNS_IN_FIRST_NINE))),
      tons: {
        from100: countBetween(100, 140),
        from140: countBetween(140, 180),
        max: countBetween(180, 181),
      },
      checkouts: {
        hit: turns.filter(({ turn, result }) => 'darts' in turn && result === 'won').length,
        tried: turns.reduce((sum, turn) => sum + checkoutTries(turn, match.settings), 0),
      },
    };
  });
};
