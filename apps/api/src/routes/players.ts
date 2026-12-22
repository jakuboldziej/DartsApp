import { createRoomSchema, type PlayerStatus } from '@dartsapp/shared';
import { Router } from 'express';
import { z } from 'zod';
import { createHttpSession, fail, readBody, type AuthServices } from '@/auth/http';
import type { RoomPlayers } from '@/rooms/roomPlayers';

const searchSchema = z.string().trim().min(2).max(30);
const namesSchema = createRoomSchema.pick({ names: true });

export const createPlayersRouter = (players: RoomPlayers, services: AuthServices) => {
  const session = createHttpSession(services);
  const router = Router();

  router.get('/', async (req, res) => {
    const user = await session.requireUser(req, res);
    if (!user || (await session.isLimited(res, 'players', user.id))) return;

    const search = searchSchema.safeParse(req.query.search);
    if (!search.success) {
      fail(res, 400, 'invalid-input');
      return;
    }
    res.json({ nicks: await services.users.searchNicks(search.data) });
  });

  router.post('/statuses', async (req, res) => {
    const user = await session.requireUser(req, res);
    if (!user || (await session.isLimited(res, 'players', user.id))) return;

    const input = readBody(namesSchema, req, res);
    if (!input) return;
    const accounts = await players.findAccounts(input.names);
    const statuses = await Promise.all(
      accounts.map(async (account): Promise<PlayerStatus> => {
        if (!account) return 'guest';
        return (await players.findPlaying(account.id)) ? 'playing' : 'account';
      }),
    );
    res.json({ statuses });
  });

  return router;
};
