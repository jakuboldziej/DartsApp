import { createRoomSchema } from '@dartsapp/shared';
import { Router } from 'express';
import { createHttpSession, type AuthServices } from '@/auth/http';
import type { RoomStore } from '@/rooms/roomStore';

export const createRoomsRouter = (rooms: RoomStore, auth: AuthServices) => {
  const session = createHttpSession(auth);
  const router = Router();

  router.post('/', async (req, res) => {
    const input = createRoomSchema.safeParse(req.body);
    if (!input.success) {
      res.status(400).json({ error: 'invalid-room' });
      return;
    }
    const owner = await session.currentUser(req);
    const { code } = await rooms.create(input.data, owner?.id);
    res.status(201).json({ code });
  });

  return router;
};
