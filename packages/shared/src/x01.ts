import { canFinishOn, pointsOf } from './board';
import { DARTS_PER_TURN, type Match, type Side, type Turn, type X01Settings } from './match';
import { isPossibleTotal } from './totals';

export type X01TurnResult = { remaining: number; result: 'scored' | 'bust' | 'won' };

export type X01LegState = {
  remaining: number[];
  darts: number[];
  places: number[];
  nextPlayerId: string | null;
  isTurnOpen: boolean;
};

export type X01MatchState = {
  remaining: number[];
  legDarts: number[];
  legPlaces: number[];
  legsWon: number[];
  setsWon: number[];
  places: number[];
  next: { set: number; leg: number; playerId: string } | null;
  isTurnOpen: boolean;
};

export const playTurn = (
  remaining: number,
  turn: Turn,
  { startScore, doubleIn, out }: X01Settings,
): X01TurnResult => {
  const throws =
    'darts' in turn
      ? turn.darts.map((dart) => ({
          points: pointsOf(dart),
          opens: dart.multiplier === 2,
          finishes: canFinishOn(dart, out),
        }))
      : [
          {
            points: turn.total,
            opens: isPossibleTotal(turn.total, turn.dartCount, 'double'),
            finishes: isPossibleTotal(turn.total, turn.dartCount, out),
          },
        ];
  const lowestPlayable = out === 'straight' ? 1 : 2;
  let left = remaining;

  for (const { points, opens, finishes } of throws) {
    if (doubleIn && left === startScore && !opens) continue;

    left -= points;
    if (left === 0 && finishes) return { remaining: 0, result: 'won' };
    if (left < lowestPlayable) return { remaining, result: 'bust' };
  }

  return { remaining: left, result: 'scored' };
};

const playerAt = (sides: Side[], side: number, turnsTaken: number) => {
  const players = sides[side]?.players ?? [];
  const player = players[turnsTaken % players.length];
  if (!player) throw new Error('Side without players');
  return player.id;
};

export const isWinnerOnly = ({
  settings,
  sides,
}: {
  settings: X01Settings;
  sides: readonly unknown[];
}) => settings.winnerOnly === true && sides.length > 2;

export const playLeg = (
  sides: Side[],
  turns: Turn[],
  settings: X01Settings,
  startingSide = 0,
): X01LegState => {
  const remaining: number[] = sides.map(() => settings.startScore);
  const darts = sides.map(() => 0);
  const turnsTaken = sides.map(() => 0);
  const places: number[] = [];
  let side = startingSide % sides.length;
  let nextPlayerId = playerAt(sides, side, 0);
  let isTurnOpen = false;

  for (const turn of turns) {
    if (isTurnOpen || turn.playerId !== nextPlayerId) throw new Error('Turn out of order');

    const played = playTurn(remaining[side] ?? settings.startScore, turn, settings);
    remaining[side] = played.remaining;

    const dartCount = 'darts' in turn ? turn.darts.length : turn.dartCount;
    darts[side] = (darts[side] ?? 0) + dartCount;
    isTurnOpen = played.result === 'scored' && dartCount < DARTS_PER_TURN;
    if (isTurnOpen && 'total' in turn) throw new Error('Total of an unfinished turn');
    if (isTurnOpen) continue;

    if (played.result === 'won') {
      places.push(side);
      if (isWinnerOnly({ settings, sides })) {
        return { remaining, darts, places, nextPlayerId: null, isTurnOpen };
      }
      if (places.length >= sides.length - 1) {
        const last = [...sides.keys()].filter((index) => !places.includes(index));
        return { remaining, darts, places: [...places, ...last], nextPlayerId: null, isTurnOpen };
      }
    }

    turnsTaken[side] = (turnsTaken[side] ?? 0) + 1;
    do side = (side + 1) % sides.length;
    while (places.includes(side));
    nextPlayerId = playerAt(sides, side, turnsTaken[side] ?? 0);
  }

  return { remaining, darts, places, nextPlayerId, isTurnOpen };
};

const addWin = (wins: number[], side: number) =>
  wins.map((count, index) => (index === side ? count + 1 : count));

const rankSides = (lastLegPlaces: number[], setsWon: number[], legsWon: number[]) => {
  const byMost = (wins: number[], a: number, b: number) => (wins[b] ?? 0) - (wins[a] ?? 0);
  return [...lastLegPlaces].sort((a, b) => byMost(setsWon, a, b) || byMost(legsWon, a, b));
};

export const playMatch = ({ sides, sets, settings }: Match): X01MatchState => {
  const noWins = sides.map(() => 0);
  let setsWon = noWins;
  let legsWon = noWins;
  let position = { set: 0, leg: 0 };
  let current = playLeg(sides, [], settings);

  for (const [set, { legs }] of sets.entries()) {
    for (const [leg, { turns }] of legs.entries()) {
      if (current.nextPlayerId === null || set !== position.set || leg !== position.leg) {
        throw new Error('Leg out of order');
      }

      current = playLeg(sides, turns, settings, set + leg);
      const [winner] = current.places;
      if (winner === undefined || current.nextPlayerId !== null) continue;

      legsWon = addWin(legsWon, winner);
      position = { set, leg: leg + 1 };

      if (legsWon[winner] === settings.legsToWin) {
        setsWon = addWin(setsWon, winner);
        if (setsWon[winner] === settings.setsToWin) continue;
        legsWon = noWins;
        position = { set: set + 1, leg: 0 };
      }

      current = playLeg(sides, [], settings, position.set + position.leg);
    }
  }

  const { remaining, darts: legDarts, places: legPlaces, nextPlayerId, isTurnOpen } = current;
  const next = nextPlayerId === null ? null : { ...position, playerId: nextPlayerId };
  const places = next === null ? rankSides(legPlaces, setsWon, legsWon) : [];
  return { remaining, legDarts, legPlaces, legsWon, setsWon, places, next, isTurnOpen };
};
