import {
  gameDetailsSchema,
  gameSchema,
  playerStatsSchema,
  type Game,
  type GameDetails,
  type PlayerStats,
} from '@dartsapp/shared';
import { z } from 'zod';
import { fetchWithSession } from '@/lib/auth';

const parse = async <T>(response: Response, schema: z.ZodType<T>): Promise<T> => {
  if (!response.ok) throw new Error(`Games were not loaded: ${response.status}`);
  return schema.parse(await response.json());
};

const read = async <T>(path: string, schema: z.ZodType<T>) =>
  parse(await fetchWithSession(path), schema);

export const fetchGame = async (id: string): Promise<GameDetails | null> => {
  const response = await fetchWithSession(`/api/games/${encodeURIComponent(id)}`);
  if (response.status === 404) return null;
  return (await parse(response, z.object({ game: gameDetailsSchema }))).game;
};

export const fetchGames = async (offset: number): Promise<Game[]> =>
  (await read(`/api/games?offset=${offset}`, z.object({ games: z.array(gameSchema) }))).games;

export const fetchStats = async (): Promise<PlayerStats> =>
  (await read('/api/games/stats', z.object({ stats: playerStatsSchema }))).stats;
