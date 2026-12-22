import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type {
  ClientToServerEvents,
  Room,
  RoomAccess,
  RoomAction,
  RoomReply,
  ServerToClientEvents,
} from '@dartsapp/shared';
import { io, type Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, inject, test } from 'vitest';
import { startServer } from '@/startServer';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

const redisUrl = process.env.TEST_REDIS_URL ?? 'redis://localhost:6379/2';
const settings = { startScore: 301, doubleIn: false, out: 'double', legsToWin: 1, setsToWin: 1 };
const start: RoomAction = { type: 'start' };
const total = (points: number): RoomAction => ({ type: 'total', total: points, dartCount: 3 });

let webDir: string;
let servers: Awaited<ReturnType<typeof startServer>>[] = [];
const clients: Client[] = [];

beforeAll(async () => {
  webDir = await mkdtemp(join(tmpdir(), 'dartsapp-'));
  await mkdir(join(webDir, 'assets'));
  await writeFile(join(webDir, 'index.html'), 'the app');
  await writeFile(join(webDir, 'assets', 'app.js'), 'the code');
  servers = await Promise.all(
    [1, 2].map(() =>
      startServer({
        port: 0,
        redisUrl,
        mongoUrl: inject('mongoUrl'),
        jwtSecret: 'test',
        appUrl: 'http://app.test',
        sendMail: () => Promise.resolve(),
        webDir,
      }),
    ),
  );
});

afterEach(() => {
  for (const client of clients.splice(0)) client.disconnect();
});

afterAll(async () => {
  await Promise.all(servers.map((server) => server.close()));
  await rm(webDir, { recursive: true });
});

const urlOf = (server: number) => {
  const { port } = servers[server]?.httpServer.address() as AddressInfo;
  return `http://localhost:${port}`;
};

const HOST = 'a'.repeat(64);
const VIEWER = 'b'.repeat(64);

const connect = (server = 0, device = HOST): Client => {
  const client: Client = io(urlOf(server), {
    transports: ['websocket'],
    forceNew: true,
    auth: { device },
  });
  clients.push(client);
  return client;
};

const postRoom = (body: object) =>
  fetch(`${urlOf(0)}/api/rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Device': HOST },
    body: JSON.stringify(body),
  });

const newRoom = async (...names: string[]) => {
  const response = await postRoom({ settings, names });
  expect(response.status).toBe(201);
  return ((await response.json()) as { code: string }).code;
};

const act = (
  client: Client,
  code: string,
  version: number,
  action: RoomAction,
): Promise<RoomReply> => client.timeout(2000).emitWithAck('room:act', { code, version, action });
const watch = (client: Client, code: string): Promise<RoomReply> =>
  client.timeout(2000).emitWithAck('room:watch', code);
const nextState = (client: Client) =>
  new Promise<Room>((resolve) => {
    client.once('room:state', resolve);
  });

test('GET /health reports status and locales', async () => {
  const response = await fetch(`${urlOf(0)}/health`);

  expect(await response.json()).toEqual({ status: 'ok', locales: ['pl', 'en'] });
});

test.each([
  ['no players', { settings, names: [] }],
  ['no settings', { names: ['Ania'] }],
])('a room with %s is not created', async (_name, body) => {
  expect((await postRoom(body)).status).toBe(400);
});

test('devices on two server instances see the same game', async () => {
  const code = await newRoom('Ania');
  const [phone, computer] = [connect(0), connect(1)];
  await watch(phone, code);
  expect(await watch(computer, code)).toMatchObject({ ok: true, room: { version: 1 } });

  const joined = nextState(phone);
  await act(computer, code, 1, { type: 'join', name: 'Marek' });
  expect(await joined).toMatchObject({ version: 2, match: { sides: [{}, {}] } });

  const started = nextState(computer);
  await act(phone, code, 2, start);
  expect(await started).toMatchObject({ isStarted: true });

  const thrown = nextState(computer);
  const reply = await act(phone, code, 3, total(180));
  expect(reply).toMatchObject({ ok: true, room: { version: 4 } });
  expect(await thrown).toEqual(reply.room);
});

test('only one of two simultaneous throws is saved', async () => {
  const code = await newRoom('Ania', 'Marek');
  const [phone, computer] = [connect(0), connect(1)];
  await act(phone, code, 1, start);

  const replies = await Promise.all([
    act(phone, code, 2, total(60)),
    act(computer, code, 2, total(60)),
  ]);

  expect(replies.map(({ ok }) => ok).sort()).toEqual([false, true]);
  expect(replies.find(({ ok }) => !ok)).toMatchObject({ error: 'conflict', room: { version: 3 } });
});

test('a device that lost connection gets the current game back', async () => {
  const code = await newRoom('Ania', 'Marek');
  const [phone, computer] = [connect(0), connect(1)];
  await watch(phone, code);
  await act(computer, code, 1, start);
  phone.disconnect();
  await act(computer, code, 2, total(100));

  phone.connect();
  expect(await watch(phone, code)).toMatchObject({ ok: true, room: { version: 3 } });
});

test('invalid requests are rejected and change nothing', async () => {
  const code = await newRoom('Ania', 'Marek');
  const client = connect();
  await act(client, code, 1, start);

  expect(await act(client, code, 2, total(179))).toMatchObject({ ok: false, error: 'rejected' });
  expect(await act(client, code, 2, { type: 'hack' } as never)).toMatchObject({
    error: 'rejected',
  });
  expect(await act(client, 'ZZZZZZ', 1, start)).toMatchObject({ error: 'not-found' });
  expect(await watch(client, 'nope')).toMatchObject({ error: 'not-found' });
  expect(await watch(client, code)).toMatchObject({ room: { version: 2 } });
});

const nextAccess = (client: Client) =>
  new Promise<RoomAccess>((resolve) => {
    client.once('room:access', resolve);
  });

test('a viewer enters darts only after a player accepts', async () => {
  const code = await newRoom('Ania', 'Marek');
  const [host, viewer] = [connect(0), connect(1, VIEWER)];
  expect(await watch(host, code)).toMatchObject({ access: { role: 'player' } });
  expect(await watch(viewer, code)).toMatchObject({ access: { role: null } });
  expect(await act(viewer, code, 1, start)).toMatchObject({ error: 'forbidden' });
  await act(host, code, 1, start);
  expect(await act(viewer, code, 2, total(60))).toMatchObject({ error: 'forbidden' });

  const ask = async () => {
    const asked = nextAccess(host);
    expect(await viewer.timeout(2000).emitWithAck('control:ask', { code, name: 'Ola' })).toBe(true);
    const { requests } = await asked;
    expect(requests).toMatchObject([{ name: 'Ola' }]);
    return requests[0]?.id ?? '';
  };
  const answer = (client: Client, id: string, isAccepted: boolean) =>
    client.timeout(2000).emitWithAck('control:answer', { code, id, isAccepted });

  const first = await ask();
  expect(await watch(viewer, code)).toMatchObject({ access: { isWaiting: true, requests: [] } });
  expect(await answer(viewer, first, true)).toBe(false);
  expect(await answer(host, first, false)).toBe(true);
  expect(await act(viewer, code, 2, total(60))).toMatchObject({ error: 'forbidden' });

  const second = await ask();
  const granted = nextAccess(viewer);
  expect(await answer(host, second, true)).toBe(true);
  expect(await granted).toMatchObject({ role: 'granted', isWaiting: false });
  expect(await act(viewer, code, 2, total(60))).toMatchObject({ ok: true });
  expect(await act(viewer, code, 3, { type: 'abandon' })).toMatchObject({ error: 'forbidden' });
});

test('a player closes the lobby for everyone, but not a running game', async () => {
  const code = await newRoom('Ania', 'Marek');
  const [host, viewer] = [connect(0), connect(1, VIEWER)];
  await watch(viewer, code);
  const close = (client: Client) => client.timeout(2000).emitWithAck('room:close', code);
  expect(await close(viewer)).toBe(false);
  await act(host, code, 1, start);
  expect(await close(host)).toBe(false);
  await act(host, code, 2, { type: 'abandon' });

  const closed = new Promise<void>((resolve) => {
    viewer.once('room:closed', resolve);
  });
  expect(await close(host)).toBe(true);
  await closed;
  expect(await watch(host, code)).toMatchObject({ error: 'not-found' });
});

test('joining in the lobby gives control until the player is removed', async () => {
  const code = await newRoom('Ania', 'Marek');
  const [host, friend] = [connect(0), connect(1, VIEWER)];
  await watch(friend, code);
  const joined = nextAccess(friend);
  await act(friend, code, 1, { type: 'join', name: 'Ola' });
  expect(await joined).toMatchObject({ role: 'player' });

  const removed = nextAccess(friend);
  await act(host, code, 2, { type: 'remove', playerId: '2' });
  expect(await removed).toMatchObject({ role: null });
  expect(await act(friend, code, 3, start)).toMatchObject({ error: 'forbidden' });
});

test.each([
  ['/', 200, 'the app'],
  ['/room/K7Q2XM', 200, 'the app'],
  ['/assets/app.js', 200, 'the code'],
  ['/assets/old.js', 404, null],
  ['/api/unknown', 404, null],
])('the built web app is served at %s', async (path, status, text) => {
  const response = await fetch(`${urlOf(0)}${path}`);
  const body = await response.text();

  expect(response.status).toBe(status);
  if (text) expect(body).toBe(text);
  else expect(body).not.toContain('the app');
});

test('every API response has its own request id and errors do not reveal details', async () => {
  const send = () =>
    fetch(`${urlOf(0)}/api/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Request-Id': 'from-client' },
      body: '{',
    });
  const [first, second] = [await send(), await send()];
  const ids = [first, second].map(({ headers }) => headers.get('x-request-id'));

  expect(first.status).toBe(400);
  expect(await first.json()).toEqual({ error: 'invalid-request' });
  expect(ids[0]).toMatch(/^[0-9a-f-]{36}$/);
  expect(ids[1]).not.toBe(ids[0]);
});
