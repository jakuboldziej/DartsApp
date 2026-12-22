import { join } from 'node:path';
import cookieParser from 'cookie-parser';
import express from 'express';
import type { AuthServices } from '@/auth/http';
import { handleError, logRequests } from '@/requestLog';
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
  webDir?: string,
) => {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', trustedProxies);
  app.use('/health', healthRouter);
  app.use('/api', logRequests, express.json(), cookieParser());
  app.use('/api/rooms', createRoomsRouter(rooms, players, auth));
  app.use('/api/games', createGamesRouter(auth));
  app.use('/api/auth', createAuthRouter(auth), createAccountRouter(auth));

  if (webDir) {
    const assets = { immutable: true, maxAge: '1y', fallthrough: false };
    app.use('/assets', express.static(join(webDir, 'assets'), assets));
    app.use(express.static(webDir));
    app.get(/^\/(?!api\/)/, (_req, res) => {
      res.sendFile('index.html', { root: webDir });
    });
  }

  app.use(handleError);

  return app;
};
