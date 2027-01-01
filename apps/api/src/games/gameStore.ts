import { randomBytes } from 'node:crypto';
import {
  DELETED_PLAYER,
  gameIdOf,
  gameSides,
  isRoomOver,
  playerStats,
  type Game,
  type GameDetails,
  type GameSide,
  type Match,
  type Page,
  type Player,
  type PlayerStats,
  type Recalculation,
  type Room,
  type User,
} from '@dartsapp/shared';
import type { Db, Filter } from 'mongodb';
import type { Logger } from 'pino';
import type { UserStore } from '@/auth/userStore';
import { escapePattern } from '@/escapePattern';
import { hasSameResults, recalculateSides } from '@/games/recalculate';
import { timestampedCollection, type Timestamps } from '@/timestamps';

export type GameDocument = Timestamps & {
  _id: string;
  finishedAt: Date;
  settings: Match['settings'];
  sides: GameSide[];
  sets?: Match['sets'];
  shareToken?: string;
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

const toDetails = (game: GameDocument): GameDetails => ({
  ...toGame(game),
  sets: game.sets ?? [],
});

export const createGameStore = async (db: Db, users: UserStore) => {
  const games = await timestampedCollection<GameDocument>(db, 'games', 'finishedAt');
  await games.createIndex({ 'sides.players.userId': 1, finishedAt: -1 }, {}, {});
  await games.createIndex({ finishedAt: -1 }, {}, {});
  await games.createIndex({ shareToken: 1 }, { unique: true, sparse: true }, {});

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
      { _id: gameIdOf(room) },
      { $set: game, $setOnInsert: { finishedAt: new Date() } },
      { upsert: true },
    );
  };

  const findPage = async (filter: Filter<GameDocument>, offset: number): Promise<Game[]> => {
    const found = await games
      .find(filter, { projection: { sets: 0 } })
      .sort({ finishedAt: -1, _id: 1 })
      .skip(offset)
      .limit(PAGE_SIZE)
      .toArray();
    return found.map(toGame);
  };

  const findDetails = async (filter: Filter<GameDocument>): Promise<GameDetails | null> => {
    const game = await games.findOne(filter);
    return game && toDetails(game);
  };

  const recalculateGame = async (
    { _id, updatedAt, settings, sides, sets }: GameDocument,
    log: Logger,
  ): Promise<'correct' | 'corrected' | 'withoutThrows' | 'failed'> => {
    if (!sets?.length) return 'withoutThrows';
    try {
      const recalculated = recalculateSides({ settings, sides, sets });
      if (hasSameResults(recalculated, sides)) return 'correct';
      const { matchedCount } = await games.updateOne(
        { _id, updatedAt },
        { $set: { sides: recalculated } },
      );
      if (matchedCount === 1) return 'corrected';
      log.warn({ gameId: _id }, 'Game changed during recalculation');
    } catch (err) {
      log.warn({ err, gameId: _id }, 'Game was not recalculated');
    }
    return 'failed';
  };

  return {
    record: async (before: Room, after: Room) => {
      if (isRecorded(before) === isRecorded(after)) return;
      if (isRecorded(after)) await save(after);
      else if (before.matchNumber === after.matchNumber)
        await games.deleteOne({ _id: gameIdOf(after) });
    },

    list: (userId: string, offset: number) => findPage({ 'sides.players.userId': userId }, offset),

    listAll: async (offset: number): Promise<Page<Game>> => {
      const [items, total] = await Promise.all([findPage({}, offset), games.countDocuments()]);
      return { items, total };
    },

    get: (userId: string, id: string) => findDetails({ _id: id, 'sides.players.userId': userId }),

    getAny: (id: string) => findDetails({ _id: id }),

    share: async (userId: string, id: string): Promise<string | null> => {
      const own = { _id: id, 'sides.players.userId': userId };
      await games.updateOne(
        { ...own, shareToken: { $exists: false } },
        { $set: { shareToken: randomBytes(16).toString('base64url') } },
      );
      return (await games.findOne(own))?.shareToken ?? null;
    },

    getShared: async (shareToken: string): Promise<GameDetails | null> => {
      const game = await games.findOne({ shareToken });
      if (!game) return null;
      const sides = game.sides.map((side) => ({
        ...side,
        players: side.players.map(({ id, name }) => ({ id, name })),
      }));
      return toDetails({ ...game, _id: shareToken, sides });
    },

    stats: async (userId: string): Promise<PlayerStats> => {
      const found = await games
        .find({ 'sides.players.userId': userId })
        .sort({ finishedAt: -1 })
        .toArray();
      return playerStats(found.map(toDetails), userId);
    },

    recalculate: async (log: Logger): Promise<Recalculation> => {
      const counts = { correct: 0, corrected: 0, withoutThrows: 0, failed: 0 };
      for await (const game of games.find()) counts[await recalculateGame(game, log)] += 1;
      const { correct, corrected, withoutThrows, failed } = counts;
      const checked = correct + corrected + withoutThrows + failed;
      return { checked, corrected, withoutThrows, failed };
    },

    linkGuest: async (fromUserId: string, name: string, { id, nick }: User): Promise<number> => {
      const pattern = new RegExp(`^${escapePattern(name)}$`, 'i');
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
