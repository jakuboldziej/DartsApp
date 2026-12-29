import {
  changeEmailSchema,
  changeLocaleSchema,
  changePasswordSchema,
  deleteAccountSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '@dartsapp/shared';
import { Router } from 'express';
import { removeAccount } from '@/auth/removeAccount';
import {
  createHttpSession,
  fail,
  inBackground,
  localeOf,
  readBody,
  type AuthServices,
} from '@/auth/http';

export const createAccountRouter = (services: AuthServices) => {
  const { users, sessions, links, mails } = services;
  const session = createHttpSession(services);
  const router = Router();

  router.post('/verify-email', async (req, res) => {
    const input = readBody(verifyEmailSchema, req, res);
    if (!input || (await session.isLimited(res, 'ip', req.ip ?? ''))) return;

    const link = await links.take('email', input.token);
    const result = link
      ? await users.confirmEmail(link.userId, link.data.from, link.data.to)
      : 'invalid-token';
    if (result !== 'confirmed') {
      fail(res, result === 'email-taken' ? 409 : 400, result);
      return;
    }
    if (link) await links.revoke('password', link.userId);
    res.status(204).end();
  });

  router.post('/resend-verification', async (req, res) => {
    const user = await session.requireUser(req, res);
    if (!user || (await session.isLimited(res, 'mail', user.email))) return;

    const token = await links.create('email', user.id, { from: user.email, to: user.email });
    await mails.sendConfirmation(user.email, token, localeOf(req));
    res.status(204).end();
  });

  router.post('/forgot-password', async (req, res) => {
    const input = readBody(forgotPasswordSchema, req, res);
    if (!input || (await session.isLimited(res, 'ip', req.ip ?? ''))) return;
    if (await session.isLimited(res, 'mail', input.email)) return;

    const locale = localeOf(req);
    inBackground(req.log, async () => {
      const user = await users.findByEmail(input.email);
      if (!user) return;
      const token = await links.create('password', user.id, { email: user.email });
      await mails.sendReset(user.email, token, locale);
    });
    res.status(204).end();
  });

  router.post('/reset-password', async (req, res) => {
    const input = readBody(resetPasswordSchema, req, res);
    if (!input || (await session.isLimited(res, 'ip', req.ip ?? ''))) return;

    const link = await links.take('password', input.token);
    const { userId, data } = link ?? {};
    const isValid = async (id: string, email: string) =>
      data?.isHandedOver
        ? (await users.get(id))?.email === email
        : (await users.confirmEmail(id, email, email)) === 'confirmed';
    if (!userId || !data || !(await isValid(userId, data.email))) {
      fail(res, 400, 'invalid-token');
      return;
    }
    await users.setPassword(userId, input.password);
    await links.revoke('email', userId);
    await sessions.removeAll(userId);
    session.clearCookies(res);
    res.status(204).end();
  });

  router.post('/change-password', async (req, res) => {
    const input = readBody(changePasswordSchema, req, res);
    const user = input && (await session.requireUser(req, res));
    if (!user || !(await session.confirmPassword(res, user, input.currentPassword))) return;

    await users.setPassword(user.id, input.password);
    await Promise.all([links.revoke('email', user.id), links.revoke('password', user.id)]);
    await sessions.removeAll(user.id);
    await session.start(req, res, user);
    res.status(204).end();
  });

  router.post('/change-email', async (req, res) => {
    const input = readBody(changeEmailSchema, req, res);
    const user = input && (await session.requireUser(req, res));
    if (!user || !(await session.confirmPassword(res, user, input.currentPassword))) return;
    if (await users.findByEmail(input.email)) {
      fail(res, 409, 'email-taken');
      return;
    }
    if (await session.isLimited(res, 'mail', user.id)) return;

    const token = await links.create('email', user.id, { from: user.email, to: input.email });
    await mails.sendConfirmation(input.email, token, localeOf(req));
    await mails.sendChangeNotice(user.email, localeOf(req));
    res.status(204).end();
  });

  router.post('/change-locale', async (req, res) => {
    const input = readBody(changeLocaleSchema, req, res);
    const user = input && (await session.requireUser(req, res));
    if (!user) return;

    await users.setLocale(user.id, input.locale);
    res.status(204).end();
  });

  router.post('/delete-account', async (req, res) => {
    const input = readBody(deleteAccountSchema, req, res);
    const user = input && (await session.requireUser(req, res));
    if (!user || !(await session.confirmPassword(res, user, input.currentPassword))) return;

    await removeAccount(services, user.id);
    session.clearCookies(res);
    res.status(204).end();
  });

  return router;
};
