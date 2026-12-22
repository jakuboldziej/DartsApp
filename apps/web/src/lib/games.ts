import { gameSchema, playerStatsSchema, type Game, type PlayerStats } from '@dartsapp/shared';
import { z } from 'zod';
import { fetchWithSession } from '@/lib/auth';

const read = async <T>(path: string, schema: z.ZodType<T>): Promise<T> => {
  const response = await fetchWithSession(path);
  if (!response.ok) throw new Error(`Games were not loaded: ${response.status}`);
  return schema.parse(await response.json());
};

export const fetchGames = async (offset: number): Promise<Game[]> =>
  (await read(`/api/games?offset=${offset}`, z.object({ games: z.array(gameSchema) }))).games;

export const fetchStats = async (): Promise<PlayerStats> =>
  (await read('/api/games/stats', z.object({ stats: playerStatsSchema }))).stats;
