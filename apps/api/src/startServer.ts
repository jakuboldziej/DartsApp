import { createServer } from 'node:http';
import { createAdapter } from '@socket.io/redis-adapter';
import { MongoClient } from 'mongodb';
import { createClient } from 'redis';
import { Server } from 'socket.io';
import { createApp } from '@/app';
import { createAccessTokens } from '@/auth/accessToken';
import { createAccountMails } from '@/auth/accountMails';
import { createLinkStore } from '@/auth/linkStore';
import type { SendMail } from '@/auth/mailer';
import { createRateLimits } from '@/auth/rateLimits';
import { createSessionStore } from '@/auth/sessionStore';
import { createUserStore } from '@/auth/userStore';
import { createGameStore } from '@/games/gameStore';
import { logger } from '@/logger';
import { createReportStore } from '@/reportStore';
import { createAccessStore } from '@/rooms/accessStore';
import { handleRooms, type RoomServer } from '@/rooms/roomSocket';
import { createRoomPlayers } from '@/rooms/roomPlayers';
import { createRoomStore } from '@/rooms/roomStore';
import { createTvStore, tvChannel } from '@/rooms/tvStore';

const HEARTBEAT_MS = 10_000;

type ServerOptions = {
  port: number;
  redisUrl: string;
  mongoUrl: string;
  jwtSecret: string;
  appUrl: string;
  sendMail: SendMail;
  trustedProxies?: number;
  webDir?: string | undefined;
};

const MAX_MESSAGE_BYTES = 10_000;

export const startServer = async ({
  port,
  redisUrl,
  mongoUrl,
  jwtSecret,
  appUrl,
  sendMail,
  trustedProxies = 0,
  webDir,
}: ServerOptions) => {
  const redis = createClient({ url: redisUrl, disableOfflineQueue: true });
  const subscriber = redis.duplicate({ disableOfflineQueue: false });
  for (const client of [redis, subscriber]) {
    client.on('error', (err: Error) => {
      logger.error({ err }, 'Redis error');
    });
  }
  const mongo = new MongoClient(mongoUrl);
  await Promise.all([redis.connect(), subscriber.connect(), mongo.connect()]);

  const rooms = createRoomStore(redis);
  const tvs = createTvStore(redis);
  const access = createAccessStore(redis);
  const users = await createUserStore(mongo.db());
  const players = createRoomPlayers(redis, rooms, users);
  const games = await createGameStore(mongo.db(), users);
  const httpServer = createServer(
    createApp({
      rooms,
      players,
      tvs,
      access,
      auth: {
        users,
        games,
        reports: await createReportStore(mongo.db(), users),
        sessions: createSessionStore(redis),
        tokens: createAccessTokens(jwtSecret),
        links: createLinkStore(redis),
        limits: createRateLimits(redis),
        mails: createAccountMails(sendMail, appUrl),
      },
      announce: (room) => {
        io.to(room.code).emit('room:state', room);
      },
      openOnTv: (token, code) => {
        io.to(tvChannel(token)).emit('tv:open', code);
      },
      trustedProxies,
      webDir,
    }),
  );
  const io: RoomServer = new Server(httpServer, {
    adapter: createAdapter(redis, subscriber, { key: 'dartsapp' }),
    transports: ['websocket'],
    serveClient: false,
    pingInterval: HEARTBEAT_MS,
    pingTimeout: HEARTBEAT_MS,
    maxHttpBufferSize: MAX_MESSAGE_BYTES,
  });
  handleRooms(io, { rooms, players, games, tvs, access });

  await new Promise<void>((resolve) => httpServer.listen(port, resolve));

  return {
    httpServer,
    close: async () => {
      await io.close();
      await Promise.all([redis.close(), subscriber.close(), mongo.close()]);
    },
  };
};
