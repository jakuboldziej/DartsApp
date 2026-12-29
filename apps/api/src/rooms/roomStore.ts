import { randomInt } from 'node:crypto';
import {
  createRoom,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  roomSchema,
  type Match,
  type Room,
} from '@dartsapp/shared';

const TTL_SECONDS = 24 * 60 * 60;
const MAX_CODE_ATTEMPTS = 5;
const SCAN_BATCH = 500;

const SAVE_IF_VERSION = `
local version = redis.call('HGET', KEYS[1], 'version') or '0'
if version ~= ARGV[1] then return 0 end
redis.call('HSET', KEYS[1], 'version', ARGV[2], 'room', ARGV[3])
redis.call('EXPIRE', KEYS[1], ARGV[4])
return 1
`;

const DELETE_IF_VERSION = `
if redis.call('HGET', KEYS[1], 'version') ~= ARGV[1] then return 0 end
return redis.call('DEL', KEYS[1])
`;

type RedisCommands = {
  hGet: (key: string, field: string) => Promise<string | null>;
  scanIterator: (options: { MATCH: string; COUNT: number }) => AsyncIterable<string[]>;
  eval: (script: string, options: { keys: string[]; arguments: string[] }) => Promise<unknown>;
};

const keyOf = (code: string) => `dartsapp:room:${code}`;

const randomCode = () =>
  Array.from({ length: ROOM_CODE_LENGTH }, () =>
    ROOM_CODE_ALPHABET.charAt(randomInt(ROOM_CODE_ALPHABET.length)),
  ).join('');

export const createRoomStore = (redis: RedisCommands) => {
  const save = async (room: Room, expectedVersion: number) => {
    const saved = await redis.eval(SAVE_IF_VERSION, {
      keys: [keyOf(room.code)],
      arguments: [
        String(expectedVersion),
        String(room.version),
        JSON.stringify(room),
        String(TTL_SECONDS),
      ],
    });
    return saved === 1;
  };

  const read = async (key: string): Promise<Room | null> => {
    const stored = await redis.hGet(key, 'room');
    return stored ? roomSchema.parse(JSON.parse(stored)) : null;
  };

  return {
    save,

    remove: async ({ code, version }: Room) => {
      const removed = await redis.eval(DELETE_IF_VERSION, {
        keys: [keyOf(code)],
        arguments: [String(version)],
      });
      return removed === 1;
    },

    get: (code: string) => read(keyOf(code)),

    list: async (): Promise<Room[]> => {
      const keys = new Set<string>();
      const pattern = keyOf('?'.repeat(ROOM_CODE_LENGTH));
      for await (const batch of redis.scanIterator({ MATCH: pattern, COUNT: SCAN_BATCH })) {
        for (const key of batch) keys.add(key);
      }
      const rooms = await Promise.all([...keys].map(read));
      return rooms.filter((room) => room !== null);
    },

    create: async (match: Match, ownerId?: string): Promise<Room> => {
      for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
        const room = createRoom(randomCode(), match, { createdAt: Date.now(), ownerId });
        if (await save(room, 0)) return room;
      }
      throw new Error('No free room code');
    },
  };
};

export type RoomStore = ReturnType<typeof createRoomStore>;
