import { createMatch, createRoomSchema, type Room } from '@dartsapp/shared';
import { Router } from 'express';
import { createHttpSession, type AuthServices } from '@/auth/http';
import { claimRoom } from '@/rooms/claimRoom';
import type { RoomPlayers } from '@/rooms/roomPlayers';
import type { RoomStore } from '@/rooms/roomStore';

export const createRoomsRouter = (
  rooms: RoomStore,
  players: RoomPlayers,
  auth: AuthServices,
  announce: (room: Room) => void,
) => {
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

  router.get('/playing', async (req, res) => {
    const user = await session.requireUser(req, res);
    if (user) res.json({ code: await players.findPlaying(user.id) });
  });

  router.post('/:code/claim', async (req, res) => {
    const user = await session.requireUser(req, res);
    if (!user) return;

    const services = { rooms, players, games: auth.games };
    const claimed = await claimRoom(services, req.params.code, user.id, req.log);
    if (claimed === 'not-found') {
      res.status(404).json({ error: 'not-found' });
      return;
    }
    if ('busy' in claimed) {
      res.status(409).json({ error: 'player-busy', busy: claimed.busy });
      return;
    }
    announce(claimed.room);
    res.status(204).end();
  });

  return router;
};
