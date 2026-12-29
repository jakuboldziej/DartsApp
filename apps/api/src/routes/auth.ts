import { loginSchema, registerSchema } from '@dartsapp/shared';
import { Router } from 'express';
import {
  createHttpSession,
  fail,
  inBackground,
  localeOf,
  readBody,
  readRefresh,
  type AuthServices,
} from '@/auth/http';

export const createAuthRouter = (services: AuthServices) => {
  const { users, sessions, links, limits, mails } = services;
  const session = createHttpSession(services);
  const router = Router();

  router.post('/register', async (req, res) => {
    const input = readBody(registerSchema, req, res);
    if (!input || (await session.isLimited(res, 'register', req.ip ?? ''))) return;

    const locale = localeOf(req);
    const user = await users.register(input, locale);
    if (typeof user === 'string') {
      fail(res, 409, user);
      return;
    }
    inBackground(req.log, async () => {
      const data = { from: user.email, to: user.email };
      await mails.sendConfirmation(user.email, await links.create('email', user.id, data), locale);
    });
    await session.start(req, res, user);
    res.status(201).json({ user });
  });

  router.post('/login', async (req, res) => {
    const input = readBody(loginSchema, req, res);
    if (!input) return;
    const attempt = `${req.ip ?? ''} ${input.email}`;
    if (await session.isLimited(res, 'login', attempt)) return;
    if (await session.isLimited(res, 'ip', req.ip ?? '')) return;

    const user = await users.logIn(input);
    if (!user) {
      fail(res, 401, 'invalid-credentials');
      return;
    }
    if (user === 'account-blocked') {
      fail(res, 403, user);
      return;
    }
    await limits.reset('login', attempt);
    await session.start(req, res, user);
    res.json({ user });
  });

  router.post('/refresh', async (req, res) => {
    const token = readRefresh(req);
    const rotated = token && (await sessions.rotate(token));
    const user = rotated && (await users.getActive(rotated.userId));
    if (!user) {
      session.clearCookies(res);
      fail(res, 401, 'no-session');
      return;
    }
    if (rotated.newToken) session.setRefresh(res, rotated.newToken);
    await session.setAccess(res, user.id);
    res.json({ user });
  });

  router.post('/logout', async (req, res) => {
    const token = readRefresh(req);
    if (token) await sessions.remove(token);
    session.clearCookies(res);
    res.status(204).end();
  });

  router.get('/me', async (req, res) => {
    const user = await session.currentUser(req);
    if (!user && readRefresh(req)) {
      fail(res, 401, 'no-session');
      return;
    }
    res.json({ user });
  });

  return router;
};
