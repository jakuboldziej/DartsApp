import type { AddressInfo } from 'node:net';
import type {
  ClientToServerEvents,
  Game,
  PlayerStats,
  RoomAction,
  RoomReply,
  ServerToClientEvents,
} from '@dartsapp/shared';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import { afterAll, beforeAll, expect, inject, test } from 'vitest';
import { startServer } from '@/startServer';

const redisUrl = process.env.TEST_REDIS_URL ?? 'redis://localhost:6379/2';
const settings = { startScore: 301, doubleIn: false, out: 'double', legsToWin: 1, setsToWin: 1 };
const password = 'correct horse battery';
const run = Date.now().toString(36);
const total = (points: number, dartCount = 3): RoomAction => ({
  type: 'total',
  total: points,
  dartCount,
});
const firstWins = [total(180), total(60), total(81), total(60), total(40, 2)];

const device = 'c'.repeat(64);

let server: Awaited<ReturnType<typeof startServer>>;
let socket: Socket<ServerToClientEvents, ClientToServerEvents>;
let count = 0;

beforeAll(async () => {
  server = await startServer({
    port: 0,
    redisUrl,
    mongoUrl: inject('mongoUrl'),
    jwtSecret: 'test',
    appUrl: 'http://app.test',
    sendMail: () => Promise.resolve(),
    trustedProxies: 1,
  });
  const { port } = server.httpServer.address() as AddressInfo;
  socket = io(`http://localhost:${port}`, {
    transports: ['websocket'],
    forceNew: true,
    auth: { device },
  });
});

afterAll(async () => {
  socket.disconnect();
  await server.close();
});

const signUp = async () => {
  count += 1;
  const nick = `Gracz ${count} ${run}`;
  const ip = `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 256)).join('.')}`;
  const client = request
    .agent(server.httpServer)
    .set({ 'X-Forwarded-For': ip, 'X-Device': device });
  const email = `games${count}-${run}@example.com`;
  await client.post('/api/auth/register').send({ email, nick, password });
  return {
    nick,
    client,
    games: async (offset = 0) =>
      ((await client.get(`/api/games?offset=${offset}`)).body as { games: Game[] }).games,
    stats: async () =>
      ((await client.get('/api/games/stats')).body as { stats: PlayerStats }).stats,
  };
};

const openRoom = async (client: ReturnType<typeof request.agent>, names: string[]) => {
  const { code } = (
    await client.post('/api/rooms').set('X-Device', device).send({ settings, names })
  ).body as {
    code: string;
  };
  let version = 1;
  const send = async (action: RoomAction) =>
    (await socket.timeout(2000).emitWithAck('room:act', { code, version, action })) as RoomReply;
  const act = async (...actions: RoomAction[]) => {
    for (const action of actions) {
      expect(await send(action)).toMatchObject({ ok: true });
      version += 1;
    }
  };
  const skipVersion = () => {
    version += 1;
  };
  return Object.assign(act, { code, send, skipVersion });
};

test('a finished game counts for every player whose nick was entered', async () => {
  const [ania, bartek] = [await signUp(), await signUp()];
  const act = await openRoom(ania.client, [ania.nick, bartek.nick.toUpperCase(), 'Gość']);
  await act({ type: 'remove', playerId: '2' }, { type: 'start' }, ...firstWins.slice(0, -1));
  expect(await ania.games()).toEqual([]);

  await act(firstWins[4] as RoomAction);
  const [game] = await bartek.games();
  expect(game).toMatchObject({
    settings,
    sides: [
      { place: 1, points: 301, darts: 8, bestTurn: 180, checkout: 40 },
      { place: 2, points: 120, darts: 6, players: [{ name: bartek.nick }] },
    ],
  });
  expect(await ania.stats()).toMatchObject({
    games: 1,
    wins: 1,
    rivals: [{ name: bartek.nick, games: 1, wins: 1 }],
    tons: { from100: 0, from140: 0, max: 1 },
    trend: [{ average: (301 / 8) * 3 }],
  });
});

test('only its players open a saved game with all throws', async () => {
  const [ania, stranger] = [await signUp(), await signUp()];
  const act = await openRoom(ania.client, [ania.nick, 'Gość']);
  await act({ type: 'start' }, ...firstWins);
  const [{ id } = { id: '' }] = await ania.games();
  const open = (client: ReturnType<typeof request.agent>, game = id) =>
    client.get(`/api/games/${game}`);

  expect((await open(ania.client)).body).toMatchObject({
    game: { id, settings, sets: [{ legs: [{ turns: [{ total: 180 }, {}, {}, {}, {}] }] }] },
  });
  expect((await open(ania.client, 'other')).status).toBe(404);
  expect((await open(stranger.client)).status).toBe(404);
  expect((await open(request.agent(server.httpServer))).status).toBe(401);
});

test('a shared game opens without an account and hides who has one', async () => {
  const [ania, stranger] = [await signUp(), await signUp()];
  const act = await openRoom(ania.client, [ania.nick, 'Gość']);
  await act({ type: 'start' }, ...firstWins);
  const [{ id } = { id: '' }] = await ania.games();
  const share = (client: ReturnType<typeof request.agent>) => client.post(`/api/games/${id}/share`);
  const visitor = request.agent(server.httpServer);
  const open = (token: string) => visitor.get(`/api/games/shared/${token}`);

  expect((await share(stranger.client)).status).toBe(404);
  expect((await share(visitor)).status).toBe(401);
  expect((await open(id)).status).toBe(404);

  const { token } = (await share(ania.client)).body as { token: string };
  expect((await share(ania.client)).body).toEqual({ token });
  const body = (await open(token)).body as unknown;
  expect(body).toMatchObject({
    game: {
      id: token,
      sides: [{ place: 1, players: [{ id: '0', name: ania.nick }] }, { place: 2 }],
      sets: [{ legs: [{ turns: [{ total: 180 }, {}, {}, {}, {}] }] }],
    },
  });
  expect(JSON.stringify(body)).not.toContain('userId');
});

test('undoing the last dart takes the game back and a rematch adds another', async () => {
  const [ania, bartek] = [await signUp(), await signUp()];
  const act = await openRoom(ania.client, [ania.nick, bartek.nick]);
  await act({ type: 'start' }, ...firstWins, { type: 'undo' });
  expect(await ania.games()).toEqual([]);

  await act(total(40, 1), { type: 'rematch' });
  expect(await ania.games()).toHaveLength(1);
  await act(...firstWins);
  expect(await bartek.stats()).toMatchObject({ games: 2, wins: 0 });
  expect(await ania.games(1)).toHaveLength(1);
});

test('training alone starts at once and has separate stats', async () => {
  const ania = await signUp();
  const train = (names: string[]) =>
    ania.client.post('/api/rooms').send({ settings, names, isTraining: true });
  const { code } = (await train([ania.nick])).body as { code: string };
  expect((await train([ania.nick])).status).toBe(409);

  for (const [index, action] of [total(180), total(81), total(40, 2)].entries()) {
    const sent = { code, version: index + 2, action };
    expect(await socket.timeout(2000).emitWithAck('room:act', sent)).toMatchObject({ ok: true });
  }

  expect(await ania.games()).toMatchObject([{ sides: [{ place: 1, darts: 8 }] }]);
  expect(await ania.stats()).toMatchObject({
    games: 0,
    wins: 0,
    rivals: [],
    training: { games: 1, bestTurn: 180, bestCheckout: 40 },
  });
});

test('a game started without logging in is not saved', async () => {
  const ania = await signUp();
  const act = await openRoom(request.agent(server.httpServer), [ania.nick, 'Gość']);
  await act({ type: 'start' }, ...firstWins);

  expect(await ania.games()).toEqual([]);
  expect((await request(server.httpServer).get('/api/games')).status).toBe(401);
  expect((await request(server.httpServer).get('/api/games/stats')).status).toBe(401);
});

test('logging in during a guest game saves it and the rematches', async () => {
  const [ania, bartek] = [await signUp(), await signUp()];
  const act = await openRoom(request.agent(server.httpServer), [ania.nick, bartek.nick, 'Gość']);
  await act({ type: 'remove', playerId: '2' }, { type: 'start' }, total(180));
  const claim = `/api/rooms/${act.code}/claim`;
  expect((await request(server.httpServer).post(claim)).status).toBe(401);

  await socket.timeout(2000).emitWithAck('room:watch', act.code);
  const announced = new Promise<unknown>((resolve) => socket.once('room:state', resolve));
  expect((await ania.client.post(claim)).status).toBe(204);
  expect(await announced).toMatchObject({ version: 5, ownerId: expect.any(String) as string });
  expect((await bartek.client.post(claim)).status).toBe(204);

  act.skipVersion();
  await act(...firstWins.slice(1), { type: 'rematch' }, ...firstWins);
  expect(await ania.stats()).toMatchObject({ games: 2, wins: 2 });
  expect(await bartek.games()).toHaveLength(2);
});

test('a guest game can be saved after it ends, unless a player is busy elsewhere', async () => {
  const ania = await signUp();
  const ended = await openRoom(request.agent(server.httpServer), [ania.nick, 'Gość']);
  await ended({ type: 'start' }, ...firstWins);
  await ania.client.post(`/api/rooms/${ended.code}/claim`);
  expect(await ania.games()).toHaveLength(1);

  const playing = await openRoom(ania.client, [ania.nick, 'Gość']);
  await playing({ type: 'start' });
  const second = await openRoom(request.agent(server.httpServer), [ania.nick, 'Gość']);
  await second({ type: 'start' });
  const refused = await ania.client.post(`/api/rooms/${second.code}/claim`);
  expect([refused.status, refused.body]).toEqual([
    409,
    { error: 'player-busy', busy: { name: ania.nick, code: playing.code } },
  ]);
  expect((await ania.client.post('/api/rooms/AAAAAA/claim')).status).toBe(404);
});

test('a guest who signed up takes over the games shared with the player who sent the link', async () => {
  const [ania, celina] = [await signUp(), await signUp()];
  const guest = `Łukasz (${run}`;
  for (const name of [guest, guest.toUpperCase()]) {
    const act = await openRoom(ania.client, [ania.nick, name]);
    await act({ type: 'start' }, ...firstWins);
  }
  const other = await openRoom(celina.client, [celina.nick, guest]);
  await other({ type: 'start' }, ...firstWins);
  const łukasz = await signUp();
  const link = async () =>
    (await ania.client.post('/api/games/guest-link').send({ name: guest })).body as object;
  const take = (client: ReturnType<typeof request.agent>, body: object) =>
    client.post('/api/games/take-guest-games').send(body);

  const sent = await link();
  expect((await take(request.agent(server.httpServer), sent)).status).toBe(401);
  expect((await take(łukasz.client, sent)).body).toEqual({ added: 2 });
  expect((await take(łukasz.client, sent)).status).toBe(400);
  expect((await take(łukasz.client, await link())).body).toEqual({ added: 0 });

  expect(await łukasz.stats()).toMatchObject({ games: 2, rivals: [{ name: ania.nick, games: 2 }] });
  expect(await ania.stats()).toMatchObject({
    games: 2,
    rivals: [{ name: łukasz.nick, isGuest: false, games: 2 }],
  });
  expect(await celina.stats()).toMatchObject({ rivals: [{ name: guest, isGuest: true }] });
});

test('a player cannot take over the guests of own games or players of deleted accounts', async () => {
  const ania = await signUp();
  const act = await openRoom(ania.client, [ania.nick, 'Gość']);
  await act({ type: 'start' }, ...firstWins);
  const link = (name: string) => ania.client.post('/api/games/guest-link').send({ name });

  const own = (await link('Gość')).body as object;
  expect((await ania.client.post('/api/games/take-guest-games').send(own)).body).toEqual({
    added: 0,
  });
  expect((await link('—')).status).toBe(400);
});

test('a phone opens its game on a waiting TV once', async () => {
  const { code } = await openRoom(request.agent(server.httpServer), ['Ania', 'Bartek']);
  const token = (await socket.timeout(2000).emitWithAck('tv:wait')) as string;
  const opened = new Promise((resolve) => socket.once('tv:open', resolve));
  const connect = (roomCode: string) =>
    request(server.httpServer).post(`/api/tv/${token}`).send({ code: roomCode });

  expect((await connect('AAAAAA')).status).toBe(404);
  expect((await connect(code)).status).toBe(204);
  expect(await opened).toBe(code);
  expect((await connect(code)).status).toBe(410);
});

test('a deleted account disappears from the games of others', async () => {
  const [ania, bartek] = [await signUp(), await signUp()];
  const act = await openRoom(ania.client, [ania.nick, bartek.nick]);
  await act({ type: 'start' }, ...firstWins);
  await ania.client.post('/api/auth/delete-account').send({ currentPassword: password });

  const games = await bartek.games();
  expect(games).toHaveLength(1);
  expect(JSON.stringify(games)).not.toContain(ania.nick);
  expect(games[0]?.sides[0]?.players).toEqual([{ id: '0', name: '—' }]);
});

test('accounts are told apart from guests, also when they join later', async () => {
  const [ania, bartek] = [await signUp(), await signUp()];
  const room = await openRoom(ania.client, [ania.nick.toUpperCase(), 'Gość']);
  const reply = await room.send({ type: 'join', name: bartek.nick });

  expect(reply.room?.match.sides.map(({ players }) => players[0])).toEqual([
    { id: '0', name: ania.nick, userId: expect.any(String) as string },
    { id: '1', name: 'Gość' },
    { id: '2', name: bartek.nick, userId: expect.any(String) as string },
  ]);
});

test('a player in one game cannot create, join or start another until it ends', async () => {
  const [ania, bartek] = [await signUp(), await signUp()];
  const waiting = await openRoom(bartek.client, [bartek.nick, ania.nick]);
  const lobby = await openRoom(bartek.client, [bartek.nick]);
  const playing = await openRoom(ania.client, [ania.nick, 'Gość']);
  await playing({ type: 'start' });
  const busy = { name: ania.nick, code: playing.code };

  const created = await bartek.client.post('/api/rooms').send({ settings, names: [ania.nick] });
  expect([created.status, created.body]).toEqual([409, { error: 'player-busy', busy }]);
  expect(await lobby.send({ type: 'join', name: ania.nick })).toMatchObject({
    error: 'player-busy',
    busy,
  });
  expect(await waiting.send({ type: 'start' })).toMatchObject({ error: 'player-busy', busy });

  await playing({ type: 'abandon' });
  await waiting({ type: 'start' });
  expect(await playing.send({ type: 'start' })).toMatchObject({
    busy: { name: ania.nick, code: waiting.code },
  });
  await waiting(...firstWins);
  await playing({ type: 'start' });
  expect(await waiting.send({ type: 'rematch' })).toMatchObject({ error: 'player-busy', busy });
});

test('a player finds the running game on every device until it ends', async () => {
  const [ania, bartek] = [await signUp(), await signUp()];
  const playing = async ({ client }: typeof ania) =>
    (await client.get('/api/rooms/playing')).body as unknown;
  const act = await openRoom(ania.client, [ania.nick, bartek.nick]);
  expect(await playing(bartek)).toEqual({ code: null });

  await act({ type: 'start' });
  expect(await playing(ania)).toEqual({ code: act.code });
  expect(await playing(bartek)).toEqual({ code: act.code });

  await act(...firstWins);
  expect(await playing(bartek)).toEqual({ code: null });
  await act({ type: 'rematch' });
  expect(await playing(bartek)).toEqual({ code: act.code });
  await act({ type: 'abandon' });
  expect(await playing(bartek)).toEqual({ code: null });
  expect((await request(server.httpServer).get('/api/rooms/playing')).status).toBe(401);
});

test('a logged in player finds accounts by the start of a nick', async () => {
  const ania = await signUp();
  const łukasz = `Łukasz${run}`;
  const other = request.agent(server.httpServer).set('X-Forwarded-For', '10.1.2.3');
  await other
    .post('/api/auth/register')
    .send({ email: `lukasz-${run}@example.com`, nick: łukasz, password });
  const search = async (text: string) =>
    (await ania.client.get('/api/players').query({ search: text })).body as unknown;

  expect(await search(łukasz.slice(0, -1).toUpperCase())).toEqual({ nicks: [łukasz] });
  expect(await search(`${łukasz}x`)).toEqual({ nicks: [] });
  expect((await ania.client.get('/api/players').query({ search: 'x' })).status).toBe(400);
  const statuses = async () =>
    (
      await ania.client
        .post('/api/players/statuses')
        .send({ names: ['Gość', ania.nick.toUpperCase(), łukasz] })
    ).body as unknown;
  expect(await statuses()).toEqual({ statuses: ['guest', 'account', 'account'] });
  const act = await openRoom(ania.client, [ania.nick, 'Gość']);
  await act({ type: 'start' });
  expect(await statuses()).toEqual({ statuses: ['guest', 'playing', 'account'] });
  expect((await request(server.httpServer).get('/api/players?search=Gracz')).status).toBe(401);
});

test('a player with an account gets control on another device, others do not', async () => {
  const [ania, bartek, celina] = [await signUp(), await signUp(), await signUp()];
  const act = await openRoom(ania.client, [ania.nick, bartek.nick]);
  await act({ type: 'start' });
  const phone = 'd'.repeat(64);
  const access = `/api/rooms/${act.code}/access`;
  expect((await celina.client.post(access).set('X-Device', phone)).status).toBe(403);
  expect(
    (await celina.client.post(`/api/rooms/${act.code}/claim`).set('X-Device', phone)).status,
  ).toBe(404);
  expect((await bartek.client.post(access).set('X-Device', phone)).status).toBe(204);

  const { port } = server.httpServer.address() as AddressInfo;
  const other: typeof socket = io(`http://localhost:${port}`, {
    transports: ['websocket'],
    forceNew: true,
    auth: { device: phone },
  });
  const reply = (await other.timeout(2000).emitWithAck('room:act', {
    code: act.code,
    version: 2,
    action: total(60),
  })) as RoomReply;
  other.disconnect();
  expect(reply.ok).toBe(true);
});

test('a guest is never blocked and a game abandoned halfway is not saved', async () => {
  const ania = await signUp();
  const first = await openRoom(ania.client, [ania.nick, 'Gość']);
  await first({ type: 'start' }, total(180));
  const second = await openRoom(request.agent(server.httpServer), ['Gość', ania.nick]);
  await second({ type: 'start' });
  await first({ type: 'abandon' });

  expect(await ania.games()).toEqual([]);
});

test('an account deleted during a game is not saved with it', async () => {
  const [ania, bartek] = [await signUp(), await signUp()];
  const act = await openRoom(ania.client, [ania.nick, bartek.nick]);
  await act({ type: 'start' });
  await ania.client.post('/api/auth/delete-account').send({ currentPassword: password });
  await act(...firstWins);

  expect((await bartek.games())[0]?.sides[0]?.players).toEqual([{ id: '0', name: '—' }]);
});
