import { createRoomSchema } from '@dartsapp/shared';
import { z } from 'zod';

const KEY = 'dartsapp.setup';

const setupSchema = createRoomSchema.extend({ isRandomOrder: z.boolean() });

export type GameSetup = z.infer<typeof setupSchema>;

export const saveSetup = (setup: GameSetup) => {
  localStorage.setItem(KEY, JSON.stringify(setup));
};

export const loadSetup = (): GameSetup | null => {
  try {
    return setupSchema.parse(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return null;
  }
};
