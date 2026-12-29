import {
  gameDetailsSchema,
  gameSchema,
  playerStatsSchema,
  type Game,
  type GameDetails,
  type PlayerStats,
} from '@dartsapp/shared';
import { z } from 'zod';
import { parse, post, read } from '@/lib/api';
import { fetchWithSession } from '@/lib/auth';

const readGame = async (response: Response): Promise<GameDetails | null> => {
  if (response.status === 404) return null;
  return (await parse(response, z.object({ game: gameDetailsSchema }))).game;
};

export const fetchGame = async (id: string): Promise<GameDetails | null> => {
  return readGame(await fetchWithSession(`/api/games/${encodeURIComponent(id)}`));
};

export const fetchAnyGame = async (id: string): Promise<GameDetails | null> =>
  readGame(await fetchWithSession(`/api/admin/games/${encodeURIComponent(id)}`));

export const fetchSharedGame = async (token: string): Promise<GameDetails | null> =>
  readGame(await fetch(`/api/games/shared/${encodeURIComponent(token)}`));

export const createGuestLink = async (name: string): Promise<string> => {
  const response = await post('/api/games/guest-link', { name });
  const { token } = await parse(response, z.object({ token: z.string() }));
  return `${window.location.origin}/guest-games#${token}`;
};

export const createGameLink = async (id: string): Promise<string> => {
  const response = await post(`/api/games/${encodeURIComponent(id)}/share`, {});
  const { token } = await parse(response, z.object({ token: z.string() }));
  return `${window.location.origin}/shared/${token}`;
};

export const takeGuestGames = async (token: string): Promise<number | 'invalid-token'> => {
  const response = await post('/api/games/take-guest-games', { token });
  if (response.status === 400) return 'invalid-token';
  return (await parse(response, z.object({ added: z.number() }))).added;
};

export const fetchGames = async (offset: number): Promise<Game[]> =>
  (await read(`/api/games?offset=${offset}`, z.object({ games: z.array(gameSchema) }))).games;

export const fetchStats = async (): Promise<PlayerStats> =>
  (await read('/api/games/stats', z.object({ stats: playerStatsSchema }))).stats;
