import { expect, test } from 'vitest';
import { dartSchema, matchSchema, playerSchema, turnSchema } from './match';

const player = (id: string) => ({ id, name: `Player ${id}` });
const turn = (playerId: string) => ({ playerId, darts: [{ segment: 20, multiplier: 3 }] });
const settings = { startScore: 501, doubleIn: false, out: 'double', legsToWin: 3, setsToWin: 1 };
const match = (sides: string[][], turns: object[] = []) => ({
  settings,
  sides: sides.map((ids) => ({ players: ids.map(player) })),
  sets: [{ legs: [{ turns }] }],
});

test.each([
  [0, 1, true],
  [20, 3, true],
  [25, 2, true],
  [25, 3, false],
  [0, 2, false],
  [21, 1, false],
  [-1, 1, false],
  [20, 4, false],
  [1.5, 1, false],
])('dart segment %d x%d valid: %s', (segment, multiplier, valid) => {
  expect(dartSchema.safeParse({ segment, multiplier }).success).toBe(valid);
});

const dart = { segment: 5, multiplier: 1 };

test.each([
  ['one dart', { darts: [dart] }, true],
  ['three darts', { darts: [dart, dart, dart] }, true],
  ['no darts', { darts: [] }, false],
  ['four darts', { darts: [dart, dart, dart, dart] }, false],
  ['a total', { total: 180, dartCount: 3 }, true],
  ['an impossible total', { total: 179, dartCount: 3 }, false],
  ['a total too high for two darts', { total: 121, dartCount: 2 }, false],
  ['a total above 180', { total: 181, dartCount: 3 }, false],
  ['a total without dart count', { total: 60 }, false],
  ['darts and a total', { darts: [dart], total: 5, dartCount: 1 }, false],
])('turn with %s', (_name, input, valid) => {
  expect(turnSchema.safeParse({ playerId: 'a', ...input }).success).toBe(valid);
});

test('player name is trimmed and cannot be blank', () => {
  expect(playerSchema.parse({ id: 'a', name: ' Ann ' }).name).toBe('Ann');
  expect(playerSchema.safeParse({ id: 'a', name: '  ' }).success).toBe(false);
});

test.each([
  ['solo', match([['a']], [turn('a')]), true],
  ['1 vs 1', match([['a'], ['b']], [turn('a'), turn('b')]), true],
  [
    '2 vs 2',
    match(
      [
        ['a', 'b'],
        ['c', 'd'],
      ],
      [turn('a'), turn('c')],
    ),
    true,
  ],
  ['8 players', match('a b c d e f g h'.split(' ').map((id) => [id])), true],
  ['9 players', match('a b c d e f g h i'.split(' ').map((id) => [id])), false],
  ['no sides', match([]), false],
  ['no settings', { ...match([['a']]), settings: undefined }, false],
  ['the same player twice', match([['a'], ['a']]), false],
  ['a turn of an unknown player', match([['a']], [turn('x')]), false],
])('match: %s', (_name, input, valid) => {
  expect(matchSchema.safeParse(input).success).toBe(valid);
});
