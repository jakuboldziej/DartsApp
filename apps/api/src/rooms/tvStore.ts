import { randomBytes } from 'node:crypto';

const TTL_SECONDS = 10 * 60;

type RedisCommands = {
  set: (
    key: string,
    value: string,
    options: { expiration: { type: 'EX'; value: number } },
  ) => Promise<string | null>;
  del: (key: string) => Promise<number>;
};

const keyOf = (token: string) => `dartsapp:tv:${token}`;

export const tvChannel = (token: string) => `tv:${token}`;

export const createTvStore = (redis: RedisCommands) => ({
  create: async () => {
    const token = randomBytes(16).toString('base64url');
    await redis.set(keyOf(token), '1', { expiration: { type: 'EX', value: TTL_SECONDS } });
    return token;
  },

  take: async (token: string) => (await redis.del(keyOf(token))) === 1,
});

export type TvStore = ReturnType<typeof createTvStore>;
