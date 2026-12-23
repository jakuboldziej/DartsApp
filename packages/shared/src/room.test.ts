import { expect, test } from 'vitest';
import { createMatch } from './moves';
import {
  applyRoomAction,
  createRoom,
  createRoomSchema,
  playerNames,
  roomCodeSchema,
  type Room,
  type RoomAction,
} from './room';
import { playMatch } from './x01';

const settings = {
  startScore: 301,
  doubleIn: false,
  out: 'double',
  legsToWin: 1,
  setsToWin: 1,
} as const;
const roomOf = (...names: string[]) => createRoom('K7Q2XM', createMatch(settings, names));
const act = (room: Room, ...actions: RoomAction[]) => actions.reduce(applyRoomAction, room);
const total = (points: number): RoomAction => ({ type: 'total', total: points, dartCount: 3 });
const start: RoomAction = { type: 'start' };

test.each([
  ['K7Q2XM', true],
  ['k7q2xm', false],
  ['K7Q2X', false],
  ['K7Q2XO', false],
  ['K7Q2X1', false],
])('room code %s valid: %s', (code, valid) => {
  expect(roomCodeSchema.safeParse(code).success).toBe(valid);
});

test.each([
  [['Ania'], true],
  [['Ania', 'Marek'], true],
  [[], false],
  [['Ania', ' ania '], false],
  [Array.from({ length: 9 }, (_, index) => `P${index}`), false],
])('room for %j valid: %s', (names, valid) => {
  expect(createRoomSchema.safeParse({ settings, names }).success).toBe(valid);
});

test('players join and leave before the start and keep unique ids', () => {
  const room = act(
    roomOf('Ania', 'Marek'),
    { type: 'remove', playerId: '0' },
    { type: 'join', name: 'Ola' },
  );

  expect(playerNames(room.match)).toEqual(['Marek', 'Ola']);
  expect(room.match.sides.map(({ players }) => players[0]?.id)).toEqual(['1', '2']);
  expect(room.version).toBe(3);
});

test('a started room plays the match, undoes and starts a rematch', () => {
  const playing = act(roomOf('Ania', 'Marek'), start, total(180), total(60));
  expect(playing.match.sets[0]?.legs[0]?.turns).toHaveLength(2);
  expect(act(playing, { type: 'undo' }).match.sets[0]?.legs[0]?.turns).toHaveLength(1);

  const finished = act(playing, total(121));
  expect(act(finished, { type: 'rematch' })).toMatchObject({
    isStarted: true,
    match: { sets: [] },
  });
});

test('a rematch takes the given order and keeps every player', () => {
  const finished = act(roomOf('Ania', 'Marek'), start, total(180), total(60), total(121));
  const namesAfter = (order?: string[]) =>
    playerNames(act(finished, { type: 'rematch', order }).match);

  expect(namesAfter(['1', '0'])).toEqual(['Marek', 'Ania']);
  expect(namesAfter()).toEqual(['Ania', 'Marek']);
  expect(namesAfter(['1', '1', 'x'])).toHaveLength(2);
});

test('one player can train alone', () => {
  const training = act(roomOf('Ania'), start, total(180), total(180), total(121));

  expect(playMatch(training.match)).toMatchObject({ places: [0], next: null });
});

test('an abandoned game goes back to the lobby without its throws', () => {
  const room = act(roomOf('Ania', 'Marek'), start, total(180), { type: 'abandon' });

  expect(room).toMatchObject({ isStarted: false, matchNumber: 2, match: { sets: [] } });
  expect(act(room, { type: 'join', name: 'Ola' }, start).isStarted).toBe(true);
});

test.each<[string, Room, RoomAction]>([
  ['abandoning before the start', roomOf('Ania', 'Ola'), { type: 'abandon' }],
  ['a taken name', roomOf('Ania'), { type: 'join', name: 'ANIA' }],
  ['a ninth player', roomOf('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'), { type: 'join', name: 'i' }],
  ['removing the last player', roomOf('Ania'), { type: 'remove', playerId: '0' }],
  ['removing an unknown player', roomOf('Ania', 'Ola'), { type: 'remove', playerId: '7' }],
  ['a throw before the start', roomOf('Ania', 'Ola'), total(60)],
  ['joining after the start', act(roomOf('Ania', 'Ola'), start), { type: 'join', name: 'Jan' }],
  ['an early rematch', act(roomOf('Ania', 'Ola'), start), { type: 'rematch' }],
  ['an impossible total', act(roomOf('Ania', 'Ola'), start), total(179)],
])('rejects %s', (_name, room, action) => {
  expect(() => applyRoomAction(room, action)).toThrow();
});
