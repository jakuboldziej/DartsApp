import { createRoomSchema } from '@dartsapp/shared';
import { Router } from 'express';
import type { RoomStore } from '@/rooms/roomStore';

export const createRoomsRouter = (rooms: RoomStore) => {
  const router = Router();

  router.post('/', async (req, res) => {
    const input = createRoomSchema.safeParse(req.body);
    if (!input.success) {
      res.status(400).json({ error: 'invalid-room' });
      return;
    }
    const { code } = await rooms.create(input.data);
    res.status(201).json({ code });
  });

  return router;
};
