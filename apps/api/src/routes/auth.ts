import { loginSchema, registerSchema, type AuthError, type User } from '@dartsapp/shared';
import cookieParser from 'cookie-parser';
import { Router, type CookieOptions, type Request, type Response } from 'express';
import { ACCESS_TTL_SECONDS, type AccessTokens } from '@/auth/accessToken';
import { REFRESH_TTL_SECONDS, type SessionStore } from '@/auth/sessionStore';
import type { UserStore } from '@/auth/userStore';

export type AuthServices = { users: UserStore; sessions: SessionStore; tokens: AccessTokens };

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

const fail = (res: Response, status: number, error: AuthError) => {
  res.status(status).json({ error });
};

const clearCookies = (res: Response) => {
  res.clearCookie(ACCESS_COOKIE, accessCookie);
  res.clearCookie(REFRESH_COOKIE, refreshCookie);
};

export const createAuthRouter = ({ users, sessions, tokens }: AuthServices) => {
  const router = Router();
  router.use(cookieParser());

  const setAccess = async (res: Response, userId: string) => {
    res.cookie(ACCESS_COOKIE, await tokens.sign(userId), {
      ...accessCookie,
      maxAge: ACCESS_TTL_SECONDS * 1000,
    });
  };

  const setRefresh = (res: Response, token: string) => {
    res.cookie(REFRESH_COOKIE, token, { ...refreshCookie, maxAge: REFRESH_TTL_SECONDS * 1000 });
  };

  const startSession = async (req: Request, res: Response, user: User) => {
    const previous = readCookie(req, REFRESH_COOKIE);
    if (previous) await sessions.remove(previous);
    setRefresh(res, await sessions.create(user.id));
    await setAccess(res, user.id);
  };

  router.post('/register', async (req, res) => {
    const input = registerSchema.safeParse(req.body);
    if (!input.success) {
      fail(res, 400, 'invalid-input');
      return;
    }
    const user = await users.register(input.data);
    if (typeof user === 'string') {
      fail(res, 409, user);
      return;
    }
    await startSession(req, res, user);
    res.status(201).json({ user });
  });

  router.post('/login', async (req, res) => {
    const input = loginSchema.safeParse(req.body);
    if (!input.success) {
      fail(res, 400, 'invalid-input');
      return;
    }
    const user = await users.logIn(input.data);
    if (!user) {
      fail(res, 401, 'invalid-credentials');
      return;
    }
    await startSession(req, res, user);
    res.json({ user });
  });

  router.post('/refresh', async (req, res) => {
    const token = readCookie(req, REFRESH_COOKIE);
    const session = token && (await sessions.rotate(token));
    const user = session && (await users.get(session.userId));
    if (!user) {
      clearCookies(res);
      fail(res, 401, 'no-session');
      return;
    }
    if (session.newToken) setRefresh(res, session.newToken);
    await setAccess(res, user.id);
    res.json({ user });
  });

  router.post('/logout', async (req, res) => {
    const token = readCookie(req, REFRESH_COOKIE);
    if (token) await sessions.remove(token);
    clearCookies(res);
    res.status(204).end();
  });

  router.get('/me', async (req, res) => {
    const token = readCookie(req, ACCESS_COOKIE);
    const userId = token && (await tokens.verify(token));
    const user = userId ? await users.get(userId) : null;
    if (!user && readCookie(req, REFRESH_COOKIE)) {
      fail(res, 401, 'no-session');
      return;
    }
    res.json({ user });
  });

  return router;
};
