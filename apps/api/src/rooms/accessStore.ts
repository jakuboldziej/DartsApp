import { createHash, randomUUID } from 'node:crypto';
import type { RoomAccess } from '@dartsapp/shared';
import { z } from 'zod';

const TTL_SECONDS = 24 * 60 * 60;
const MAX_REQUESTS = 10;

type Entry =
  | { role: 'player'; playerId?: string | undefined }
  | { role: 'granted' }
  | { role: 'asking'; id: string; name: string };

type RedisCommands = {
  hGetAll: (key: string) => Promise<Record<string, string>>;
  hSet: (key: string, field: string, value: string) => Promise<number>;
  hDel: (key: string, field: string) => Promise<number>;
  del: (key: string) => Promise<number>;
  expire: (key: string, seconds: number) => Promise<number>;
};

const keyOf = (code: string) => `dartsapp:access:${code}`;

const deviceSchema = z.string().regex(/^[0-9a-f]{64}$/);

export const deviceIdOf = (secret: unknown): string | null => {
  const device = deviceSchema.safeParse(secret);
  return device.success ? createHash('sha256').update(device.data).digest('hex') : null;
};

export const accessChannel = (code: string, device: string) => `access:${code}:${device}`;

export const createAccessStore = (redis: RedisCommands) => {
  const load = async (code: string) =>
    new Map(
      Object.entries(await redis.hGetAll(keyOf(code))).map(([device, entry]) => [
        device,
        JSON.parse(entry) as Entry,
      ]),
    );

  const keep = async (code: string) => {
    await redis.expire(keyOf(code), TTL_SECONDS);
  };

  const save = async (code: string, device: string, entry: Entry) => {
    await redis.hSet(keyOf(code), device, JSON.stringify(entry));
    await keep(code);
  };

  const accessIn = (entries: Map<string, Entry>, device: string): RoomAccess => {
    const role = entries.get(device)?.role;
    return {
      role: role === 'player' || role === 'granted' ? role : null,
      isWaiting: role === 'asking',
      requests:
        role === 'player'
          ? [...entries.values()].flatMap((entry) =>
              entry.role === 'asking' ? [{ id: entry.id, name: entry.name }] : [],
            )
          : [],
    };
  };

  return {
    keep,

    clear: async (code: string) => {
      await redis.del(keyOf(code));
    },

    get: async (code: string, device: string) => accessIn(await load(code), device),

    list: async (code: string) => {
      const entries = await load(code);
      return [...entries.keys()].map((device) => ({ device, access: accessIn(entries, device) }));
    },

    addPlayer: async (code: string, device: string, playerId?: string) => {
      const entries = await load(code);
      if (entries.get(device)?.role !== 'player') {
        await save(code, device, { role: 'player', playerId });
      }
    },

    removePlayer: async (code: string, playerId: string) => {
      const devices = [...(await load(code))].flatMap(([device, entry]) =>
        entry.role === 'player' && entry.playerId === playerId ? [device] : [],
      );
      await Promise.all(devices.map((device) => redis.hDel(keyOf(code), device)));
      return devices;
    },

    ask: async (code: string, device: string, name: string) => {
      const entries = await load(code);
      const waiting = [...entries.values()].filter(({ role }) => role === 'asking');
      if (entries.has(device) || waiting.length >= MAX_REQUESTS) return false;
      await save(code, device, { role: 'asking', id: randomUUID(), name });
      return true;
    },

    answer: async (code: string, id: string, isAccepted: boolean) => {
      const asking = [...(await load(code))].find(
        ([, entry]) => entry.role === 'asking' && entry.id === id,
      );
      if (!asking) return null;
      const [device] = asking;
      if (isAccepted) await save(code, device, { role: 'granted' });
      else await redis.hDel(keyOf(code), device);
      return device;
    },
  };
};

export type AccessStore = ReturnType<typeof createAccessStore>;
