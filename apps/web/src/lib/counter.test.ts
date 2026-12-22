import { expect, test } from 'vitest';
import { COUNTER_MS, counterValue } from './counter';

test.each([
  [501, 441],
  [441, 501],
])('the counter goes from %i to %i without passing the target', (from, to) => {
  const values = [-5, 0, 100, 300, COUNTER_MS, COUNTER_MS * 2].map((elapsed) =>
    counterValue(from, to, elapsed),
  );
  const sorted = [...values].sort((a, b) => (from > to ? b - a : a - b));

  expect(values).toEqual(sorted);
  expect(values.slice(0, 2)).toEqual([from, from]);
  expect(values.slice(-2)).toEqual([to, to]);
});
