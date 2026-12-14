import { expect, test } from 'vitest';
import type { Dart, Turn } from './match';
import { playLeg, playTurn, x01SettingsSchema, type X01Settings } from './x01';

const doubleOut: X01Settings = { startScore: 501, doubleIn: false, out: 'double' };
const straightOut: X01Settings = { ...doubleOut, out: 'straight' };
const doubleIn: X01Settings = { ...doubleOut, doubleIn: true };

const single = (segment: number): Dart => ({ segment, multiplier: 1 });
const double = (segment: number): Dart => ({ segment, multiplier: 2 });
const triple = (segment: number): Dart => ({ segment, multiplier: 3 });
const miss = single(0);

const thrown = (...darts: Dart[]): Turn => ({ playerId: 'a', darts });
const total = (points: number): Turn => ({ playerId: 'a', total: points, dartCount: 3 });

test.each([
  ['subtracts every dart', 501, thrown(triple(20), single(5), miss), 436, 'scored'],
  ['leaves 2', 42, thrown(double(20)), 2, 'scored'],
  ['busts below 0', 10, thrown(single(20)), 10, 'bust'],
  ['busts on 1', 21, thrown(single(20)), 21, 'bust'],
  ['busts on 0 without a double', 20, thrown(single(20)), 20, 'bust'],
  ['bust undoes earlier darts', 50, thrown(single(20), triple(20)), 50, 'bust'],
  ['ignores darts after a bust', 10, thrown(single(20), double(5)), 10, 'bust'],
  ['wins on a double', 40, thrown(double(20)), 0, 'won'],
  ['wins on the bull', 170, thrown(triple(20), triple(20), double(25)), 0, 'won'],
  ['ignores darts after a win', 40, thrown(double(20), single(5)), 0, 'won'],
  ['subtracts a total', 501, total(100), 401, 'scored'],
  ['busts on a total leaving 1', 61, total(60), 61, 'bust'],
  ['wins on a total', 100, total(100), 0, 'won'],
])('double out %s', (_name, before, turn, remaining, result) => {
  expect(playTurn(before, turn, doubleOut)).toEqual({ remaining, result });
});

test.each([
  ['wins on a single', 20, thrown(single(20)), 0, 'won'],
  ['wins on a triple', 60, thrown(triple(20)), 0, 'won'],
  ['leaves 1', 21, thrown(single(20)), 1, 'scored'],
  ['wins from 1', 1, thrown(single(1)), 0, 'won'],
  ['busts below 0', 10, thrown(single(20)), 10, 'bust'],
  ['leaves 1 on a total', 61, total(60), 1, 'scored'],
])('straight out %s', (_name, before, turn, remaining, result) => {
  expect(playTurn(before, turn, straightOut)).toEqual({ remaining, result });
});

test.each([
  ['ignores darts without a double', 501, thrown(triple(20), single(20), miss), 501],
  ['counts from the first double', 501, thrown(single(20), double(10), single(5)), 476],
  ['opens on the bull', 501, thrown(double(25), triple(20)), 391],
  ['counts every dart once opened', 461, thrown(single(20)), 441],
  ['opens on a total', 501, total(60), 441],
  ['stays closed on a total of 0', 501, total(0), 501],
])('double in %s', (_name, before, turn, remaining) => {
  expect(playTurn(before, turn, doubleIn)).toEqual({ remaining, result: 'scored' });
});

const side = (...ids: string[]) => ({ players: ids.map((id) => ({ id, name: id })) });
const by = (playerId: string, turn: Turn): Turn => ({ ...turn, playerId });

test('a leg without turns starts at the start score', () => {
  expect(playLeg([side('a'), side('b')], [], doubleOut)).toEqual({
    remaining: [501, 501],
    winner: null,
  });
});

test('a nine-darter wins the leg and later turns do not count', () => {
  const max = thrown(triple(20), triple(20), triple(20));
  const turns = [
    by('a', max),
    by('b', total(60)),
    by('a', max),
    by('b', total(45)),
    by('a', thrown(triple(20), triple(19), double(12))),
    by('b', total(100)),
  ];
  expect(playLeg([side('a'), side('b')], turns, doubleOut)).toEqual({
    remaining: [0, 396],
    winner: 0,
  });
});

test('teammates share one score', () => {
  const turns = [by('a', total(100)), by('c', total(60)), by('b', total(40))];
  expect(playLeg([side('a', 'b'), side('c', 'd')], turns, doubleOut)).toEqual({
    remaining: [361, 441],
    winner: null,
  });
});

test('a turn of an unknown player is rejected', () => {
  expect(() => playLeg([side('a')], [by('x', total(60))], doubleOut)).toThrow();
});

test.each([
  ['double out', doubleOut, true],
  ['straight out', straightOut, true],
  ['an unknown out', { ...doubleOut, out: 'triple' }, false],
  ['an unsupported start score', { ...doubleOut, startScore: 101 }, false],
])('settings with %s', (_name, input, valid) => {
  expect(x01SettingsSchema.safeParse(input).success).toBe(valid);
});
