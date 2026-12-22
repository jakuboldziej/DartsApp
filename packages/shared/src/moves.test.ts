import { expect, test } from 'vitest';
import type { Dart, Match } from './match';
import { addDart, addTotal, undoMove } from './moves';
import { playMatch } from './x01';

const newMatch = (...ids: string[]): Match => ({
  settings: { startScore: 301, doubleIn: false, out: 'double', legsToWin: 2, setsToWin: 2 },
  sides: ids.map((id) => ({ players: [{ id, name: id }] })),
  sets: [],
});

const single = (segment: number): Dart => ({ segment, multiplier: 1 });
const double = (segment: number): Dart => ({ segment, multiplier: 2 });

type Move = (match: Match) => Match;
const dart =
  (thrown: Dart): Move =>
  (match) =>
    addDart(match, thrown);
const total =
  (points: number, dartCount?: number): Move =>
  (match) =>
    addTotal(match, points, dartCount);
const play = (match: Match, moves: Move[]) => moves.reduce((state, move) => move(state), match);

const wonLeg = [total(180), total(0), total(81), total(0), total(40, 1)];
const lostStart = [total(0), ...wonLeg];

test('darts fill a turn and then the next player throws', () => {
  const match = play(
    newMatch('a', 'b'),
    [1, 2, 3, 4].map((n) => dart(single(n))),
  );

  expect(match.sets[0]?.legs[0]?.turns).toEqual([
    { playerId: 'a', darts: [single(1), single(2), single(3)] },
    { playerId: 'b', darts: [single(4)] },
  ]);
  expect(playMatch(match)).toMatchObject({ remaining: [295, 297], isTurnOpen: true });
});

test('a solo player starts a new turn after a bust', () => {
  const nearlyDone = play(newMatch('a'), [total(180), total(119)]);
  const match = play(nearlyDone, [dart(single(5)), dart(double(1))]);

  expect(match.sets[0]?.legs[0]?.turns.slice(2)).toEqual([
    { playerId: 'a', darts: [single(5)] },
    { playerId: 'a', darts: [double(1)] },
  ]);
  expect(playMatch(match).legsWon).toEqual([1]);
});

test('every move can be undone across turns, legs and sets', () => {
  const moves = [
    ...wonLeg.slice(0, -1),
    dart(single(20)),
    dart(double(10)),
    ...lostStart,
    dart(single(5)),
    dart(single(6)),
    dart(single(7)),
    total(60),
  ];
  const history = [newMatch('a', 'b')];
  for (const move of moves) history.push(play(history.at(-1) ?? newMatch(), [move]));
  let match = history.at(-1) ?? newMatch();

  expect(playMatch(match)).toMatchObject({ setsWon: [1, 0], next: { set: 1, leg: 0 } });
  for (const previous of history.slice(0, -1).reverse()) {
    match = undoMove(match);
    expect(match).toEqual(previous);
  }
  expect(undoMove(match)).toEqual(newMatch('a', 'b'));
});

test('the winning move of a finished match can be undone', () => {
  const almost = play(newMatch('a', 'b'), [...wonLeg, ...lostStart, ...lostStart]);
  const finished = play(almost, wonLeg);

  expect(playMatch(finished).places).toEqual([0, 1]);
  expect(() => addDart(finished, single(1))).toThrow('Match is over');
  expect(playMatch(undoMove(finished))).toMatchObject({ places: [], remaining: [40, 301] });
});

test.each([
  ['an impossible total', [], 179, 3, 'Impossible total'],
  ['a total above 180', [], 181, 3, 'too_big'],
  ['a total during a turn', [dart(single(20))], 60, 3, 'Turn out of order'],
  ['a total of an unfinished turn', [], 20, 1, 'Total of an unfinished turn'],
])('rejects %s', (_name, moves, points, dartCount, message) => {
  const match = play(newMatch('a', 'b'), moves);
  expect(() => addTotal(match, points, dartCount)).toThrow(message);
});

test('moves leave the original match unchanged', () => {
  const match = play(newMatch('a', 'b'), [dart(single(20))]);
  const before = JSON.stringify(match);
  addDart(match, single(1));
  undoMove(match);
  expect(JSON.stringify(match)).toBe(before);
});
