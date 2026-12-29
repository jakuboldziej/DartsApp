import { createHash, randomBytes } from 'node:crypto';

const TTL_SECONDS = { email: 24 * 60 * 60, password: 30 * 60, guest: 7 * 24 * 60 * 60 };

const TAKE = `
local stored = redis.call('HMGET', KEYS[1], 'secret', 'data')
if stored[1] ~= ARGV[1] then return false end
redis.call('DEL', KEYS[1])
return stored[2]
`;

type LinkData = {
  email: { from: string; to: string };
  password: { email: string; isHandedOver?: boolean };
  guest: { fromUserId: string; name: string };
};
type Purpose = keyof LinkData;

type RedisCommands = {
  eval: (script: string, options: { keys: string[]; arguments: string[] }) => Promise<unknown>;
  hSet: (key: string, value: Record<string, string>) => Promise<number>;
  expire: (key: string, seconds: number) => Promise<number>;
  del: (key: string) => Promise<number>;
};

const keyOf = (purpose: Purpose, userId: string) => `dartsapp:link:${purpose}:${userId}`;
const digest = (secret: string) => createHash('sha256').update(secret).digest('hex');

export const createLinkStore = (redis: RedisCommands) => ({
  create: async <P extends Purpose>(
    purpose: P,
    userId: string,
    data: LinkData[P],
    seconds = TTL_SECONDS[purpose],
  ) => {
    const secret = randomBytes(32).toString('base64url');
    const key = keyOf(purpose, userId);
    await redis.hSet(key, { secret: digest(secret), data: JSON.stringify(data) });
    await redis.expire(key, seconds);
    return `${userId}.${secret}`;
  },

  take: async <P extends Purpose>(
    purpose: P,
    token: string,
  ): Promise<{ userId: string; data: LinkData[P] } | null> => {
    const [userId = '', secret = ''] = token.split('.');
    const data = await redis.eval(TAKE, {
      keys: [keyOf(purpose, userId)],
      arguments: [digest(secret)],
    });
    return typeof data === 'string' ? { userId, data: JSON.parse(data) as LinkData[P] } : null;
  },

  revoke: async (purpose: Purpose, userId: string) => {
    await redis.del(keyOf(purpose, userId));
  },
});

export type LinkStore = ReturnType<typeof createLinkStore>;
