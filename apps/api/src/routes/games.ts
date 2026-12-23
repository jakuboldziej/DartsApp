import { Router } from 'express';
import { z } from 'zod';
import { createHttpSession, type AuthServices } from '@/auth/http';

const offsetSchema = z.coerce.number().int().min(0).catch(0);

export const createGamesRouter = (services: AuthServices) => {
  const { games } = services;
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

  router.get('/:id', async (req, res) => {
    const user = await session.requireUser(req, res);
    if (!user) return;

    const game = await games.get(user.id, req.params.id);
    if (game) res.json({ game });
    else res.status(404).json({ error: 'not-found' });
  });

  return router;
};
