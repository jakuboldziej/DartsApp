import { createHash } from 'node:crypto';

const MINUTE = 60;

const LIMITS = {
  ip: { max: 60, seconds: 15 * MINUTE },
  register: { max: 20, seconds: 60 * MINUTE },
  login: { max: 5, seconds: 15 * MINUTE },
  password: { max: 5, seconds: 15 * MINUTE },
  players: { max: 300, seconds: 15 * MINUTE },
  report: { max: 5, seconds: 60 * MINUTE },
  mail: { max: 3, seconds: 60 * MINUTE },
};

const HIT = `
local hits = redis.call('INCR', KEYS[1])
if hits == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return {hits, redis.call('TTL', KEYS[1])}
`;

type RedisCommands = {
  eval: (script: string, options: { keys: string[]; arguments: string[] }) => Promise<unknown>;
  del: (key: string) => Promise<number>;
};

export type LimitName = keyof typeof LIMITS;

const keyOf = (name: LimitName, subject: string) =>
  `dartsapp:limit:${name}:${createHash('sha256').update(subject).digest('hex')}`;

export const createRateLimits = (redis: RedisCommands) => ({
  hit: async (name: LimitName, subject: string): Promise<number> => {
    const { max, seconds } = LIMITS[name];
    const [hits = 0, secondsLeft = 0] = (await redis.eval(HIT, {
      keys: [keyOf(name, subject)],
      arguments: [String(seconds)],
    })) as number[];
    return hits > max ? secondsLeft : 0;
  },

  reset: async (name: LimitName, subject: string) => {
    await redis.del(keyOf(name, subject));
  },
});

export type RateLimits = ReturnType<typeof createRateLimits>;
