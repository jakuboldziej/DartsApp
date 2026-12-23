import { MongoClient } from 'mongodb';
import { createClient } from 'redis';
import request from 'supertest';
import { afterAll, beforeAll, expect, inject, test, vi } from 'vitest';
import type { Mail } from '@/auth/mailer';
import { startServer } from '@/startServer';

const redisUrl = process.env.TEST_REDIS_URL ?? 'redis://localhost:6379/2';
const mongoUrl = inject('mongoUrl');
const password = 'test-password-1';

const mongo = new MongoClient(mongoUrl);
const redis = createClient({ url: redisUrl });
let server: Awaited<ReturnType<typeof startServer>>;
const run = Date.now().toString(36);
let count = 0;
const mails: Mail[] = [];

beforeAll(async () => {
  await Promise.all([mongo.connect(), redis.connect()]);
  server = await startServer({
    port: 0,
    redisUrl,
    mongoUrl,
    jwtSecret: 'test',
    appUrl: 'https://app.test',
    trustedProxies: 1,
    sendMail: (mail) => {
      mails.push(mail);
      return Promise.resolve();
    },
  });
});

afterAll(() => Promise.all([server.close(), mongo.close(), redis.close()]));

const newUser = () => {
  count += 1;
  return { email: `player${count}-${run}@example.com`, nick: `Player ${count}`, password };
};
const newIp = () => `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 256)).join('.')}`;
const browser = () => request.agent(server.httpServer).set('X-Forwarded-For', newIp());
const send = (path: string, body?: object, cookie = '', ip = newIp()) =>
  request(server.httpServer)
    .post(`/api/auth/${path}`)
    .set('Cookie', cookie)
    .set('X-Forwarded-For', ip)
    .send(body);
const mailTo = (address: string, path: string) =>
  vi.waitFor(() => {
    const found = mails.findLast(({ to, text }) => to === address && text.includes(path));
    if (!found) throw new Error(`No ${path} mail to ${address}`);
    return found;
  });
const tokenFrom = ({ text }: Mail) => /#(\S+)/.exec(text)?.[1] ?? '';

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
    user: {
      id: expect.any(String) as string,
      email: input.email,
      nick: input.nick,
      isEmailVerified: false,
      locale: 'pl',
    },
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

const signUp = async () => {
  const user = newUser();
  const client = browser();
  await client.post('/api/auth/register').send(user);
  const act = (path: string, body: object = {}) => client.post(`/api/auth/${path}`).send(body);
  const me = async () =>
    ((await client.get('/api/auth/me')).body as { user: Record<string, unknown> | null }).user;
  return { ...user, act, me };
};
const canLogIn = async (email: string, attempt: string) =>
  (await send('login', { email, password: attempt })).status === 200;

test('the link from the registration mail confirms the address once', async () => {
  const user = await signUp();
  const mail = await mailTo(user.email, 'https://app.test/verify-email#');
  const token = tokenFrom(mail);

  expect((await send('verify-email', { token: `${token}x` })).body).toEqual({
    error: 'invalid-token',
  });
  expect((await send('verify-email', { token })).status).toBe(204);
  expect(await user.me()).toMatchObject({ isEmailVerified: true });
  expect((await send('verify-email', { token })).status).toBe(400);
});

test('mails use the language of the request', async () => {
  const user = newUser();
  await send('register', user).set('Accept-Language', 'en');

  expect((await mailTo(user.email, '/verify-email#')).subject).toMatch(/^Confirm/);
});

test('an account remembers its language', async () => {
  const user = await signUp();

  expect((await user.act('change-locale', { locale: 'de' })).status).toBe(400);
  expect((await user.act('change-locale', { locale: 'en' })).status).toBe(204);
  expect(await user.me()).toMatchObject({ locale: 'en' });
});

test('a password reset works once, ends every session and cancels other links', async () => {
  const user = await signUp();
  await user.act('change-email', { email: `new-${user.email}`, currentPassword: password });
  const emailToken = tokenFrom(await mailTo(`new-${user.email}`, '/verify-email#'));

  expect((await send('forgot-password', { email: user.email })).status).toBe(204);
  const token = tokenFrom(await mailTo(user.email, 'https://app.test/reset-password#'));
  const reset = { token, password: 'brand-new-password' };
  expect((await send('reset-password', reset)).status).toBe(204);

  expect((await send('reset-password', reset)).body).toEqual({ error: 'invalid-token' });
  expect((await user.act('refresh')).status).toBe(401);
  expect((await send('verify-email', { token: emailToken })).status).toBe(400);
  expect(await canLogIn(user.email, password)).toBe(false);
  expect(await canLogIn(user.email, reset.password)).toBe(true);
});

test('asking to reset an unknown address looks the same and sends nothing', async () => {
  const email = `stranger-${run}@example.com`;

  expect((await send('forgot-password', { email })).status).toBe(204);
  await send('forgot-password', { email: (await signUp()).email });
  expect(mails.filter(({ to }) => to === email)).toEqual([]);
});

test('changing the password keeps this device and logs out the others', async () => {
  const user = await signUp();
  const other = refreshOf(await send('login', { email: user.email, password }));
  const change = { currentPassword: password, password: 'brand-new-password' };

  expect((await user.act('change-password', { ...change, currentPassword: 'wrong' })).status).toBe(
    403,
  );
  expect((await user.act('change-password', change)).status).toBe(204);
  expect((await user.act('refresh')).status).toBe(200);
  expect((await send('refresh', undefined, other)).status).toBe(401);
  expect(await canLogIn(user.email, change.password)).toBe(true);
});

test('a new email address counts only after its owner confirms it', async () => {
  const user = await signUp();
  const taken = await signUp();
  const email = `new-${user.email}`;
  const change = (to: string) => user.act('change-email', { email: to, currentPassword: password });

  expect((await change(taken.email)).body).toEqual({ error: 'email-taken' });
  expect((await change(email)).status).toBe(204);
  expect(await user.me()).toMatchObject({ email: user.email });

  await send('verify-email', { token: tokenFrom(await mailTo(email, '/verify-email#')) });
  expect(await user.me()).toMatchObject({ email, isEmailVerified: true });
  expect(mails.some(({ to, text }) => to === user.email && !text.includes('#'))).toBe(true);
});

test('deleting an account needs the password and removes its data', async () => {
  const user = await signUp();

  expect((await user.act('delete-account', { currentPassword: 'wrong' })).status).toBe(403);
  expect((await user.act('delete-account', { currentPassword: password })).status).toBe(204);
  expect(await user.me()).toBeNull();
  expect(await mongo.db().collection('users').findOne({ email: user.email })).toBeNull();
  expect(await canLogIn(user.email, password)).toBe(false);
});

test('account changes need a login', async () => {
  const body = { email: 'a@example.com', currentPassword: password, password, locale: 'en' };

  for (const path of [
    'change-password',
    'change-email',
    'change-locale',
    'delete-account',
    'resend-verification',
  ])
    expect((await send(path, body)).body).toEqual({ error: 'no-session' });
});

test('repeated wrong passwords are blocked only for that address and device', async () => {
  const { email } = await signUp();
  const attempt = (guess: string, ip: string) => send('login', { email, password: guess }, '', ip);
  const attacker = newIp();
  for (let index = 0; index < 5; index += 1) await attempt('wrong', attacker);

  const blocked = await attempt(password, attacker);
  expect([blocked.status, blocked.body]).toEqual([429, { error: 'too-many-attempts' }]);
  expect(Number(blocked.get('Retry-After'))).toBeGreaterThan(0);
  expect((await attempt(password, newIp())).status).toBe(200);
});

test('a successful login clears the counter', async () => {
  const { email } = await signUp();
  const ip = newIp();
  const statuses: number[] = [];
  for (let round = 0; round < 3; round += 1) {
    await send('login', { email, password: 'wrong' }, '', ip);
    await send('login', { email, password: 'wrong' }, '', ip);
    statuses.push((await send('login', { email, password }, '', ip)).status);
  }

  expect(statuses).toEqual([200, 200, 200]);
});

test('one address gets at most three mails an hour', async () => {
  const { email } = await signUp();
  const statuses: number[] = [];
  for (let index = 0; index < 4; index += 1)
    statuses.push((await send('forgot-password', { email })).status);

  expect(statuses).toEqual([204, 204, 204, 429]);
});
