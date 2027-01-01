import { z } from 'zod';
import { playerSchema, setSchema, x01SettingsSchema, type Match } from './match';
import { detailsOf, sideDetailsSchema, sideLegs } from './matchDetails';
import { sideStats, threeDartAverage } from './stats';
import { playMatch } from './x01';

export const DELETED_PLAYER = '—';

const GAMES_IN_TREND = 20;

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

export const gameDetailsSchema = gameSchema.extend({ sets: z.array(setSchema) });

const trainingStatsSchema = sideDetailsSchema.extend({
  games: countSchema,
  average: z.number(),
  bestTurn: countSchema,
  bestCheckout: countSchema,
  trend: z.array(z.object({ finishedAt: z.iso.datetime(), average: z.number() })),
});

export const playerStatsSchema = trainingStatsSchema.extend({
  wins: countSchema,
  rivals: z.array(
    z.object({
      name: z.string(),
      isGuest: z.boolean(),
      games: countSchema,
      wins: countSchema,
      losses: countSchema,
    }),
  ),
  training: trainingStatsSchema,
});

export const guestLinkSchema = z.object({
  name: playerSchema.shape.name.refine((name) => name !== DELETED_PLAYER),
});

export type GameSide = z.infer<typeof gameSideSchema>;
export type Game = z.infer<typeof gameSchema>;
export type GameDetails = z.infer<typeof gameDetailsSchema>;
export type PlayerStats = z.infer<typeof playerStatsSchema>;

export const gameSides = (match: Match): GameSide[] => {
  const { places } = playMatch(match);
  return sideStats(match).map(({ points, darts, bestTurn, checkout }, side) => ({
    players: match.sides[side]?.players ?? [],
    place: places.indexOf(side) + 1 || places.length + 1,
    points,
    darts,
    bestTurn,
    checkout,
  }));
};

export const isTraining = ({ sides }: Pick<Game, 'sides'>) => sides.length === 1;

type PlayedGame = Omit<GameDetails, 'id'>;

const summarize = (newestFirst: { game: PlayedGame; own: GameSide }[]) => {
  const sides = newestFirst.map(({ own }) => own);
  const sum = (key: 'points' | 'darts') => sides.reduce((total, side) => total + side[key], 0);
  return {
    games: sides.length,
    average: threeDartAverage(sum('points'), sum('darts')),
    bestTurn: Math.max(0, ...sides.map(({ bestTurn }) => bestTurn)),
    bestCheckout: Math.max(0, ...sides.map(({ checkout }) => checkout)),
    ...detailsOf(newestFirst.flatMap(({ game, own }) => sideLegs(game, game.sides.indexOf(own)))),
    trend: newestFirst
      .filter(({ own }) => own.darts > 0)
      .slice(0, GAMES_IN_TREND)
      .reverse()
      .map(({ game, own }) => ({
        finishedAt: game.finishedAt,
        average: threeDartAverage(own.points, own.darts),
      })),
  };
};

export const playerStats = (newestFirst: PlayedGame[], userId: string): PlayerStats => {
  const rivals = new Map<string, PlayerStats['rivals'][number]>();
  const played: Parameters<typeof summarize>[0] = [];
  const trained: typeof played = [];

  for (const game of newestFirst) {
    const { sides } = game;
    const own = sides.find(({ players }) => players.some((player) => player.userId === userId));
    if (!own) continue;
    (isTraining(game) ? trained : played).push({ game, own });

    for (const other of sides.filter((side) => side !== own)) {
      for (const { userId: rivalId, name } of other.players) {
        const key = rivalId ?? `guest ${name.toLowerCase()}`;
        const rival = rivals.get(key) ?? {
          name,
          isGuest: !rivalId && name !== DELETED_PLAYER,
          games: 0,
          wins: 0,
          losses: 0,
        };
        rival.games += 1;
        rival.wins += own.place < other.place ? 1 : 0;
        rival.losses += own.place > other.place ? 1 : 0;
        rivals.set(key, rival);
      }
    }
  }

  return {
    ...summarize(played),
    wins: played.filter(({ own }) => own.place === 1).length,
    rivals: [...rivals.values()].sort((a, b) => b.games - a.games),
    training: summarize(trained),
  };
};
