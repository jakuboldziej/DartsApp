import { startServer } from '@/startServer';

const port = Number(process.env.PORT ?? 3000);
const redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379/1';

await startServer({ port, redisUrl });
console.info(`API listening on port ${port}`);
