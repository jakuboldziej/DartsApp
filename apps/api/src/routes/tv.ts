import { roomCodeSchema } from '@dartsapp/shared';
import { Router } from 'express';
import { z } from 'zod';
import type { RoomStore } from '@/rooms/roomStore';
import type { TvStore } from '@/rooms/tvStore';

const connectSchema = z.object({ code: roomCodeSchema });

export const createTvRouter = (
  rooms: RoomStore,
  tvs: TvStore,
  openOnTv: (token: string, code: string) => void,
) => {
  const router = Router();

  router.post('/:token', async (req, res) => {
    const input = connectSchema.safeParse(req.body);
    if (!input.success || !(await rooms.get(input.data.code))) {
      res.status(404).json({ error: 'no-room' });
      return;
    }
    if (!(await tvs.take(req.params.token))) {
      res.status(410).json({ error: 'expired' });
      return;
    }
    openOnTv(req.params.token, input.data.code);
    res.status(204).end();
  });

  return router;
};
