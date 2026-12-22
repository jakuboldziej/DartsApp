import { createMatch, createRoomSchema } from '@dartsapp/shared';
import { Router } from 'express';
import { createHttpSession, type AuthServices } from '@/auth/http';
import type { RoomPlayers } from '@/rooms/roomPlayers';
import type { RoomStore } from '@/rooms/roomStore';

export const createRoomsRouter = (rooms: RoomStore, players: RoomPlayers, auth: AuthServices) => {
  const session = createHttpSession(auth);
  const router = Router();

  router.post('/', async (req, res) => {
    const input = createRoomSchema.safeParse(req.body);
    if (!input.success) {
      res.status(400).json({ error: 'invalid-room' });
      return;
    }
    const owner = await session.currentUser(req);
    const newMatch = createMatch(input.data.settings, input.data.names);
    const match = owner ? await players.linkAccounts(newMatch) : newMatch;
    const busy = await players.findBusy(match);
    if (busy) {
      res.status(409).json({ error: 'player-busy', busy });
      return;
    }
    const { code } = await rooms.create(match, owner?.id);
    res.status(201).json({ code });
  });

  return router;
};
