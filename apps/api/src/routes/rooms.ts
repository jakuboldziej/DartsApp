import { applyRoomAction, createMatch, createRoomSchema, type Room } from '@dartsapp/shared';
import { Router } from 'express';
import { createHttpSession, type AuthServices } from '@/auth/http';
import { deviceIdOf, type AccessStore } from '@/rooms/accessStore';
import { claimRoom } from '@/rooms/claimRoom';
import type { RoomPlayers } from '@/rooms/roomPlayers';
import type { RoomStore } from '@/rooms/roomStore';

type RoomsRouterOptions = {
  rooms: RoomStore;
  players: RoomPlayers;
  access: AccessStore;
  auth: AuthServices;
  announce: (room: Room) => void;
};

export const createRoomsRouter = ({
  rooms,
  players,
  access,
  auth,
  announce,
}: RoomsRouterOptions) => {
  const session = createHttpSession(auth);
  const router = Router();

  router.post('/', async (req, res) => {
    const input = createRoomSchema.safeParse(req.body);
    const device = deviceIdOf(req.get('X-Device'));
    if (!input.success || !device) {
      res.status(400).json({ error: 'invalid-room' });
      return;
    }
    const owner = await session.currentUser(req);
    const { settings, names, isRandomOrder } = input.data;
    const newMatch = createMatch(settings, names, isRandomOrder);
    const match = owner ? await players.linkAccounts(newMatch) : newMatch;
    const busy = await players.findBusy(match);
    if (busy) {
      res.status(409).json({ error: 'player-busy', busy });
      return;
    }
    const room = await rooms.create(match, owner?.id);
    const { code } = room;
    if (input.data.isTraining && match.sides.length === 1) {
      await players.markPlaying(match, code);
      await rooms.save(applyRoomAction(room, { type: 'start' }), room.version);
    }
    await access.addPlayer(code, device);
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
    const { code } = req.params;
    const device = deviceIdOf(req.get('X-Device'));
    const isPlayer = device && (await access.get(code, device)).role === 'player';
    const claimed = isPlayer ? await claimRoom(services, code, user.id, req.log) : 'not-found';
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

  router.post('/:code/access', async (req, res) => {
    const user = await session.requireUser(req, res);
    if (!user) return;

    const { code } = req.params;
    const device = deviceIdOf(req.get('X-Device'));
    const room = await rooms.get(code);
    const ownPlayer = room?.match.sides
      .flatMap((side) => side.players)
      .find(({ userId }) => userId === user.id);
    if (!device || !room || (!ownPlayer && room.ownerId !== user.id)) {
      res.status(403).json({ error: 'not-in-room' });
      return;
    }
    await access.addPlayer(code, device, ownPlayer?.id);
    res.status(204).end();
  });

  return router;
};
