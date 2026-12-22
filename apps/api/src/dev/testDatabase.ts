import { MongoMemoryServer } from 'mongodb-memory-server-core';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    mongoUrl: string;
  }
}

export default async ({ provide }: TestProject) => {
  const mongo = await MongoMemoryServer.create();
  provide('mongoUrl', mongo.getUri('dartsapp-test'));
  return async () => {
    await mongo.stop();
  };
};
