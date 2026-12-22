import { expect, test } from 'vitest';
import { isPossibleTotal, isPossibleTotalWithDouble } from './totals';

const impossible = (check: typeof isPossibleTotal, dartCount: number, max: number) =>
  Array.from({ length: max + 1 }, (_, total) => total).filter((total) => !check(total, dartCount));

test('three darts cannot score these totals', () => {
  expect(impossible(isPossibleTotal, 3, 180)).toEqual([
    163, 166, 169, 172, 173, 175, 176, 178, 179,
  ]);
});

test('three darts with a double cannot score these totals', () => {
  expect(impossible(isPossibleTotalWithDouble, 3, 170)).toEqual([
    0, 1, 159, 162, 163, 165, 166, 168, 169,
  ]);
});

test.each([
  [60, 1, true],
  [59, 1, false],
  [120, 2, true],
  [121, 2, false],
])('total %d with %d darts possible: %s', (total, dartCount, possible) => {
  expect(isPossibleTotal(total, dartCount)).toBe(possible);
});
