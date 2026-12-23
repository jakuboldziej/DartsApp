import {
  DELETED_PLAYER,
  gameSides,
  isRoomOver,
  playerStats,
  type Game,
  type GameDetails,
  type GameSide,
  type Match,
  type Player,
  type PlayerStats,
  type Room,
  type User,
} from '@dartsapp/shared';
import type { Db } from 'mongodb';
import type { UserStore } from '@/auth/userStore';
import { timestampedCollection, type Timestamps } from '@/timestamps';

export type GameDocument = Timestamps & {
  _id: string;
  finishedAt: Date;
  settings: Match['settings'];
  sides: GameSide[];
  sets?: Match['sets'];
};

const PAGE_SIZE = 20;

const isRecorded = (room: Room) => Boolean(room.ownerId) && isRoomOver(room);

const toGame = ({
  _id,
  finishedAt,
  settings,
  sides,
}: Pick<GameDocument, '_id' | 'finishedAt' | 'settings' | 'sides'>): Game => ({
  id: _id,
  finishedAt: finishedAt.toISOString(),
  settings,
  sides,
});

const idOf = ({ code, createdAt, matchNumber }: Room) => `${code}-${createdAt}-${matchNumber}`;

export const createGameStore = async (db: Db, users: UserStore) => {
  const games = await timestampedCollection<GameDocument>(db, 'games', 'finishedAt');
  await games.createIndex({ 'sides.players.userId': 1, finishedAt: -1 }, {}, {});

  const withCurrentAccount = async ({ id, name, userId }: Player): Promise<Player> => {
    if (!userId) return { id, name };
    const account = await users.get(userId);
    return account ? { id, name: account.nick, userId } : { id, name: DELETED_PLAYER };
  };

  const save = async (room: Room) => {
    const { settings, sets } = room.match;
    const sides = await Promise.all(
      gameSides(room.match).map(async (side) => ({
        ...side,
        players: await Promise.all(side.players.map(withCurrentAccount)),
      })),
    );
    if (sides.every(({ players }) => players.every(({ userId }) => !userId))) return;

    const game = { settings, sets, sides };
    await games.updateOne(
      { _id: idOf(room) },
      { $set: game, $setOnInsert: { finishedAt: new Date() } },
      { upsert: true },
    );
  };

  return {
    record: async (before: Room, after: Room) => {
      if (isRecorded(before) === isRecorded(after)) return;
      if (isRecorded(after)) await save(after);
      else if (before.matchNumber === after.matchNumber)
        await games.deleteOne({ _id: idOf(after) });
    },

    list: async (userId: string, offset: number): Promise<Game[]> => {
      const found = await games
        .find({ 'sides.players.userId': userId }, { projection: { sets: 0 } })
        .sort({ finishedAt: -1, _id: 1 })
        .skip(offset)
        .limit(PAGE_SIZE)
        .toArray();
      return found.map(toGame);
    },

    get: async (userId: string, id: string): Promise<GameDetails | null> => {
      const game = await games.findOne({ _id: id, 'sides.players.userId': userId });
      return game && { ...toGame(game), sets: game.sets ?? [] };
    },

    stats: async (userId: string): Promise<PlayerStats> => {
      const found = await games
        .find({ 'sides.players.userId': userId }, { projection: { sides: 1 } })
        .sort({ finishedAt: -1 })
        .toArray();
      return playerStats(found, userId);
    },

    linkGuest: async (fromUserId: string, name: string, { id, nick }: User): Promise<number> => {
      const pattern = new RegExp(`^${name.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&')}$`, 'i');
      const { modifiedCount } = await games.updateMany(
        {
          'sides.players.userId': { $eq: fromUserId, $ne: id },
          sides: {
            $elemMatch: {
              players: { $elemMatch: { name: pattern, userId: { $exists: false } } },
            },
          },
        },
        {
          $set: {
            'sides.$[].players.$[guest].name': nick,
            'sides.$[].players.$[guest].userId': id,
          },
        },
        { arrayFilters: [{ 'guest.name': pattern, 'guest.userId': { $exists: false } }] },
      );
      return modifiedCount;
    },

    forgetPlayer: async (userId: string) => {
      await games.updateMany(
        { 'sides.players.userId': userId },
        {
          $set: { 'sides.$[].players.$[player].name': DELETED_PLAYER },
          $unset: { 'sides.$[].players.$[player].userId': '' },
        },
        { arrayFilters: [{ 'player.userId': userId }] },
      );
      await games.deleteMany({ 'sides.players.userId': { $exists: false } });
    },
  };
};

export type GameStore = Awaited<ReturnType<typeof createGameStore>>;
