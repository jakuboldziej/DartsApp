import type { AddressInfo } from 'node:net';
import type {
  AdminUser,
  Game,
  GameDetails,
  LiveGame,
  Page,
  Recalculation,
  Report,
  RoomAction,
} from '@dartsapp/shared';
import { MongoClient } from 'mongodb';
import { io } from 'socket.io-client';
import request from 'supertest';
import { afterAll, beforeAll, expect, inject, test } from 'vitest';
import { startServer } from '@/startServer';

const redisUrl = process.env.TEST_REDIS_URL ?? 'redis://localhost:6379/2';
const mongoUrl = inject('mongoUrl');
const password = 'correct horse battery';
const run = Date.now().toString(36);
const device = 'd'.repeat(64);
const settings = { startScore: 301, doubleIn: false, out: 'double', legsToWin: 1, setsToWin: 1 };

const mongo = new MongoClient(mongoUrl);
let server: Awaited<ReturnType<typeof startServer>>;
let admin: Awaited<ReturnType<typeof signUp>>;
let count = 0;

const browser = () => {
  const ip = `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 256)).join('.')}`;
  return request.agent(server.httpServer).set({ 'X-Forwarded-For': ip, 'X-Device': device });
};

const signUp = async () => {
  count += 1;
  const nick = `Admin.test ${count} ${run}`;
  const email = `admin${count}-${run}@example.com`;
  const client = browser();
  const response = await client.post('/api/auth/register').send({ email, nick, password });
  return { nick, email, client, id: (response.body as { user: { id: string } }).user.id };
};

const logIn = (email: string, secret = password) =>
  browser().post('/api/auth/login').send({ email, password: secret });

const makeAdmin = (email: string) =>
  mongo
    .db()
    .collection('users')
    .updateOne({ email }, { $set: { role: 'admin' } });

const findUsers = async (search: string) =>
  (await admin.client.get('/api/admin/users').query({ search })).body as Page<AdminUser>;

const passwordLink = async (id: string) => {
  const response = await admin.client.post(`/api/admin/users/${id}/password-link`);
  return (response.body as { link: string }).link;
};

const resetPassword = (link: string, secret: string) =>
  browser()
    .post('/api/auth/reset-password')
    .send({ token: link.split('#')[1], password: secret });

beforeAll(async () => {
  await mongo.connect();
  server = await startServer({
    port: 0,
    redisUrl,
    mongoUrl,
    jwtSecret: 'test',
    appUrl: 'https://app.test',
    sendMail: () => Promise.resolve(),
    trustedProxies: 1,
  });
  admin = await signUp();
  await makeAdmin(admin.email);
});

afterAll(() => Promise.all([server.close(), mongo.close()]));

test.each([
  ['get', '/users'],
  ['get', '/games'],
  ['get', '/games/live'],
  ['get', '/games/any'],
  ['post', '/games/recalculate'],
  ['get', '/reports'],
  ['post', '/users/any/email'],
  ['post', '/users/any/block'],
  ['post', '/users/any/password-link'],
  ['delete', '/users/any'],
  ['post', '/reports/any/resolve'],
] as const)('only an admin can %s %s', async (method, path) => {
  const { client } = await signUp();

  expect((await browser()[method](`/api/admin${path}`)).status).toBe(401);
  expect((await client[method](`/api/admin${path}`)).status).toBe(403);
});

test('users are found by a part of the nick or email, special characters included', async () => {
  const user = await signUp();

  expect(await findUsers(user.email.toUpperCase().slice(0, -4))).toMatchObject({
    total: 1,
    items: [{ id: user.id, nick: user.nick, email: user.email, isBlocked: false }],
  });
  expect((await findUsers(user.nick.slice(2))).total).toBe(1);
  expect((await findUsers(user.nick.replace('.', 'x'))).total).toBe(0);
  expect((await findUsers('.*')).total).toBe(0);
});

test('a blocked user is logged out at once and cannot log in until unblocked', async () => {
  const user = await signUp();
  const block = (isBlocked: boolean) =>
    admin.client.post(`/api/admin/users/${user.id}/block`).send({ isBlocked });

  expect((await block(true)).status).toBe(204);
  expect((await user.client.get('/api/games')).status).toBe(401);
  expect((await user.client.post('/api/auth/refresh')).status).toBe(401);
  const refused = await logIn(user.email);
  expect([refused.status, refused.body]).toEqual([403, { error: 'account-blocked' }]);
  expect((await logIn(user.email, 'wrong password')).body).toEqual({
    error: 'invalid-credentials',
  });
  expect((await findUsers(user.nick)).items[0]?.isBlocked).toBe(true);

  await block(false);
  expect((await logIn(user.email)).status).toBe(200);
});

test('a changed email replaces the old one, is unconfirmed and cannot be taken', async () => {
  const [user, other] = [await signUp(), await signUp()];
  const email = `new-${user.email}`;
  const oldLink = await passwordLink(user.id);
  const change = (value: string) =>
    admin.client.post(`/api/admin/users/${user.id}/email`).send({ email: value });

  expect((await change(other.email)).body).toEqual({ error: 'email-taken' });
  expect((await change('nonsense')).status).toBe(400);
  expect((await change(email)).status).toBe(204);
  expect((await logIn(user.email)).status).toBe(401);
  expect((await logIn(email)).body).toMatchObject({ user: { email, isEmailVerified: false } });
  expect((await resetPassword(oldLink, 'another password')).status).toBe(400);
});

test('a password link given by an admin works once and does not confirm the email', async () => {
  const user = await signUp();
  const link = await passwordLink(user.id);
  expect(link).toMatch(/^https:\/\/app\.test\/reset-password#/);

  expect((await resetPassword(link, 'another password')).status).toBe(204);
  expect((await resetPassword(link, 'third password 3')).status).toBe(400);
  expect((await logIn(user.email, 'another password')).body).toMatchObject({
    user: { isEmailVerified: false },
  });
});

test('admins are protected and unknown accounts are reported', async () => {
  const other = await signUp();
  await makeAdmin(other.email);

  for (const id of [admin.id, other.id]) {
    expect((await admin.client.delete(`/api/admin/users/${id}`)).status).toBe(403);
    expect((await admin.client.post(`/api/admin/users/${id}/password-link`)).status).toBe(403);
  }
  expect((await admin.client.delete('/api/admin/users/nonsense')).status).toBe(404);
  expect((await admin.client.delete(`/api/admin/users/${'0'.repeat(24)}`)).status).toBe(404);
});

test('reports reach the admin, can be resolved and disappear with their author', async () => {
  const user = await signUp();
  const text = `Nie działa ${run}`;
  const own = async () =>
    ((await admin.client.get('/api/admin/reports')).body as Page<Report>).items.find(
      (report) => report.text === text,
    );

  expect((await browser().post('/api/reports').send({ text })).status).toBe(401);
  expect((await user.client.post('/api/reports').send({ text: ' ' })).status).toBe(400);
  expect((await user.client.post('/api/reports').send({ text })).status).toBe(204);
  const report = await own();
  expect(report).toMatchObject({ nick: user.nick, email: user.email, isResolved: false });

  const path = `/api/admin/reports/${report?.id ?? ''}/resolve`;
  await admin.client.post(path).send({ isResolved: true });
  expect((await own())?.isResolved).toBe(true);
  await admin.client.post(path).send({ isResolved: false });
  expect((await own())?.isResolved).toBe(false);
  expect(
    (await admin.client.post('/api/admin/reports/any/resolve').send({ isResolved: true })).status,
  ).toBe(404);

  await admin.client.delete(`/api/admin/users/${user.id}`);
  expect(await own()).toBeUndefined();
  expect((await logIn(user.email)).status).toBe(401);
});

test('the admin sees a game while it is played and after it ends', async () => {
  const user = await signUp();
  const { port } = server.httpServer.address() as AddressInfo;
  const socket = io(`http://localhost:${port}`, {
    transports: ['websocket'],
    forceNew: true,
    auth: { device },
  });
  const created = await user.client
    .post('/api/rooms')
    .send({ settings, names: [user.nick, 'Gość'] });
  const { code } = created.body as { code: string };
  let version = 1;
  const act = async (...actions: RoomAction[]) => {
    for (const action of actions) {
      expect(
        await socket.timeout(2000).emitWithAck('room:act', { code, version, action }),
      ).toMatchObject({ ok: true });
      version += 1;
    }
  };
  const total = (points: number, dartCount = 3): RoomAction => ({
    type: 'total',
    total: points,
    dartCount,
  });
  const live = async () =>
    ((await admin.client.get('/api/admin/games/live')).body as { games: LiveGame[] }).games.find(
      (game) => game.code === code,
    );

  expect(await live()).toBeUndefined();
  await act({ type: 'start' });
  expect(await live()).toMatchObject({ names: [user.nick, 'Gość'], settings });
  await act(total(180), total(60), total(81), total(60), total(40, 2));
  expect(await live()).toBeUndefined();
  socket.disconnect();

  const { items } = (await admin.client.get('/api/admin/games')).body as Page<Game>;
  const saved = items.find(({ sides }) =>
    sides.some(({ players }) => players.some(({ userId }) => userId === user.id)),
  );
  const opened = await admin.client.get(`/api/admin/games/${saved?.id ?? ''}`);
  expect(opened.body).toMatchObject({ game: { id: saved?.id, sets: [{}] } });
  expect((await admin.client.get('/api/admin/games/none')).status).toBe(404);
});

test('recalculation restores results from throws and leaves other games alone', async () => {
  const user = await signUp();
  const games = mongo.db().collection<{ _id: string; sides: object[] }>('games');
  const turn = (playerId: string, total: number, dartCount = 3) => ({ playerId, total, dartCount });
  const sets = [
    {
      legs: [
        {
          turns: [turn('0', 180), turn('1', 60), turn('0', 81), turn('1', 45), turn('0', 40, 2)],
        },
      ],
    },
  ];
  const wrong = { points: 1, darts: 1, bestTurn: 1, checkout: 0 };
  const sides = [
    { ...wrong, place: 2, players: [{ id: '0', name: user.nick, userId: user.id }] },
    { ...wrong, place: 1, players: [{ id: '1', name: 'Gość' }] },
  ];
  const now = new Date();
  const game = { finishedAt: now, createdAt: now, updatedAt: now, settings, sides };
  const [wrongId, oldId, brokenId] = ['wrong', 'old', 'broken'].map((name) => `${name}-${run}`) as [
    string,
    string,
    string,
  ];
  await games.insertMany([
    { ...game, _id: wrongId, sets },
    { ...game, _id: oldId },
    { ...game, _id: brokenId, sets: [{ legs: [{ turns: [turn('0', 180)] }] }] },
  ] as never[]);
  const recalculate = async () =>
    (await admin.client.post('/api/admin/games/recalculate')).body as Recalculation;
  const open = async (id: string) =>
    ((await admin.client.get(`/api/admin/games/${id}`)).body as { game: GameDetails }).game;

  expect(await recalculate()).toMatchObject({ corrected: 1, withoutThrows: 1, failed: 1 });
  expect((await open(wrongId)).sides).toEqual([
    { ...sides[0], place: 1, points: 301, darts: 8, bestTurn: 180, checkout: 40 },
    { ...sides[1], place: 2, points: 105, darts: 6, bestTurn: 60, checkout: 0 },
  ]);
  expect((await open(oldId)).sides).toEqual(sides);
  expect((await open(brokenId)).sides).toEqual(sides);
  expect((await user.client.get('/api/games/stats')).body).toMatchObject({
    stats: { games: 3, wins: 1, bestTurn: 180, bestCheckout: 40 },
  });
  expect(await recalculate()).toMatchObject({ corrected: 0, withoutThrows: 1, failed: 1 });
});
