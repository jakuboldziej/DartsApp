import { z } from 'zod';
import { isPossibleTotal } from './totals';

export const MAX_PLAYERS = 8;
export const DARTS_PER_TURN = 3;

const idSchema = z.string().min(1);

export const playerSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1).max(30),
  userId: idSchema.optional(),
});

export const sideSchema = z.object({
  players: z.array(playerSchema).min(1).max(2),
});

export const dartSchema = z
  .object({
    segment: z.union([z.int().min(0).max(20), z.literal(25)]),
    multiplier: z.literal([1, 2, 3]),
  })
  .refine(
    ({ segment, multiplier }) =>
      multiplier === 1 || (segment !== 0 && !(segment === 25 && multiplier === 3)),
    'There is no such field on the board',
  );

export const turnSchema = z.union([
  z.strictObject({ playerId: idSchema, darts: z.array(dartSchema).min(1).max(DARTS_PER_TURN) }),
  z
    .strictObject({
      playerId: idSchema,
      total: z.int().min(0).max(180),
      dartCount: z.int().min(1).max(DARTS_PER_TURN),
    })
    .refine(({ total, dartCount }) => isPossibleTotal(total, dartCount), 'Impossible total'),
]);

export const legSchema = z.object({ turns: z.array(turnSchema) });

export const setSchema = z.object({ legs: z.array(legSchema) });

export const x01SettingsSchema = z.object({
  startScore: z.literal([301, 501, 701]),
  doubleIn: z.boolean(),
  out: z.enum(['straight', 'double', 'master']),
  legsToWin: z.int().min(1),
  setsToWin: z.int().min(1),
  winnerOnly: z.boolean().optional(),
});

export const matchSchema = z
  .object({
    settings: x01SettingsSchema,
    sides: z.array(sideSchema).min(1),
    sets: z.array(setSchema),
    isRandomOrder: z.boolean().optional(),
  })
  .superRefine(({ sides, sets }, ctx) => {
    const ids = sides.flatMap((side) => side.players.map((player) => player.id));
    const known = new Set(ids);

    if (ids.length > MAX_PLAYERS) {
      ctx.addIssue({ code: 'custom', path: ['sides'], message: 'Too many players' });
    }
    if (known.size !== ids.length) {
      ctx.addIssue({ code: 'custom', path: ['sides'], message: 'Player ids must be unique' });
    }
    if (sets.some((set) => set.legs.some((leg) => leg.turns.some((t) => !known.has(t.playerId))))) {
      ctx.addIssue({ code: 'custom', path: ['sets'], message: 'Turn of an unknown player' });
    }
  });

export type Player = z.infer<typeof playerSchema>;
export type Side = z.infer<typeof sideSchema>;
export type Dart = z.infer<typeof dartSchema>;
export type Turn = z.infer<typeof turnSchema>;
export type Leg = z.infer<typeof legSchema>;
export type MatchSet = z.infer<typeof setSchema>;
export type X01Settings = z.infer<typeof x01SettingsSchema>;
export type Match = z.infer<typeof matchSchema>;
