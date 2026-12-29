import { z } from 'zod';
import { SUPPORTED_LOCALES } from './i18n';
import { playerSchema } from './match';

export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_LENGTH = 128;

const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));

const newPasswordSchema = z.string().min(MIN_PASSWORD_LENGTH).max(MAX_PASSWORD_LENGTH);
const currentPasswordSchema = z.string().min(1).max(MAX_PASSWORD_LENGTH);
const localeSchema = z.enum(SUPPORTED_LOCALES);
const tokenSchema = z.string().min(1).max(200);

export const registerSchema = z.object({
  email: emailSchema,
  nick: playerSchema.shape.name,
  password: newPasswordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: currentPasswordSchema,
});

export const verifyEmailSchema = z.object({ token: tokenSchema });
export const takeGuestGamesSchema = z.object({ token: tokenSchema });
export const forgotPasswordSchema = z.object({ email: emailSchema });
export const resetPasswordSchema = z.object({ token: tokenSchema, password: newPasswordSchema });
export const changePasswordSchema = z.object({
  currentPassword: currentPasswordSchema,
  password: newPasswordSchema,
});
export const changeEmailSchema = z.object({
  email: emailSchema,
  currentPassword: currentPasswordSchema,
});
export const deleteAccountSchema = z.object({ currentPassword: currentPasswordSchema });
export const changeLocaleSchema = z.object({ locale: localeSchema });

export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  nick: z.string(),
  isEmailVerified: z.boolean(),
  locale: localeSchema.optional(),
  role: z.literal('admin').optional(),
});

export const authErrorSchema = z.enum([
  'invalid-input',
  'email-taken',
  'nick-taken',
  'invalid-credentials',
  'no-session',
  'invalid-token',
  'too-many-attempts',
  'account-blocked',
  'forbidden',
]);

export type Registration = z.infer<typeof registerSchema>;
export type Credentials = z.infer<typeof loginSchema>;
export type User = z.infer<typeof userSchema>;
export type AuthError = z.infer<typeof authErrorSchema>;
