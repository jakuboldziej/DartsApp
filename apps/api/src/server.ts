import { randomBytes } from 'node:crypto';
import { startServer } from '@/startServer';

const { PORT, REDIS_URL, MONGO_URL, JWT_SECRET, NODE_ENV } = process.env;

if (!JWT_SECRET && NODE_ENV === 'production') throw new Error('JWT_SECRET is required');

const port = Number(PORT ?? 3000);

await startServer({
  port,
  redisUrl: REDIS_URL ?? 'redis://localhost:6379/1',
  mongoUrl: MONGO_URL ?? 'mongodb://127.0.0.1:27017/dartsapp',
  jwtSecret: JWT_SECRET ?? randomBytes(32).toString('hex'),
});
console.info(`API listening on port ${port}`);
