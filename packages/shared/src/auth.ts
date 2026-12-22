import { z } from 'zod';
import { playerSchema } from './match';

export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_LENGTH = 128;

const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const registerSchema = z.object({
  email: emailSchema,
  nick: playerSchema.shape.name,
  password: z.string().min(MIN_PASSWORD_LENGTH).max(MAX_PASSWORD_LENGTH),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(MAX_PASSWORD_LENGTH),
});

export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  nick: z.string(),
});

export const authErrorSchema = z.enum([
  'invalid-input',
  'email-taken',
  'nick-taken',
  'invalid-credentials',
  'no-session',
]);

export type Registration = z.infer<typeof registerSchema>;
export type Credentials = z.infer<typeof loginSchema>;
export type User = z.infer<typeof userSchema>;
export type AuthError = z.infer<typeof authErrorSchema>;
