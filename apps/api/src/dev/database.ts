import { mkdir } from 'node:fs/promises';
import { MongoMemoryServer } from 'mongodb-memory-server-core';

const PORT = 27017;
const dbPath = '.data/mongo';

if (process.env.MONGO_URL) {
  console.info('MONGO_URL is set, local MongoDB not started');
} else {
  await mkdir(dbPath, { recursive: true });
  await MongoMemoryServer.create({
    instance: { port: PORT, portGeneration: false, dbPath, storageEngine: 'wiredTiger' },
  });
  console.info(`MongoDB listening on port ${PORT}`);
}
