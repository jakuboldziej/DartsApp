import { MongoClient } from 'mongodb';
import { createClient } from 'redis';
import request from 'supertest';
import { afterAll, beforeAll, expect, inject, test } from 'vitest';
import { startServer } from '@/startServer';

const redisUrl = process.env.TEST_REDIS_URL ?? 'redis://localhost:6379/2';
const mongoUrl = inject('mongoUrl');
const password = 'test-password-1';

const mongo = new MongoClient(mongoUrl);
const redis = createClient({ url: redisUrl });
let server: Awaited<ReturnType<typeof startServer>>;
let count = 0;

beforeAll(async () => {
  await Promise.all([mongo.connect(), redis.connect()]);
  server = await startServer({ port: 0, redisUrl, mongoUrl, jwtSecret: 'test' });
});

afterAll(() => Promise.all([server.close(), mongo.close(), redis.close()]));

const newUser = () => {
  count += 1;
  return { email: `player${count}@example.com`, nick: `Player ${count}`, password };
};
const browser = () => request.agent(server.httpServer);
const send = (path: string, body?: object, cookie = '') =>
  request(server.httpServer).post(`/api/auth/${path}`).set('Cookie', cookie).send(body);

const cookieOf = (response: request.Response, name: string) => {
  const cookies = (response.get('Set-Cookie') ?? []).filter((line) => line.startsWith(`${name}=`));
  return cookies.at(-1) ?? '';
};
const refreshOf = (response: request.Response) => cookieOf(response, 'refresh').split(';')[0] ?? '';

test('registration logs in and stores only an Argon2id hash', async () => {
  const client = browser();
  const input = newUser();
  const response = await client.post('/api/auth/register').send(input);

  expect(response.status).toBe(201);
  expect(response.body).toEqual({
    user: { id: expect.any(String) as string, email: input.email, nick: input.nick },
  });
  expect(cookieOf(response, 'access')).toMatch(/HttpOnly; SameSite=Lax/);
  expect(cookieOf(response, 'refresh')).toMatch(/Path=\/api\/auth;.*HttpOnly; SameSite=Lax/);
  expect((await client.get('/api/auth/me')).body).toEqual(response.body);

  const stored = await mongo.db().collection('users').findOne({ email: input.email });
  expect(stored?.passwordHash).toMatch(/^\$argon2id\$/);
  expect(JSON.stringify(stored)).not.toContain(password);
});

test('an email and a nick can be used once, whatever the letter case', async () => {
  const first = newUser();
  await send('register', first);

  const sameEmail = await send('register', { ...newUser(), email: first.email.toUpperCase() });
  const sameNick = await send('register', { ...newUser(), nick: first.nick.toUpperCase() });
  expect([sameEmail.status, sameEmail.body]).toEqual([409, { error: 'email-taken' }]);
  expect([sameNick.status, sameNick.body]).toEqual([409, { error: 'nick-taken' }]);
});

test.each([
  ['register', { email: 'x', nick: 'x', password }],
  ['login', { email: { $ne: null }, password: { $ne: null } }],
  ['login', undefined],
])('%s rejects invalid input %j', async (path, body) => {
  const response = await send(path, body);

  expect([response.status, response.body]).toEqual([400, { error: 'invalid-input' }]);
});

test('login works only with the right password and does not reveal which emails exist', async () => {
  const user = newUser();
  await send('register', user);

  const wrong = await send('login', { email: user.email, password: 'wrong-password' });
  const unknown = await send('login', { email: 'nobody@example.com', password });
  expect([wrong.status, wrong.body]).toEqual([401, { error: 'invalid-credentials' }]);
  expect([unknown.status, unknown.body]).toEqual([wrong.status, wrong.body]);
  expect((await send('login', { email: user.email, password })).status).toBe(200);
});

test('refresh replaces the token and tolerates two tabs refreshing at once', async () => {
  const first = refreshOf(await send('register', newUser()));
  const [one, two] = await Promise.all([
    send('refresh', undefined, first),
    send('refresh', undefined, first),
  ]);

  expect([one.status, two.status]).toEqual([200, 200]);
  const replacements = [one, two].map(refreshOf).filter(Boolean);
  expect(replacements).toHaveLength(1);
  expect(replacements[0]).not.toBe(first);
  expect((await send('refresh', undefined, replacements[0])).status).toBe(200);
});

test('an old refresh token used later ends the whole session', async () => {
  const stolen = refreshOf(await send('register', newUser()));
  const current = refreshOf(await send('refresh', undefined, stolen));
  const sessionId = stolen.split('=')[1]?.split('.')[0] ?? '';
  await redis.hSet(`dartsapp:session:${sessionId}`, 'rotatedAt', '0');

  expect((await send('refresh', undefined, stolen)).status).toBe(401);
  expect((await send('refresh', undefined, current)).status).toBe(401);
});

test('logout ends the session', async () => {
  const client = browser();
  const refresh = refreshOf(await client.post('/api/auth/register').send(newUser()));

  expect((await client.post('/api/auth/logout')).status).toBe(204);
  expect((await client.get('/api/auth/me')).body).toEqual({ user: null });
  expect((await send('refresh', undefined, refresh)).status).toBe(401);
});

test('a missing, forged or expired access token does not identify anyone', async () => {
  const me = (cookie: string) =>
    request(server.httpServer).get('/api/auth/me').set('Cookie', cookie);
  const refresh = refreshOf(await send('register', newUser()));

  expect((await me('')).body).toEqual({ user: null });
  expect((await me('access=forged')).body).toEqual({ user: null });
  expect((await me(refresh)).status).toBe(401);
});
