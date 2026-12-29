import { join } from 'node:path';
import type { Room } from '@dartsapp/shared';
import cookieParser from 'cookie-parser';
import express from 'express';
import type { AuthServices } from '@/auth/http';
import { handleError, logRequests } from '@/requestLog';
import type { AccessStore } from '@/rooms/accessStore';
import type { RoomPlayers } from '@/rooms/roomPlayers';
import type { RoomStore } from '@/rooms/roomStore';
import type { TvStore } from '@/rooms/tvStore';
import { createAccountRouter } from '@/routes/account';
import { createAdminRouter } from '@/routes/admin';
import { createAuthRouter } from '@/routes/auth';
import { createGamesRouter } from '@/routes/games';
import { healthRouter } from '@/routes/health';
import { createPlayersRouter } from '@/routes/players';
import { createReportsRouter } from '@/routes/reports';
import { createRoomsRouter } from '@/routes/rooms';
import { createTvRouter } from '@/routes/tv';

type AppOptions = {
  rooms: RoomStore;
  players: RoomPlayers;
  tvs: TvStore;
  access: AccessStore;
  auth: AuthServices;
  announce: (room: Room) => void;
  openOnTv: (token: string, code: string) => void;
  trustedProxies: number;
  webDir?: string | undefined;
};

export const createApp = ({
  rooms,
  players,
  tvs,
  access,
  auth,
  announce,
  openOnTv,
  trustedProxies,
  webDir,
}: AppOptions) => {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', trustedProxies);
  app.use('/health', healthRouter);
  app.use('/api', logRequests, express.json(), cookieParser());
  app.use('/api/rooms', createRoomsRouter({ rooms, players, access, auth, announce }));
  app.use('/api/players', createPlayersRouter(players, auth));
  app.use('/api/tv', createTvRouter(rooms, tvs, openOnTv));
  app.use('/api/games', createGamesRouter(auth));
  app.use('/api/reports', createReportsRouter(auth));
  app.use('/api/admin', createAdminRouter(rooms, auth));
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
