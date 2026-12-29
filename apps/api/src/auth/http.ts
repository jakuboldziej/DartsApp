import {
  DEFAULT_LOCALE,
  isLocale,
  SUPPORTED_LOCALES,
  type AuthError,
  type Locale,
  type User,
} from '@dartsapp/shared';
import type { CookieOptions, Request, Response } from 'express';
import type { Logger } from 'pino';
import { z, type ZodType } from 'zod';
import { ACCESS_TTL_SECONDS, type AccessTokens } from '@/auth/accessToken';
import type { AccountMails } from '@/auth/accountMails';
import type { LinkStore } from '@/auth/linkStore';
import type { LimitName, RateLimits } from '@/auth/rateLimits';
import { REFRESH_TTL_SECONDS, type SessionStore } from '@/auth/sessionStore';
import type { UserStore } from '@/auth/userStore';
import type { GameStore } from '@/games/gameStore';
import type { ReportStore } from '@/reportStore';

export type AuthServices = {
  users: UserStore;
  sessions: SessionStore;
  tokens: AccessTokens;
  links: LinkStore;
  limits: RateLimits;
  mails: AccountMails;
  games: GameStore;
  reports: ReportStore;
};

const ACCESS_COOKIE = 'access';
const REFRESH_COOKIE = 'refresh';

const baseCookie: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
};
const accessCookie: CookieOptions = { ...baseCookie, path: '/' };
const refreshCookie: CookieOptions = { ...baseCookie, path: '/api/auth' };

const readCookie = (req: Request, name: string) => {
  const value = (req.cookies as Record<string, unknown>)[name];
  return typeof value === 'string' ? value : null;
};

export const offsetSchema = z.coerce.number().int().min(0).catch(0);

export const readRefresh = (req: Request) => readCookie(req, REFRESH_COOKIE);

export const fail = (res: Response, status: number, error: AuthError) => {
  res.status(status).json({ error });
};

export const readBody = <T>(schema: ZodType<T>, req: Request, res: Response): T | null => {
  const input = schema.safeParse(req.body);
  if (input.success) return input.data;
  fail(res, 400, 'invalid-input');
  return null;
};

export const localeOf = (req: Request): Locale => {
  const locale = req.acceptsLanguages(...SUPPORTED_LOCALES);
  return locale && isLocale(locale) ? locale : DEFAULT_LOCALE;
};

export const inBackground = (log: Logger, work: () => Promise<void>) => {
  work().catch((err: unknown) => {
    log.error({ err }, 'Sending mail failed');
  });
};

export const createHttpSession = ({ users, sessions, tokens, limits }: AuthServices) => {
  const setAccess = async (res: Response, userId: string) => {
    res.cookie(ACCESS_COOKIE, await tokens.sign(userId), {
      ...accessCookie,
      maxAge: ACCESS_TTL_SECONDS * 1000,
    });
  };

  const setRefresh = (res: Response, token: string) => {
    res.cookie(REFRESH_COOKIE, token, { ...refreshCookie, maxAge: REFRESH_TTL_SECONDS * 1000 });
  };

  const currentUser = async (req: Request): Promise<User | null> => {
    const token = readCookie(req, ACCESS_COOKIE);
    const userId = token && (await tokens.verify(token));
    return userId ? users.getActive(userId) : null;
  };

  const isLimited = async (res: Response, name: LimitName, subject: string) => {
    const secondsLeft = await limits.hit(name, subject);
    if (secondsLeft === 0) return false;
    res.set('Retry-After', String(secondsLeft));
    fail(res, 429, 'too-many-attempts');
    return true;
  };

  return {
    setAccess,
    setRefresh,
    currentUser,
    isLimited,

    clearCookies: (res: Response) => {
      res.clearCookie(ACCESS_COOKIE, accessCookie);
      res.clearCookie(REFRESH_COOKIE, refreshCookie);
    },

    start: async (req: Request, res: Response, user: User) => {
      const previous = readRefresh(req);
      if (previous) await sessions.remove(previous);
      setRefresh(res, await sessions.create(user.id));
      await setAccess(res, user.id);
    },

    requireUser: async (req: Request, res: Response): Promise<User | null> => {
      const user = await currentUser(req);
      if (!user) fail(res, 401, 'no-session');
      return user;
    },

    confirmPassword: async (res: Response, user: User, password: string): Promise<boolean> => {
      if (await isLimited(res, 'password', user.id)) return false;
      if (!(await users.hasPassword(user.id, password))) {
        fail(res, 403, 'invalid-credentials');
        return false;
      }
      await limits.reset('password', user.id);
      return true;
    },
  };
};
