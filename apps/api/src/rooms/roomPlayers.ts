import { isRoomPlaying, playerNames, type BusyPlayer, type Match } from '@dartsapp/shared';
import type { UserStore } from '@/auth/userStore';
import type { RoomStore } from '@/rooms/roomStore';

const TTL_SECONDS = 24 * 60 * 60;

type RedisCommands = {
  get: (key: string) => Promise<string | null>;
  set: (
    key: string,
    value: string,
    options: { expiration: { type: 'EX'; value: number } },
  ) => Promise<string | null>;
};

const keyOf = (userId: string) => `dartsapp:playing:${userId}`;

const isSameNick = (a: string, b: string) =>
  a.localeCompare(b, 'pl', { sensitivity: 'accent' }) === 0;

const accountsIn = ({ sides }: Match) =>
  sides.flatMap(({ players }) =>
    players.flatMap(({ name, userId }) => (userId ? [{ name, userId }] : [])),
  );

export const createRoomPlayers = (redis: RedisCommands, rooms: RoomStore, users: UserStore) => {
  const findPlaying = async (userId: string): Promise<string | null> => {
    const code = await redis.get(keyOf(userId));
    const room = code && (await rooms.get(code));
    if (!room || !isRoomPlaying(room)) return null;
    return accountsIn(room.match).some((player) => player.userId === userId) ? code : null;
  };

  const findAccounts = async (names: string[]) => {
    const accounts = await users.findByNicks(names);
    return names.map((name) => accounts.find(({ nick }) => isSameNick(nick, name)));
  };

  return {
    findPlaying,
    findAccounts,

    linkAccounts: async (match: Match): Promise<Match> => {
      const names = playerNames(match);
      const accounts = await findAccounts(names);
      return {
        ...match,
        sides: match.sides.map((side) => ({
          players: side.players.map((player) => {
            const account = accounts[names.indexOf(player.name)];
            return account ? { ...player, name: account.nick, userId: account.id } : player;
          }),
        })),
      };
    },

    findBusy: async (match: Match, ownCode?: string): Promise<BusyPlayer | null> => {
      for (const { name, userId } of accountsIn(match)) {
        const code = await findPlaying(userId);
        if (code && code !== ownCode) return { name, code };
      }
      return null;
    },

    markPlaying: async (match: Match, code: string) => {
      await Promise.all(
        accountsIn(match).map(({ userId }) =>
          redis.set(keyOf(userId), code, { expiration: { type: 'EX', value: TTL_SECONDS } }),
        ),
      );
    },
  };
};

export type RoomPlayers = ReturnType<typeof createRoomPlayers>;
