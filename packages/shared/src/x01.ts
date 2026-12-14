import { z } from 'zod';
import type { Side, Turn } from './match';

export const x01SettingsSchema = z.object({
  startScore: z.literal([301, 501, 701]),
  doubleIn: z.boolean(),
  out: z.enum(['double', 'straight']),
});

export type X01Settings = z.infer<typeof x01SettingsSchema>;

export type X01TurnResult = { remaining: number; result: 'scored' | 'bust' | 'won' };

export type X01LegState = { remaining: number[]; winner: number | null };

export const playTurn = (
  remaining: number,
  turn: Turn,
  { startScore, doubleIn, out }: X01Settings,
): X01TurnResult => {
  const throws =
    'darts' in turn
      ? turn.darts.map(({ segment, multiplier }) => ({
          points: segment * multiplier,
          isDouble: multiplier === 2,
        }))
      : [{ points: turn.total, isDouble: true }];
  const lowestPlayable = out === 'double' ? 2 : 1;
  let left = remaining;

  for (const { points, isDouble } of throws) {
    if (doubleIn && left === startScore && !isDouble) continue;

    left -= points;
    if (left === 0 && (out === 'straight' || isDouble)) return { remaining: 0, result: 'won' };
    if (left < lowestPlayable) return { remaining, result: 'bust' };
  }

  return { remaining: left, result: 'scored' };
};

export const playLeg = (sides: Side[], turns: Turn[], settings: X01Settings): X01LegState => {
  const remaining: number[] = sides.map(() => settings.startScore);

  for (const turn of turns) {
    const side = sides.findIndex(({ players }) => players.some(({ id }) => id === turn.playerId));
    const before = remaining[side];
    if (before === undefined) throw new Error('Turn of an unknown player');

    const played = playTurn(before, turn, settings);
    remaining[side] = played.remaining;
    if (played.result === 'won') return { remaining, winner: side };
  }

  return { remaining, winner: null };
};
