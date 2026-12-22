import {
  gameSides,
  playerStats,
  playMatch,
  type Game,
  type GameSide,
  type Match,
  type PlayerStats,
  type Room,
} from '@dartsapp/shared';
import type { Db } from 'mongodb';
import type { UserStore } from '@/auth/userStore';

export type GameDocument = {
  _id: string;
  finishedAt: Date;
  settings: Match['settings'];
  sides: GameSide[];
  sets?: Match['sets'];
};

const PAGE_SIZE = 20;
const DELETED_PLAYER = '—';

const isSameNick = (a: string, b: string) =>
  a.localeCompare(b, 'pl', { sensitivity: 'accent' }) === 0;

const isOver = ({ isStarted, match }: Room) => isStarted && playMatch(match).next === null;

const idOf = ({ code, createdAt, matchNumber }: Room) => `${code}-${createdAt}-${matchNumber}`;

export const createGameStore = async (db: Db, users: UserStore) => {
  const games = db.collection<GameDocument>('games');
  await games.createIndex({ 'sides.players.userId': 1, finishedAt: -1 }, {}, {});

  const save = async (room: Room) => {
    const sides = gameSides(room.match);
    const accounts = await users.findByNicks(
      sides.flatMap(({ players }) => players.map(({ name }) => name)),
    );
    if (accounts.length === 0) return;

    const { settings, sets } = room.match;
    const game = {
      settings,
      sets,
      sides: sides.map((side) => ({
        ...side,
        players: side.players.map(({ id, name }) => {
          const account = accounts.find(({ nick }) => isSameNick(nick, name));
          return account ? { id, name: account.nick, userId: account.id } : { id, name };
        }),
      })),
    };
    await games.updateOne(
      { _id: idOf(room) },
      { $set: game, $setOnInsert: { finishedAt: new Date() } },
      { upsert: true },
    );
  };

  return {
    record: async (before: Room, after: Room) => {
      if (!after.ownerId || isOver(before) === isOver(after)) return;
      if (isOver(after)) await save(after);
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
      return found.map(({ _id, finishedAt, settings, sides }) => ({
        id: _id,
        finishedAt: finishedAt.toISOString(),
        settings,
        sides,
      }));
    },

    stats: async (userId: string): Promise<PlayerStats> => {
      const found = await games
        .find({ 'sides.players.userId': userId }, { projection: { sides: 1 } })
        .sort({ finishedAt: -1 })
        .toArray();
      return playerStats(found, userId);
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
