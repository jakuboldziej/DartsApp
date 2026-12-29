import {
  adminGamesSchema,
  adminUsersSchema,
  liveGameSchema,
  recalculationSchema,
  reportsSchema,
  type AdminUser,
  type LiveGame,
  type Page,
} from '@dartsapp/shared';
import { z } from 'zod';
import { parse, post, read } from '@/lib/api';
import { fetchWithSession, readFailure, type AuthFailure } from '@/lib/auth';

const failureOf = async (request: Promise<Response>): Promise<AuthFailure | null> => {
  try {
    return await readFailure(await request);
  } catch {
    return 'unavailable';
  }
};

export const fetchUsers = (search: string, offset: number): Promise<Page<AdminUser>> =>
  read(`/api/admin/users?search=${encodeURIComponent(search)}&offset=${offset}`, adminUsersSchema);

export const fetchAllGames = (offset: number) =>
  read(`/api/admin/games?offset=${offset}`, adminGamesSchema);

export const fetchLiveGames = async (): Promise<Page<LiveGame>> => {
  const { games } = await read(
    '/api/admin/games/live',
    z.object({ games: z.array(liveGameSchema) }),
  );
  return { items: games, total: games.length };
};

export const recalculateGames = async () =>
  parse(await post('/api/admin/games/recalculate', {}), recalculationSchema);

export const fetchReports = (offset: number) =>
  read(`/api/admin/reports?offset=${offset}`, reportsSchema);

export const setUserEmail = (id: string, email: string) =>
  failureOf(post(`/api/admin/users/${id}/email`, { email }));

export const setUserBlocked = (id: string, isBlocked: boolean) =>
  failureOf(post(`/api/admin/users/${id}/block`, { isBlocked }));

export const createPasswordLink = async (id: string): Promise<string> => {
  const response = await post(`/api/admin/users/${id}/password-link`, {});
  return (await parse(response, z.object({ link: z.string() }))).link;
};

export const removeUser = (id: string) =>
  failureOf(fetchWithSession(`/api/admin/users/${id}`, { method: 'DELETE' }));

export const setReportResolved = (id: string, isResolved: boolean) =>
  failureOf(post(`/api/admin/reports/${id}/resolve`, { isResolved }));

export const sendReport = (text: string) => failureOf(post('/api/reports', { text }));
