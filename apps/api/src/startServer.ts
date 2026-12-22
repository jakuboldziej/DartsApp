import { createServer } from 'node:http';
import { createAdapter } from '@socket.io/redis-adapter';
import { MongoClient } from 'mongodb';
import { createClient } from 'redis';
import { Server } from 'socket.io';
import { createApp } from '@/app';
import { createAccessTokens } from '@/auth/accessToken';
import { createSessionStore } from '@/auth/sessionStore';
import { createUserStore } from '@/auth/userStore';
import { handleRooms, type RoomServer } from '@/rooms/roomSocket';
import { createRoomStore } from '@/rooms/roomStore';

type ServerOptions = { port: number; redisUrl: string; mongoUrl: string; jwtSecret: string };

const MAX_MESSAGE_BYTES = 10_000;

export const startServer = async ({ port, redisUrl, mongoUrl, jwtSecret }: ServerOptions) => {
  const redis = createClient({ url: redisUrl, disableOfflineQueue: true });
  const subscriber = redis.duplicate({ disableOfflineQueue: false });
  for (const client of [redis, subscriber]) {
    client.on('error', (error: Error) => {
      console.error('Redis error', error.message);
    });
  }
  const mongo = new MongoClient(mongoUrl);
  await Promise.all([redis.connect(), subscriber.connect(), mongo.connect()]);

  const rooms = createRoomStore(redis);
  const httpServer = createServer(
    createApp(rooms, {
      users: await createUserStore(mongo.db()),
      sessions: createSessionStore(redis),
      tokens: createAccessTokens(jwtSecret),
    }),
  );
  const io: RoomServer = new Server(httpServer, {
    adapter: createAdapter(redis, subscriber, { key: 'dartsapp' }),
    transports: ['websocket'],
    serveClient: false,
    maxHttpBufferSize: MAX_MESSAGE_BYTES,
  });
  handleRooms(io, rooms);

  await new Promise<void>((resolve) => httpServer.listen(port, resolve));

  return {
    httpServer,
    close: async () => {
      await io.close();
      await Promise.all([redis.close(), subscriber.close(), mongo.close()]);
    },
  };
};
