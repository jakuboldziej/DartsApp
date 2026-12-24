import { z } from 'zod';
import { MAX_PLAYERS, matchSchema, playerSchema, x01SettingsSchema, type Match } from './match';
import { applyMatchAction, matchActionSchema } from './moves';
import { playMatch } from './x01';

export const ROOM_CODE_LENGTH = 6;
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const roomCodeSchema = z
  .string()
  .regex(new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`));

export const roomSchema = z.object({
  code: roomCodeSchema,
  version: z.int().min(1),
  isStarted: z.boolean(),
  createdAt: z.int().default(0),
  matchNumber: z.int().default(1),
  ownerId: z.string().optional(),
  match: matchSchema,
});

const nameSchema = playerSchema.shape.name;

export const isNameTaken = (names: string[], name: string) =>
  names.some((other) => other.toLowerCase() === name.trim().toLowerCase());

export const createRoomSchema = z.object({
  settings: x01SettingsSchema,
  names: z
    .array(nameSchema)
    .min(1)
    .max(MAX_PLAYERS)
    .refine(
      (names) => names.every((name, index) => !isNameTaken(names.slice(0, index), name)),
      'Player names must be unique',
    ),
  isTraining: z.boolean().optional(),
  isRandomOrder: z.boolean().optional(),
});

export const roomActionSchema = z.discriminatedUnion('type', [
  ...matchActionSchema.options,
  z.object({ type: z.literal('join'), name: nameSchema }),
  z.object({ type: z.literal('remove'), playerId: z.string() }),
  z.object({ type: z.literal('start') }),
  z.object({ type: z.literal('abandon') }),
]);

export const roomRequestSchema = z.object({
  code: roomCodeSchema,
  version: z.int(),
  action: roomActionSchema,
});

export const controlAskSchema = z.object({ code: roomCodeSchema, name: nameSchema });
export const controlAnswerSchema = z.object({
  code: roomCodeSchema,
  id: z.string(),
  isAccepted: z.boolean(),
});

export type ControlAsk = z.infer<typeof controlAskSchema>;
export type ControlAnswer = z.infer<typeof controlAnswerSchema>;
export type ControlRequest = { id: string; name: string };
export type RoomAccess = {
  role: 'player' | 'granted' | null;
  isWaiting: boolean;
  requests: ControlRequest[];
};

export type Room = z.infer<typeof roomSchema>;
export const gameIdOf = ({ code, createdAt, matchNumber }: Room) =>
  `${code}-${createdAt}-${matchNumber}`;

export type CreateRoom = z.infer<typeof createRoomSchema>;
export type RoomAction = z.infer<typeof roomActionSchema>;
export type RoomRequest = z.infer<typeof roomRequestSchema>;

export const playerStatusSchema = z.enum(['guest', 'account', 'playing']);

export type PlayerStatus = z.infer<typeof playerStatusSchema>;
export type BusyPlayer = { name: string; code: string };

export type RoomReply =
  | { ok: true; room: Room; access?: RoomAccess }
  | {
      ok: false;
      error: 'not-found' | 'conflict' | 'rejected' | 'forbidden' | 'unavailable' | 'player-busy';
      room?: Room;
      busy?: BusyPlayer;
    };

export type ClientToServerEvents = {
  'room:watch': (code: string, reply: (reply: RoomReply) => void) => void;
  'room:act': (request: RoomRequest, reply: (reply: RoomReply) => void) => void;
  'room:close': (code: string, reply: (isDone: boolean) => void) => void;
  'control:ask': (request: ControlAsk, reply: (isDone: boolean) => void) => void;
  'control:answer': (request: ControlAnswer, reply: (isDone: boolean) => void) => void;
  'tv:wait': (reply: (token: string) => void) => void;
};

export type ServerToClientEvents = {
  'room:state': (room: Room) => void;
  'room:closed': () => void;
  'room:access': (access: RoomAccess) => void;
  'tv:open': (code: string) => void;
};

export const createRoom = (
  code: string,
  match: Match,
  { createdAt = 0, ownerId }: { createdAt?: number; ownerId?: string | undefined } = {},
): Room => ({
  code,
  version: 1,
  isStarted: false,
  createdAt,
  matchNumber: 1,
  ownerId,
  match,
});

export const isRoomOver = ({ isStarted, match }: Room) =>
  isStarted && playMatch(match).next === null;

export const isRoomPlaying = (room: Room) => room.isStarted && !isRoomOver(room);

export const playerNames = ({ sides }: Match) =>
  sides.flatMap(({ players }) => players.map(({ name }) => name));

const addPlayer = (match: Match, name: string): Match => {
  const names = playerNames(match);
  if (names.length >= MAX_PLAYERS) throw new Error('Room is full');
  if (isNameTaken(names, name)) throw new Error('Name is taken');

  const ids = match.sides.flatMap(({ players }) => players.map(({ id }) => Number(id)));
  const id = String(Math.max(...ids) + 1);
  return { ...match, sides: [...match.sides, { players: [{ id, name }] }] };
};

const removePlayer = (match: Match, playerId: string): Match => {
  const sides = match.sides.filter(({ players }) => players.every(({ id }) => id !== playerId));
  if (sides.length === match.sides.length) throw new Error('Unknown player');
  if (sides.length === 0) throw new Error('Room needs a player');
  return { ...match, sides };
};

const applyToRoom = (room: Room, action: RoomAction): Omit<Room, 'version'> => {
  const isLobbyAction =
    action.type === 'join' || action.type === 'remove' || action.type === 'start';
  if (isLobbyAction === room.isStarted) throw new Error('Not allowed at this stage');

  switch (action.type) {
    case 'join':
      return { ...room, match: addPlayer(room.match, action.name) };
    case 'remove':
      return { ...room, match: removePlayer(room.match, action.playerId) };
    case 'start':
      return { ...room, isStarted: true };
    case 'abandon':
      return {
        ...room,
        isStarted: false,
        matchNumber: room.matchNumber + 1,
        match: { ...room.match, sets: [] },
      };
    case 'rematch':
      return {
        ...room,
        matchNumber: room.matchNumber + 1,
        match: applyMatchAction(room.match, action),
      };
    default:
      return { ...room, match: applyMatchAction(room.match, action) };
  }
};

export const applyRoomAction = (room: Room, action: RoomAction): Room => ({
  ...applyToRoom(room, action),
  version: room.version + 1,
});
