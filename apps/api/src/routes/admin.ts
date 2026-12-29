import {
  blockUserSchema,
  isRoomPlaying,
  playerNames,
  resolveReportSchema,
  setEmailSchema,
  type LiveGame,
} from '@dartsapp/shared';
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { createHttpSession, fail, offsetSchema, readBody, type AuthServices } from '@/auth/http';
import { removeAccount } from '@/auth/removeAccount';
import type { RoomStore } from '@/rooms/roomStore';

const HANDED_LINK_SECONDS = 24 * 60 * 60;
const searchSchema = z.string().trim().max(254).catch('');

const notFound = (res: Response) => {
  res.status(404).json({ error: 'not-found' });
};

export const createAdminRouter = (rooms: RoomStore, services: AuthServices) => {
  const { users, games, reports, sessions, links, mails } = services;
  const session = createHttpSession(services);
  const router = Router();

  router.use(async (req, res, next) => {
    const user = await session.requireUser(req, res);
    if (!user) return;
    if (user.role !== 'admin') {
      fail(res, 403, 'forbidden');
      return;
    }
    if (req.method !== 'GET') req.log.info({ adminId: user.id }, 'Admin action');
    next();
  });

  const findTarget = async (req: Request<{ id: string }>, res: Response) => {
    const user = await users.find(req.params.id);
    if (!user) {
      notFound(res);
      return null;
    }
    if (user.role === 'admin') {
      fail(res, 403, 'forbidden');
      return null;
    }
    return user;
  };

  router.get('/users', async (req, res) => {
    const { search, offset } = req.query;
    res.json(await users.list(searchSchema.parse(search), offsetSchema.parse(offset)));
  });

  router.post('/users/:id/email', async (req, res) => {
    const input = readBody(setEmailSchema, req, res);
    const user = input && (await findTarget(req, res));
    if (!user) return;

    if ((await users.setEmail(user.id, input.email)) === 'email-taken') {
      fail(res, 409, 'email-taken');
      return;
    }
    await Promise.all([links.revoke('email', user.id), links.revoke('password', user.id)]);
    res.status(204).end();
  });

  router.post('/users/:id/block', async (req, res) => {
    const input = readBody(blockUserSchema, req, res);
    const user = input && (await findTarget(req, res));
    if (!user) return;

    await users.setBlocked(user.id, input.isBlocked);
    if (input.isBlocked) await sessions.removeAll(user.id);
    res.status(204).end();
  });

  router.post('/users/:id/password-link', async (req, res) => {
    const user = await findTarget(req, res);
    if (!user) return;

    const data = { email: user.email, isHandedOver: true };
    const token = await links.create('password', user.id, data, HANDED_LINK_SECONDS);
    res.status(201).json({ link: mails.resetLink(token) });
  });

  router.delete('/users/:id', async (req, res) => {
    const user = await findTarget(req, res);
    if (!user) return;

    await removeAccount(services, user.id);
    res.status(204).end();
  });

  router.get('/games', async (req, res) => {
    res.json(await games.listAll(offsetSchema.parse(req.query.offset)));
  });

  router.post('/games/recalculate', async (req, res) => {
    res.json(await games.recalculate(req.log));
  });

  router.get('/games/live', async (_req, res) => {
    const live = (await rooms.list())
      .filter(isRoomPlaying)
      .toSorted((a, b) => b.createdAt - a.createdAt)
      .map(({ code, createdAt, match }): LiveGame => {
        return { code, createdAt, names: playerNames(match), settings: match.settings };
      });
    res.json({ games: live });
  });

  router.get('/games/:id', async (req, res) => {
    const game = await games.getAny(req.params.id);
    if (game) res.json({ game });
    else notFound(res);
  });

  router.get('/reports', async (req, res) => {
    res.json(await reports.list(offsetSchema.parse(req.query.offset)));
  });

  router.post('/reports/:id/resolve', async (req, res) => {
    const input = readBody(resolveReportSchema, req, res);
    if (!input) return;
    if (await reports.setResolved(req.params.id, input.isResolved)) res.status(204).end();
    else notFound(res);
  });

  return router;
};
