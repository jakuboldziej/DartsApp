import { createHash, randomBytes, randomUUID } from 'node:crypto';

export const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;
const REUSE_GRACE_SECONDS = 30;

const ROTATE = `
local session = redis.call('HMGET', KEYS[1], 'userId', 'current', 'previous', 'rotatedAt')
if not session[1] then return {} end
local now = tonumber(redis.call('TIME')[1])
if session[2] == ARGV[1] then
  redis.call('HSET', KEYS[1], 'current', ARGV[2], 'previous', ARGV[1], 'rotatedAt', now)
  redis.call('EXPIRE', KEYS[1], ARGV[3])
  return {session[1], 'rotated'}
end
if session[3] == ARGV[1] and now - tonumber(session[4]) <= tonumber(ARGV[4]) then
  return {session[1], 'kept'}
end
redis.call('DEL', KEYS[1])
return {}
`;

type RedisCommands = {
  eval: (script: string, options: { keys: string[]; arguments: string[] }) => Promise<unknown>;
  hSet: (key: string, value: Record<string, string>) => Promise<number>;
  expire: (key: string, seconds: number) => Promise<number>;
  del: (keys: string | string[]) => Promise<number>;
  hGet: (key: string, field: string) => Promise<string | null>;
  sAdd: (key: string, member: string) => Promise<number>;
  sRem: (key: string, member: string) => Promise<number>;
  sMembers: (key: string) => Promise<string[]>;
};

const keyOf = (sessionId: string) => `dartsapp:session:${sessionId}`;
const userKeyOf = (userId: string) => `dartsapp:user-sessions:${userId}`;
const digest = (secret: string) => createHash('sha256').update(secret).digest('hex');
const newSecret = () => randomBytes(32).toString('base64url');

export const createSessionStore = (redis: RedisCommands) => {
  const index = async (userId: string, sessionId: string) => {
    await redis.sAdd(userKeyOf(userId), sessionId);
    await redis.expire(userKeyOf(userId), REFRESH_TTL_SECONDS);
  };

  return {
    create: async (userId: string): Promise<string> => {
      const sessionId = randomUUID();
      const secret = newSecret();
      await index(userId, sessionId);
      await redis.hSet(keyOf(sessionId), { userId, current: digest(secret) });
      await redis.expire(keyOf(sessionId), REFRESH_TTL_SECONDS);
      return `${sessionId}.${secret}`;
    },

    rotate: async (token: string): Promise<{ userId: string; newToken: string | null } | null> => {
      const [sessionId = '', secret = ''] = token.split('.');
      const nextSecret = newSecret();
      const [userId, outcome] = (await redis.eval(ROTATE, {
        keys: [keyOf(sessionId)],
        arguments: [
          digest(secret),
          digest(nextSecret),
          String(REFRESH_TTL_SECONDS),
          String(REUSE_GRACE_SECONDS),
        ],
      })) as string[];
      if (!userId) return null;
      await index(userId, sessionId);
      return { userId, newToken: outcome === 'rotated' ? `${sessionId}.${nextSecret}` : null };
    },

    remove: async (token: string) => {
      const [sessionId = ''] = token.split('.');
      const userId = await redis.hGet(keyOf(sessionId), 'userId');
      await redis.del(keyOf(sessionId));
      if (userId) await redis.sRem(userKeyOf(userId), sessionId);
    },

    removeAll: async (userId: string) => {
      const sessionIds = await redis.sMembers(userKeyOf(userId));
      await redis.del([userKeyOf(userId), ...sessionIds.map(keyOf)]);
    },
  };
};

export type SessionStore = ReturnType<typeof createSessionStore>;
