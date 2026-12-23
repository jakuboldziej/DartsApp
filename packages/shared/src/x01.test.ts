import { expect, test } from 'vitest';
import { x01SettingsSchema, type Dart, type Turn, type X01Settings } from './match';
import { playLeg, playMatch, playTurn } from './x01';

const doubleOut: X01Settings = {
  startScore: 501,
  doubleIn: false,
  out: 'double',
  legsToWin: 2,
  setsToWin: 2,
};
const straightOut: X01Settings = { ...doubleOut, out: 'straight' };
const masterOut: X01Settings = { ...doubleOut, out: 'master' };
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
  ['busts on a total without a checkout', 159, total(159), 159, 'bust'],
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
  ['wins on a triple', 60, thrown(triple(20)), 0, 'won'],
  ['wins on a double', 40, thrown(double(20)), 0, 'won'],
  ['wins on the bull', 50, thrown(double(25)), 0, 'won'],
  ['busts on a single', 20, thrown(single(20)), 20, 'bust'],
  ['busts on the outer bull', 25, thrown(single(25)), 25, 'bust'],
  ['busts on 1', 21, thrown(single(20)), 21, 'bust'],
  ['wins on 180', 180, total(180), 0, 'won'],
  ['busts on a total without a checkout', 163, total(163), 163, 'bust'],
])('master out %s', (_name, before, turn, remaining, result) => {
  expect(playTurn(before, turn, masterOut)).toEqual({ remaining, result });
});

test.each([
  ['a win without a double-in', 301, thrown(triple(20), double(20), single(1)), 260, 'scored'],
  ['a double-in and a miss', 301, thrown(double(1), miss, miss), 299, 'scored'],
])('double in and double out: %s', (_name, before, turn, remaining, result) => {
  const settings: X01Settings = { ...doubleIn, startScore: 301 };
  expect(playTurn(before, turn, settings)).toEqual({ remaining, result });
});

test.each([
  ['ignores darts without a double', 501, thrown(triple(20), single(20), miss), 501],
  ['counts from the first double', 501, thrown(single(20), double(10), single(5)), 476],
  ['opens on the bull', 501, thrown(double(25), triple(20)), 391],
  ['counts every dart once opened', 461, thrown(single(20)), 441],
  ['opens on a total', 501, total(60), 441],
  ['stays closed on a total of 0', 501, total(0), 501],
  ['stays closed on a total without a double', 501, total(180), 501],
])('double in %s', (_name, before, turn, remaining) => {
  expect(playTurn(before, turn, doubleIn)).toEqual({ remaining, result: 'scored' });
});

const side = (...ids: string[]) => ({ players: ids.map((id) => ({ id, name: id })) });
const by = (playerId: string, turn: Turn): Turn => ({ ...turn, playerId });

test('a leg without turns starts at the start score', () => {
  expect(playLeg([side('a'), side('b')], [], doubleOut)).toEqual({
    remaining: [501, 501],
    darts: [0, 0],
    places: [],
    nextPlayerId: 'a',
    isTurnOpen: false,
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
    darts: [9, 6],
    places: [0, 1],
    nextPlayerId: null,
    isTurnOpen: false,
  });
});

test('teammates share one score', () => {
  const turns = [by('a', total(100)), by('c', total(60)), by('b', total(40))];
  expect(playLeg([side('a', 'b'), side('c', 'd')], turns, doubleOut)).toEqual({
    remaining: [361, 441],
    darts: [6, 3],
    places: [],
    nextPlayerId: 'd',
    isTurnOpen: false,
  });
});

test('a side without players is rejected', () => {
  expect(() => playLeg([{ players: [] }], [], doubleOut)).toThrow('Side without players');
});

test('a bust passes the turn and keeps the score', () => {
  const turns = [total(180), by('b', total(0)), total(180), by('b', total(0)), total(180)];
  expect(playLeg([side('a'), side('b')], turns, doubleOut)).toMatchObject({
    remaining: [141, 501],
    nextPlayerId: 'b',
  });
});

test('a turn of an unknown player is rejected', () => {
  expect(() => playLeg([side('a')], [by('x', total(60))], doubleOut)).toThrow();
});

test.each([
  ['double out', doubleOut, true],
  ['straight out', straightOut, true],
  ['master out', masterOut, true],
  ['an unknown out', { ...doubleOut, out: 'triple' }, false],
  ['an unsupported start score', { ...doubleOut, startScore: 101 }, false],
  ['no legs to win', { ...doubleOut, legsToWin: 0 }, false],
  ['no sets to win', { ...doubleOut, setsToWin: 0 }, false],
])('settings with %s', (_name, input, valid) => {
  expect(x01SettingsSchema.safeParse(input).success).toBe(valid);
});

test.each([
  ['an unfinished turn', [thrown(single(20))], 'a'],
  ['three darts', [thrown(single(20), miss, miss)], 'b'],
  [
    'a bust on the first dart',
    [
      total(180),
      by('b', total(0)),
      total(180),
      by('b', total(0)),
      total(139),
      by('b', total(0)),
      thrown(single(5)),
    ],
    'b',
  ],
  ['a whole round', [total(60), by('b', total(60))], 'a'],
])('next player after %s', (_name, turns, next) => {
  expect(playLeg([side('a'), side('b')], turns, doubleOut).nextPlayerId).toBe(next);
});

test.each([
  ['the same player twice', [total(60), total(60)]],
  ['the second player first', [by('b', total(60))]],
  ['a turn after an unfinished one', [thrown(single(20)), by('b', total(60))]],
])('rejects %s', (_name, turns) => {
  expect(() => playLeg([side('a'), side('b')], turns, doubleOut)).toThrow('Turn out of order');
});

const quick: X01Settings = { ...doubleOut, startScore: 301 };
const pair = [side('a'), side('b')];

const wonBy = (winner: string, starter: string) => {
  const other = winner === 'a' ? 'b' : 'a';
  const turns = [by(winner, total(180)), by(other, total(0)), by(winner, total(121))];
  return { turns: winner === starter ? turns : [by(other, total(0)), ...turns] };
};

test('a new match waits for the first player', () => {
  expect(playMatch({ settings: quick, sides: pair, sets: [] })).toEqual({
    remaining: [301, 301],
    legDarts: [0, 0],
    legPlaces: [],
    legsWon: [0, 0],
    setsWon: [0, 0],
    places: [],
    next: { set: 0, leg: 0, playerId: 'a' },
    isTurnOpen: false,
  });
});

test('the next leg is started by the next side', () => {
  const sets = [{ legs: [wonBy('a', 'a')] }];
  expect(playMatch({ settings: quick, sides: pair, sets })).toEqual({
    remaining: [301, 301],
    legDarts: [0, 0],
    legPlaces: [],
    legsWon: [1, 0],
    setsWon: [0, 0],
    places: [],
    next: { set: 0, leg: 1, playerId: 'b' },
    isTurnOpen: false,
  });
});

test('a won set resets legs and the next set is started by the next side', () => {
  const sets = [{ legs: [wonBy('a', 'a'), wonBy('b', 'b'), wonBy('a', 'a')] }];
  expect(playMatch({ settings: quick, sides: pair, sets })).toEqual({
    remaining: [301, 301],
    legDarts: [0, 0],
    legPlaces: [],
    legsWon: [0, 0],
    setsWon: [1, 0],
    places: [],
    next: { set: 1, leg: 0, playerId: 'b' },
    isTurnOpen: false,
  });
});

const firstSet = { legs: [wonBy('a', 'a'), wonBy('a', 'b')] };
const secondSet = { legs: [wonBy('a', 'b'), wonBy('a', 'a')] };

test('the match ends when a side wins enough sets', () => {
  expect(playMatch({ settings: quick, sides: pair, sets: [firstSet, secondSet] })).toEqual({
    remaining: [0, 301],
    legDarts: [6, 3],
    legPlaces: [0, 1],
    legsWon: [2, 0],
    setsWon: [2, 0],
    places: [0, 1],
    next: null,
    isTurnOpen: false,
  });
});

test('a leg in progress keeps its score', () => {
  const sets = [firstSet, { legs: [{ turns: [by('b', total(100))] }] }];
  expect(playMatch({ settings: quick, sides: pair, sets })).toMatchObject({
    remaining: [301, 201],
    legDarts: [0, 3],
    setsWon: [1, 0],
    next: { set: 1, leg: 0, playerId: 'a' },
  });
});

test('a solo player plays every leg', () => {
  const won = { turns: [total(180), total(121)] };
  expect(playMatch({ settings: quick, sides: [side('a')], sets: [{ legs: [won] }] })).toMatchObject(
    {
      legsWon: [1],
      next: { set: 0, leg: 1, playerId: 'a' },
    },
  );
});

test.each([
  ['after an unfinished leg', [{ legs: [{ turns: [] }, { turns: [] }] }]],
  ['after a won set', [{ legs: [...firstSet.legs, { turns: [] }] }]],
  [
    'in a new set before the last one is won',
    [{ legs: [wonBy('a', 'a')] }, { legs: [{ turns: [] }] }],
  ],
  ['after a won match', [firstSet, secondSet, { legs: [{ turns: [] }] }]],
])('rejects a leg %s', (_name, sets) => {
  expect(() => playMatch({ settings: quick, sides: pair, sets })).toThrow('Leg out of order');
});

const trio = [side('a'), side('b'), side('c')];
const finish = total(121);

test('the queue skips finished players until one is left', () => {
  const opening = [by('a', total(180)), by('b', total(180)), by('c', total(100))];
  const bWins = [...opening, by('a', total(0)), by('b', finish)];

  expect(playLeg(trio, bWins, quick)).toEqual({
    remaining: [121, 0, 201],
    darts: [6, 6, 3],
    places: [1],
    nextPlayerId: 'c',
    isTurnOpen: false,
  });

  const aNext = [...bWins, by('c', total(0))];
  expect(playLeg(trio, aNext, quick).nextPlayerId).toBe('a');
  expect(() => playLeg(trio, [...bWins, by('b', total(0))], quick)).toThrow('Turn out of order');

  const missed = [...aNext, by('a', total(0))];
  expect(playLeg(trio, missed, quick).nextPlayerId).toBe('c');

  expect(playLeg(trio, [...aNext, by('a', finish)], quick)).toEqual({
    remaining: [0, 0, 201],
    darts: [9, 6, 6],
    places: [1, 0, 2],
    nextPlayerId: null,
    isTurnOpen: false,
  });
});

test('eight players play for every place', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const turns = [
    ...ids.map((id) => by(id, total(180))),
    ...ids.slice(0, 7).map((id) => by(id, finish)),
  ];
  const sides = ids.map((id) => side(id));

  expect(playLeg(sides, turns.slice(0, -1), quick).nextPlayerId).toBe('g');
  expect(playLeg(sides, turns, quick)).toMatchObject({
    places: [0, 1, 2, 3, 4, 5, 6, 7],
    nextPlayerId: null,
  });
});

test('teammates keep alternating after another side finishes', () => {
  const sides = [side('a', 'b'), side('c', 'd'), side('e', 'f')];
  const turns = [
    by('a', total(180)),
    by('c', total(0)),
    by('e', total(0)),
    by('b', finish),
    by('d', total(0)),
    by('f', total(0)),
  ];
  expect(playLeg(sides, turns, quick).nextPlayerId).toBe('c');
  expect(playLeg(sides, [...turns, by('c', total(0))], quick).nextPlayerId).toBe('e');
});

const legInOrder = (starter: number, ...finishers: string[]) => {
  const turns: Turn[] = [];
  const next = () => playLeg(trio, turns, quick, starter).nextPlayerId ?? '';

  for (let i = 0; i < trio.length; i += 1) turns.push(by(next(), total(180)));
  for (const id of finishers) {
    while (next() !== id) turns.push(by(next(), total(0)));
    turns.push(by(id, finish));
  }
  return { turns };
};

test('a leg counts only once every place is taken', () => {
  const { turns } = legInOrder(0, 'b', 'a');
  const match = { settings: quick, sides: trio };

  expect(playMatch({ ...match, sets: [{ legs: [{ turns: turns.slice(0, -1) }] }] })).toMatchObject({
    legPlaces: [1],
    legsWon: [0, 0, 0],
    places: [],
    next: { set: 0, leg: 0 },
  });
  expect(playMatch({ ...match, sets: [{ legs: [{ turns }] }] })).toMatchObject({
    legPlaces: [],
    legsWon: [0, 1, 0],
    next: { set: 0, leg: 1, playerId: 'b' },
  });
});

test('match places follow sets, then legs, then the last leg', () => {
  const match = { settings: { ...quick, setsToWin: 1 }, sides: trio };
  const legWonByC = legInOrder(0, 'c', 'a');
  const legsWonByA = [legInOrder(1, 'a', 'b'), legInOrder(2, 'a', 'b')];

  expect(playMatch({ ...match, sets: [{ legs: [legWonByC, ...legsWonByA] }] })).toMatchObject({
    legPlaces: [0, 1, 2],
    legsWon: [2, 0, 1],
    places: [0, 2, 1],
    next: null,
  });

  const single = { ...match, settings: { ...quick, legsToWin: 1, setsToWin: 1 } };
  expect(playMatch({ ...single, sets: [{ legs: [legWonByC] }] }).places).toEqual([2, 0, 1]);

  const threeSets = { ...match, settings: { ...quick, legsToWin: 1 } };
  const sets = [legWonByC, ...legsWonByA].map((leg) => ({ legs: [leg] }));
  expect(playMatch({ ...threeSets, sets })).toMatchObject({
    setsWon: [2, 0, 1],
    places: [0, 2, 1],
  });
});

test('with only a winner the leg ends at the first finish', () => {
  const settings = { ...quick, legsToWin: 2, setsToWin: 1, winnerOnly: true };
  const match = { settings, sides: trio };
  const legs = [legInOrder(0, 'b'), legInOrder(1, 'b')];

  expect(playMatch({ ...match, sets: [{ legs: legs.slice(0, 1) }] })).toMatchObject({
    legsWon: [0, 1, 0],
    next: { set: 0, leg: 1, playerId: 'b' },
  });
  expect(playMatch({ ...match, sets: [{ legs }] })).toMatchObject({
    legsWon: [0, 2, 0],
    places: [1],
    next: null,
  });
});

test('two sides are both placed even with only a winner', () => {
  const settings = { ...quick, winnerOnly: true };
  expect(playLeg(pair, wonBy('a', 'a').turns, settings).places).toEqual([0, 1]);
});
