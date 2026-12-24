import { randomUUID } from 'node:crypto';
import { guestLinkSchema, takeGuestGamesSchema } from '@dartsapp/shared';
import { Router } from 'express';
import { z } from 'zod';
import { createHttpSession, fail, readBody, type AuthServices } from '@/auth/http';

const offsetSchema = z.coerce.number().int().min(0).catch(0);

export const createGamesRouter = (services: AuthServices) => {
  const { games, links } = services;
  const session = createHttpSession(services);
  const router = Router();

  router.get('/', async (req, res) => {
    const user = await session.requireUser(req, res);
    if (user) res.json({ games: await games.list(user.id, offsetSchema.parse(req.query.offset)) });
  });

  router.get('/stats', async (req, res) => {
    const user = await session.requireUser(req, res);
    if (user) res.json({ stats: await games.stats(user.id) });
  });

  router.post('/guest-link', async (req, res) => {
    const input = readBody(guestLinkSchema, req, res);
    const user = input && (await session.requireUser(req, res));
    if (!user || (await session.isLimited(res, 'players', user.id))) return;

    const data = { fromUserId: user.id, name: input.name };
    res.status(201).json({ token: await links.create('guest', randomUUID(), data) });
  });

  router.post('/take-guest-games', async (req, res) => {
    const input = readBody(takeGuestGamesSchema, req, res);
    const user = input && (await session.requireUser(req, res));
    if (!user || (await session.isLimited(res, 'ip', req.ip ?? ''))) return;

    const link = await links.take('guest', input.token);
    if (!link) {
      fail(res, 400, 'invalid-token');
      return;
    }
    const { fromUserId, name } = link.data;
    res.json({ added: await games.linkGuest(fromUserId, name, user) });
  });

  router.get('/shared/:token', async (req, res) => {
    const game = await games.getShared(req.params.token);
    if (game) res.json({ game });
    else res.status(404).json({ error: 'not-found' });
  });

  router.post('/:id/share', async (req, res) => {
    const user = await session.requireUser(req, res);
    if (!user) return;

    const token = await games.share(user.id, req.params.id);
    if (token) res.json({ token });
    else res.status(404).json({ error: 'not-found' });
  });

  router.get('/:id', async (req, res) => {
    const user = await session.requireUser(req, res);
    if (!user) return;

    const game = await games.get(user.id, req.params.id);
    if (game) res.json({ game });
    else res.status(404).json({ error: 'not-found' });
  });

  return router;
};
