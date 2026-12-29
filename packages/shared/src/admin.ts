import { z } from 'zod';
import { changeEmailSchema, userSchema } from './auth';
import { gameSchema } from './games';
import { x01SettingsSchema } from './match';
import { roomCodeSchema } from './room';

export const MAX_REPORT_LENGTH = 1000;

const countSchema = z.int().min(0);

export const adminUserSchema = userSchema.extend({
  createdAt: z.iso.datetime(),
  isBlocked: z.boolean(),
});

export const liveGameSchema = z.object({
  code: roomCodeSchema,
  createdAt: z.int(),
  names: z.array(z.string()),
  settings: x01SettingsSchema,
});

export const reportSchema = z.object({
  id: z.string(),
  text: z.string(),
  createdAt: z.iso.datetime(),
  isResolved: z.boolean(),
  nick: z.string(),
  email: z.string(),
});

export const adminUsersSchema = z.object({ items: z.array(adminUserSchema), total: countSchema });
export const adminGamesSchema = z.object({ items: z.array(gameSchema), total: countSchema });
export const reportsSchema = z.object({ items: z.array(reportSchema), total: countSchema });

export const recalculationSchema = z.object({
  checked: countSchema,
  corrected: countSchema,
  withoutThrows: countSchema,
  failed: countSchema,
});

export const sendReportSchema = z.object({
  text: z.string().trim().min(1).max(MAX_REPORT_LENGTH),
});
export const setEmailSchema = changeEmailSchema.pick({ email: true });
export const blockUserSchema = z.object({ isBlocked: z.boolean() });
export const resolveReportSchema = z.object({ isResolved: z.boolean() });

export type AdminUser = z.infer<typeof adminUserSchema>;
export type LiveGame = z.infer<typeof liveGameSchema>;
export type Report = z.infer<typeof reportSchema>;
export type Recalculation = z.infer<typeof recalculationSchema>;
export type Page<T> = { items: T[]; total: number };
