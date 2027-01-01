import { expect, test } from 'vitest';
import { gameSides, playerStats } from './games';
import type { Match, Turn } from './match';

const finishedAt = '2026-12-22T12:00:00.000Z';
const total = (playerId: string, points: number, dartCount = 3): Turn => ({
  playerId,
  total: points,
  dartCount,
});

const match: Match = {
  settings: { startScore: 301, doubleIn: false, out: 'double', legsToWin: 1, setsToWin: 1 },
  sides: ['a', 'b'].map((id) => ({ players: [{ id, name: id, userId: `user-${id}` }] })),
  sets: [
    {
      legs: [{ turns: [total('a', 180), total('b', 100), total('a', 180), total('b', 60)] }],
    },
  ],
};
match.sets[0]?.legs[0]?.turns.push(total('a', 81), total('b', 45), total('a', 40, 2));

test('a finished match becomes places, points and bests, with a bust worth nothing', () => {
  expect(gameSides(match)).toEqual([
    {
      players: match.sides[0]?.players,
      place: 1,
      points: 301,
      darts: 11,
      bestTurn: 180,
      checkout: 40,
    },
    {
      players: match.sides[1]?.players,
      place: 2,
      points: 205,
      darts: 9,
      bestTurn: 100,
      checkout: 0,
    },
  ]);
});

test('without a podium the losers share second place and do not beat each other', () => {
  const sides = [...match.sides, { players: [{ id: 'c', name: 'c' }] }];
  const turns = [total('a', 180), total('b', 100), total('c', 60), total('a', 121)];
  const winnerOnly = {
    settings: { ...match.settings, winnerOnly: true },
    sides,
    sets: [{ legs: [{ turns }] }],
  };
  const saved = gameSides(winnerOnly);

  expect(saved.map(({ place }) => place)).toEqual([1, 2, 2]);
  expect(playerStats([{ ...winnerOnly, finishedAt, sides: saved }], 'user-b')).toMatchObject({
    wins: 0,
    rivals: [
      { name: 'a', games: 1, wins: 0, losses: 1 },
      { name: 'c', games: 1, wins: 0, losses: 0 },
    ],
  });
});

test('player stats compare places with each rival and keep training apart', () => {
  const sides = gameSides(match);
  const guest = {
    players: [{ id: 'c', name: 'Gość' }],
    points: 0,
    darts: 0,
    bestTurn: 0,
    checkout: 0,
  };
  const training = { ...guest, players: sides[1]?.players ?? [], place: 1, points: 301, darts: 9 };
  const older = '2026-12-20T12:00:00.000Z';
  const withoutThrows = { settings: match.settings, sets: [] };
  const average = (205 / 9) * 3;
  const games = [
    { ...match, finishedAt, sides },
    { ...withoutThrows, finishedAt: older, sides: [...sides, { ...guest, place: 3 }] },
    { ...withoutThrows, finishedAt, sides: [{ ...training, bestTurn: 180, checkout: 121 }] },
  ];

  expect(playerStats(games, 'user-b')).toEqual({
    games: 2,
    wins: 0,
    average,
    bestTurn: 100,
    bestCheckout: 0,
    firstNineAverage: average,
    tons: { from100: 1, from140: 0, max: 0 },
    checkouts: { hit: 0, tried: 0 },
    trend: [
      { finishedAt: older, average },
      { finishedAt, average },
    ],
    rivals: [
      { name: 'a', isGuest: false, games: 2, wins: 0, losses: 2 },
      { name: 'Gość', isGuest: true, games: 1, wins: 1, losses: 0 },
    ],
    training: {
      games: 1,
      average: (301 / 9) * 3,
      bestTurn: 180,
      bestCheckout: 121,
      firstNineAverage: 0,
      tons: { from100: 0, from140: 0, max: 0 },
      checkouts: { hit: 0, tried: 0 },
      trend: [{ finishedAt, average: (301 / 9) * 3 }],
    },
  });
  expect(playerStats(games, 'nobody')).toMatchObject({ games: 0, average: 0, rivals: [] });
});
