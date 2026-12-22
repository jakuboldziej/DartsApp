import { expect, test } from 'vitest';
import type { X01Settings } from './match';
import { isPossibleTotal } from './totals';

const impossible = (max: number, out?: X01Settings['out']) =>
  Array.from({ length: max + 1 }, (_, total) => total).filter(
    (total) => !isPossibleTotal(total, 3, out),
  );

test('three darts cannot score these totals', () => {
  expect(impossible(180)).toEqual([163, 166, 169, 172, 173, 175, 176, 178, 179]);
});

test('three darts with a double cannot score these totals', () => {
  expect(impossible(170, 'double')).toEqual([0, 1, 159, 162, 163, 165, 166, 168, 169]);
});

test('three darts with a double or triple cannot score these totals', () => {
  expect(impossible(180, 'master')).toEqual([0, 1, 163, 166, 169, 172, 173, 175, 176, 178, 179]);
});

test('a dart count outside a turn cannot score', () => {
  expect(isPossibleTotal(0, 0)).toBe(false);
  expect(isPossibleTotal(0, 4)).toBe(false);
});

test.each([
  [60, 1, true],
  [59, 1, false],
  [120, 2, true],
  [121, 2, false],
])('total %d with %d darts possible: %s', (total, dartCount, possible) => {
  expect(isPossibleTotal(total, dartCount)).toBe(possible);
});
