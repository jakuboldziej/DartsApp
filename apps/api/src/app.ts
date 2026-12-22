import cookieParser from 'cookie-parser';
import express from 'express';
import type { AuthServices } from '@/auth/http';
import type { RoomPlayers } from '@/rooms/roomPlayers';
import type { RoomStore } from '@/rooms/roomStore';
import { createAccountRouter } from '@/routes/account';
import { createAuthRouter } from '@/routes/auth';
import { createGamesRouter } from '@/routes/games';
import { healthRouter } from '@/routes/health';
import { createRoomsRouter } from '@/routes/rooms';

export const createApp = (
  rooms: RoomStore,
  players: RoomPlayers,
  auth: AuthServices,
  trustedProxies: number,
) => {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', trustedProxies);
  app.use(express.json());
  app.use('/health', healthRouter);
  app.use('/api', cookieParser());
  app.use('/api/rooms', createRoomsRouter(rooms, players, auth));
  app.use('/api/games', createGamesRouter(auth));
  app.use('/api/auth', createAuthRouter(auth), createAccountRouter(auth));

  return app;
};
