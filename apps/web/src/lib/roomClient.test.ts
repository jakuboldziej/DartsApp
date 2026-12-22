import {
  applyRoomAction,
  createMatch,
  createRoom,
  type Room,
  type RoomAction,
} from '@dartsapp/shared';
import { expect, test } from 'vitest';
import { connectToRoom, type RoomSocket, type RoomView } from './roomClient';

const total = (points: number): RoomAction => ({ type: 'total', total: points, dartCount: 3 });
const started = applyRoomAction(
  createRoom(
    'K7Q2XM',
    createMatch({ startScore: 501, doubleIn: false, out: 'double', legsToWin: 1, setsToWin: 1 }, [
      'Ania',
      'Marek',
    ]),
  ),
  { type: 'start' },
);
const totals = (room: Room | null) =>
  room?.match.sets[0]?.legs[0]?.turns.map((turn) => ('total' in turn ? turn.total : null)) ?? [];
const player = { role: 'player', isWaiting: false, requests: [] };
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

const setup = async () => {
  const listeners = new Map<string, (payload?: unknown) => void>();
  const requests: { version: number; reply: (value: unknown) => void; fail: () => void }[] = [];
  const views: RoomView[] = [];
  const fake = {
    connected: true,
    active: true,
    on: (event: string, listener: (payload?: unknown) => void) => listeners.set(event, listener),
    timeout: () => fake,
    emitWithAck: (event: string, payload: { version: number }) =>
      event === 'room:watch'
        ? Promise.resolve({ ok: true, room: started, access: player })
        : new Promise((resolve, reject) => {
            requests.push({
              version: payload.version,
              reply: resolve,
              fail: () => {
                reject(new Error('timeout'));
              },
            });
          }),
  };
  const connection = connectToRoom(
    'K7Q2XM',
    (view) => views.push(view),
    fake as unknown as RoomSocket,
  );
  const emit = (event: string, payload?: unknown) => listeners.get(event)?.(payload);
  emit('connect');
  await settle();
  return { ...connection, requests, emit, view: () => views.at(-1) };
};

test('entries show at once and are sent one by one', async () => {
  const { act, requests, view } = await setup();
  act(total(60));
  act(total(45));

  expect(totals(view()?.room ?? null)).toEqual([60, 45]);
  expect(requests).toHaveLength(1);

  requests[0]?.reply({ ok: true, room: applyRoomAction(started, total(60)) });
  await settle();
  expect(requests.map(({ version }) => version)).toEqual([2, 3]);
  expect(totals(view()?.room ?? null)).toEqual([60, 45]);
});

test('a conflict drops waiting entries and shows the server state', async () => {
  const { act, requests, view } = await setup();
  act(total(60));
  act(total(45));
  requests[0]?.reply({
    ok: false,
    error: 'conflict',
    room: applyRoomAction(started, total(100)),
  });
  await settle();

  expect(totals(view()?.room ?? null)).toEqual([100]);
  expect(view()?.wasRejected).toBe(true);
  expect(requests).toHaveLength(1);
});

test('a busy player is named until the next entry', async () => {
  const { act, requests, view } = await setup();
  const busy = { name: 'Ania', code: 'ABCDEF' };
  act(total(60));
  requests[0]?.reply({ ok: false, error: 'player-busy', busy, room: started });
  await settle();
  expect(view()).toMatchObject({ busy, wasRejected: false });

  act(total(45));
  expect(view()?.busy).toBeNull();
});

test('a state from another device replaces older ones only', async () => {
  const { emit, view } = await setup();
  const newer = applyRoomAction(started, total(100));
  emit('room:state', newer);
  emit('room:state', started);

  expect(view()?.room).toEqual(newer);
});

test('a lost connection rolls back unsent entries and an unanswered one is reported', async () => {
  const { act, requests, emit, view } = await setup();
  act(total(60));
  emit('disconnect');
  expect(view()).toMatchObject({ isConnected: false });
  expect(totals(view()?.room ?? null)).toEqual([]);

  requests[0]?.fail();
  await settle();
  expect(view()?.wasRejected).toBe(true);
});

test('an invalid entry is not sent', async () => {
  const { act, requests } = await setup();
  act(total(179));

  expect(requests).toHaveLength(0);
});

test('a denied request is reported until the next one', async () => {
  const { emit, view } = await setup();
  const access = { role: null, isWaiting: false, requests: [] };
  emit('room:access', access);
  expect(view()?.wasDenied).toBe(false);

  emit('room:access', { ...access, isWaiting: true });
  emit('room:access', access);
  expect(view()?.wasDenied).toBe(true);

  emit('room:access', { ...access, isWaiting: true });
  expect(view()?.wasDenied).toBe(false);
});
