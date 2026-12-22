import { z } from 'zod';
import { playerSchema, x01SettingsSchema, type Match } from './match';
import { sideStats, threeDartAverage } from './stats';
import { playMatch } from './x01';

const countSchema = z.int().min(0);

export const gameSideSchema = z.object({
  players: z.array(playerSchema).min(1),
  place: z.int().min(1),
  points: countSchema,
  darts: countSchema,
  bestTurn: countSchema,
  checkout: countSchema,
});

export const gameSchema = z.object({
  id: z.string(),
  finishedAt: z.iso.datetime(),
  settings: x01SettingsSchema,
  sides: z.array(gameSideSchema).min(1),
});

export const playerStatsSchema = z.object({
  games: countSchema,
  wins: countSchema,
  average: z.number(),
  bestTurn: countSchema,
  bestCheckout: countSchema,
  rivals: z.array(z.object({ name: z.string(), games: countSchema, wins: countSchema })),
});

export type GameSide = z.infer<typeof gameSideSchema>;
export type Game = z.infer<typeof gameSchema>;
export type PlayerStats = z.infer<typeof playerStatsSchema>;

export const gameSides = (match: Match): GameSide[] => {
  const { places } = playMatch(match);
  return sideStats(match).map(({ points, darts, bestTurn, checkout }, side) => ({
    players: match.sides[side]?.players ?? [],
    place: places.indexOf(side) + 1,
    points,
    darts,
    bestTurn,
    checkout,
  }));
};

export const playerStats = (newestFirst: Pick<Game, 'sides'>[], userId: string): PlayerStats => {
  const rivals = new Map<string, PlayerStats['rivals'][number]>();
  const totals = { games: 0, wins: 0, bestTurn: 0, bestCheckout: 0 };
  let points = 0;
  let darts = 0;

  for (const { sides } of newestFirst) {
    const own = sides.find(({ players }) => players.some((player) => player.userId === userId));
    if (!own) continue;

    totals.games += 1;
    totals.wins += own.place === 1 ? 1 : 0;
    totals.bestTurn = Math.max(totals.bestTurn, own.bestTurn);
    totals.bestCheckout = Math.max(totals.bestCheckout, own.checkout);
    points += own.points;
    darts += own.darts;

    for (const other of sides.filter((side) => side !== own)) {
      for (const { userId: rivalId, name } of other.players) {
        const key = rivalId ?? `guest ${name.toLowerCase()}`;
        const rival = rivals.get(key) ?? { name, games: 0, wins: 0 };
        rival.games += 1;
        rival.wins += own.place < other.place ? 1 : 0;
        rivals.set(key, rival);
      }
    }
  }

  return {
    ...totals,
    average: threeDartAverage(points, darts),
    rivals: [...rivals.values()].sort((a, b) => b.games - a.games),
  };
};
