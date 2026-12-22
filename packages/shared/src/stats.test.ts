import { expect, test } from 'vitest';
import type { Match, Turn } from './match';
import { sideStats } from './stats';

const total = (playerId: string, points: number, dartCount = 3): Turn => ({
  playerId,
  total: points,
  dartCount,
});

const match = (...legs: Turn[][]): Match => ({
  settings: { startScore: 301, doubleIn: false, out: 'double', legsToWin: 2, setsToWin: 1 },
  sides: [
    { players: [{ id: 'a', name: 'A' }] },
    {
      players: [
        { id: 'b', name: 'B' },
        { id: 'c', name: 'C' },
      ],
    },
  ],
  sets: [{ legs: legs.map((turns) => ({ turns })) }],
});

test('a match without turns has no average', () => {
  expect(sideStats(match())).toMatchObject([
    { average: 0, lastTurn: null },
    { average: 0, lastTurn: null },
  ]);
});

test('the average counts thrown darts from every leg and shares them between teammates', () => {
  const stats = sideStats(
    match(
      [total('a', 180), total('b', 60), total('a', 81), total('c', 30), total('a', 40, 1)],
      [total('b', 90), { playerId: 'a', darts: [{ segment: 20, multiplier: 3 }] }],
    ),
  );

  expect(stats[0]?.average).toBeCloseTo((361 / 8) * 3);
  expect(stats[0]?.lastTurn).toEqual({ points: 60, result: 'scored' });
  expect(stats[1]).toMatchObject({ average: 60, lastTurn: { points: 90, result: 'scored' } });
});

test('a bust scores nothing but its darts count', () => {
  const stats = sideStats(match([total('a', 180), total('b', 0), total('a', 120)]));

  expect(stats[0]).toMatchObject({ average: 90, lastTurn: { points: 0, result: 'bust' } });
});
