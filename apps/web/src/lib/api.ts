import type { z } from 'zod';
import { fetchWithSession } from '@/lib/auth';

export const parse = async <T>(response: Response, schema: z.ZodType<T>): Promise<T> => {
  if (!response.ok) throw new Error(`Data was not loaded: ${response.status}`);
  return schema.parse(await response.json());
};

export const read = async <T>(path: string, schema: z.ZodType<T>) =>
  parse(await fetchWithSession(path), schema);

export const post = (path: string, body: object) =>
  fetchWithSession(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
