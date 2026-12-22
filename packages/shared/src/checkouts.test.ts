import { expect, test } from 'vitest';
import { suggestCheckout } from './checkouts';
import type { Dart, X01Settings } from './match';
import { isPossibleTotal } from './totals';
import { playTurn } from './x01';

const label = ({ segment, multiplier }: Dart) => `${['S', 'D', 'T'][multiplier - 1]}${segment}`;
const suggest = (remaining: number, out: X01Settings['out'], dartsLeft?: number) =>
  suggestCheckout(remaining, out, dartsLeft)?.map(label).join(' ') ?? null;

test.each([
  [170, 'double', 3, 'T20 T20 D25'],
  [167, 'double', 3, 'T20 T19 D25'],
  [160, 'double', 3, 'T20 T20 D20'],
  [100, 'double', 3, 'T20 D20'],
  [60, 'double', 3, 'S20 D20'],
  [40, 'double', 3, 'D20'],
  [3, 'double', 3, 'S1 D1'],
  [2, 'double', 1, 'D1'],
  [60, 'double', 1, null],
  [100, 'double', 1, null],
  [170, 'double', 2, null],
  [169, 'double', 3, null],
  [1, 'double', 3, null],
  [0, 'double', 3, null],
  [501, 'double', 3, null],
  [60, 'master', 3, 'T20'],
  [180, 'master', 3, 'T20 T20 T20'],
  [20, 'straight', 3, 'S20'],
  [1, 'straight', 3, 'S1'],
  [40, 'double', 0, null],
] as const)('%d with %s out and %d darts: %s', (remaining, out, dartsLeft, expected) => {
  expect(suggest(remaining, out, dartsLeft)).toBe(expected);
});

test.each(['straight', 'double', 'master'] as const)(
  'every possible %s checkout has a winning suggestion',
  (out) => {
    const settings: X01Settings = {
      startScore: 501,
      doubleIn: false,
      out,
      legsToWin: 1,
      setsToWin: 1,
    };

    for (let remaining = 0; remaining <= 181; remaining += 1) {
      for (const dartsLeft of [1, 2, 3]) {
        const darts = suggestCheckout(remaining, out, dartsLeft);
        expect(darts !== null).toBe(isPossibleTotal(remaining, dartsLeft, out));
        if (!darts) continue;

        expect(darts.length).toBeLessThanOrEqual(dartsLeft);
        expect(playTurn(remaining, { playerId: 'a', darts }, settings).result).toBe('won');
      }
    }
  },
);
