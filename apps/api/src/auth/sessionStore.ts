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
  del: (key: string) => Promise<number>;
};

const keyOf = (sessionId: string) => `dartsapp:session:${sessionId}`;
const digest = (secret: string) => createHash('sha256').update(secret).digest('hex');
const newSecret = () => randomBytes(32).toString('base64url');

export const createSessionStore = (redis: RedisCommands) => ({
  create: async (userId: string): Promise<string> => {
    const sessionId = randomUUID();
    const secret = newSecret();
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
    return { userId, newToken: outcome === 'rotated' ? `${sessionId}.${nextSecret}` : null };
  },

  remove: async (token: string) => {
    const [sessionId = ''] = token.split('.');
    await redis.del(keyOf(sessionId));
  },
});

export type SessionStore = ReturnType<typeof createSessionStore>;
