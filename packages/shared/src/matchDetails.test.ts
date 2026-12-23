import { expect, test } from 'vitest';
import type { Dart, Match } from './match';
import { averageOf, playedLegs, sideDetails } from './matchDetails';
import { addDart, addTotal, createMatch, matchSteps } from './moves';

const settings: Match['settings'] = {
  startScore: 301,
  doubleIn: false,
  out: 'double',
  legsToWin: 2,
  setsToWin: 1,
};
const dart = (segment: Dart['segment'], multiplier: Dart['multiplier'] = 1): Dart => ({
  segment,
  multiplier,
});
const T20 = dart(20, 3);
const miss = dart(0);
const throwAll = (match: Match, ...entries: (Dart | number)[]) =>
  entries.reduce<Match>(
    (state, entry) => (typeof entry === 'number' ? addTotal(state, entry) : addDart(state, entry)),
    match,
  );

const firstLeg = throwAll(
  createMatch(settings, ['Ania', 'Marek']),
  ...[T20, T20, T20],
  140,
  ...[T20, dart(19, 1), dart(2)],
  100,
  ...[miss, dart(20), miss],
  180,
  ...[dart(10), dart(5, 2)],
);

test('a leg keeps who threw, what was scored and what was left', () => {
  const [leg] = playedLegs(firstLeg);

  expect(leg).toMatchObject({ set: 0, leg: 0, winner: 0 });
  expect(
    leg?.turns.map(({ side, points, remaining, result }) => [side, points, remaining, result]),
  ).toEqual([
    [0, 180, 121, 'scored'],
    [1, 140, 161, 'scored'],
    [0, 81, 40, 'scored'],
    [1, 100, 61, 'scored'],
    [0, 20, 20, 'scored'],
    [1, 0, 61, 'bust'],
    [0, 20, 0, 'won'],
  ]);
  expect(averageOf(leg?.turns.filter(({ side }) => side === 1) ?? [])).toBe(80);
});

test('steps lead from an empty match to the last throw, dart by dart or turn by turn', () => {
  const start = createMatch(settings, ['Ania', 'Marek']);
  const afterDart = addDart(start, T20);
  const afterTurn = addDart(addDart(afterDart, miss), miss);
  const afterTotal = addTotal(afterTurn, 100);

  expect(matchSteps(afterTotal)).toEqual([
    start,
    afterDart,
    addDart(afterDart, miss),
    afterTurn,
    afterTotal,
  ]);
  expect(matchSteps(start)).toEqual([start]);
});

test('details count high turns, first nine darts and darts thrown at a double', () => {
  expect(sideDetails(firstLeg)).toEqual([
    {
      firstNineAverage: (281 / 9) * 3,
      tons: { from100: 0, from140: 0, max: 1 },
      checkouts: { hit: 1, tried: 5 },
    },
    {
      firstNineAverage: 80,
      tons: { from100: 1, from140: 1, max: 0 },
      checkouts: { hit: 0, tried: 0 },
    },
  ]);
});
