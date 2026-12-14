import { DARTS_PER_TURN, type Match, type Side, type Turn, type X01Settings } from './match';

export type X01TurnResult = { remaining: number; result: 'scored' | 'bust' | 'won' };

export type X01LegState = {
  remaining: number[];
  winner: number | null;
  nextPlayerId: string | null;
};

export type X01MatchState = {
  remaining: number[];
  legsWon: number[];
  setsWon: number[];
  winner: number | null;
  next: { set: number; leg: number; playerId: string } | null;
};

export const playTurn = (
  remaining: number,
  turn: Turn,
  { startScore, doubleIn, out }: X01Settings,
): X01TurnResult => {
  const throws =
    'darts' in turn
      ? turn.darts.map(({ segment, multiplier }) => ({
          points: segment * multiplier,
          isDouble: multiplier === 2,
        }))
      : [{ points: turn.total, isDouble: true }];
  const lowestPlayable = out === 'double' ? 2 : 1;
  let left = remaining;

  for (const { points, isDouble } of throws) {
    if (doubleIn && left === startScore && !isDouble) continue;

    left -= points;
    if (left === 0 && (out === 'straight' || isDouble)) return { remaining: 0, result: 'won' };
    if (left < lowestPlayable) return { remaining, result: 'bust' };
  }

  return { remaining: left, result: 'scored' };
};

const throwerAt = (sides: Side[], startingSide: number, turnIndex: number) => {
  const side = (startingSide + turnIndex) % sides.length;
  const players = sides[side]?.players ?? [];
  const player = players[Math.floor(turnIndex / sides.length) % players.length];
  if (!player) throw new Error('Side without players');
  return { side, playerId: player.id };
};

export const playLeg = (
  sides: Side[],
  turns: Turn[],
  settings: X01Settings,
  startingSide = 0,
): X01LegState => {
  const remaining: number[] = sides.map(() => settings.startScore);
  let finishedTurns = 0;

  for (const [index, turn] of turns.entries()) {
    const { side, playerId } = throwerAt(sides, startingSide, index);
    if (turn.playerId !== playerId || finishedTurns !== index) throw new Error('Turn out of order');

    const played = playTurn(remaining[side] ?? settings.startScore, turn, settings);
    remaining[side] = played.remaining;
    if (played.result === 'won') return { remaining, winner: side, nextPlayerId: null };

    const isUnfinished =
      played.result === 'scored' && 'darts' in turn && turn.darts.length < DARTS_PER_TURN;
    if (!isUnfinished) finishedTurns += 1;
  }

  const { playerId: nextPlayerId } = throwerAt(sides, startingSide, finishedTurns);
  return { remaining, winner: null, nextPlayerId };
};

const addWin = (wins: number[], side: number) =>
  wins.map((count, index) => (index === side ? count + 1 : count));

export const playMatch = ({ sides, sets, settings }: Match): X01MatchState => {
  const noWins = sides.map(() => 0);
  let setsWon = noWins;
  let legsWon = noWins;
  let position = { set: 0, leg: 0 };
  let current = playLeg(sides, [], settings);

  for (const [set, { legs }] of sets.entries()) {
    for (const [leg, { turns }] of legs.entries()) {
      if (current.winner !== null || set !== position.set || leg !== position.leg) {
        throw new Error('Leg out of order');
      }

      current = playLeg(sides, turns, settings, set + leg);
      const { winner } = current;
      if (winner === null) continue;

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

  const { remaining, winner, nextPlayerId } = current;
  const next = nextPlayerId === null ? null : { ...position, playerId: nextPlayerId };
  return { remaining, legsWon, setsWon, winner, next };
};
