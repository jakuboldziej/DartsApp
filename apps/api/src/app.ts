import express from 'express';
import type { RoomStore } from '@/rooms/roomStore';
import { createAuthRouter, type AuthServices } from '@/routes/auth';
import { healthRouter } from '@/routes/health';
import { createRoomsRouter } from '@/routes/rooms';

export const createApp = (rooms: RoomStore, auth: AuthServices) => {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json());
  app.use('/health', healthRouter);
  app.use('/api/rooms', createRoomsRouter(rooms));
  app.use('/api/auth', createAuthRouter(auth));

  return app;
};
