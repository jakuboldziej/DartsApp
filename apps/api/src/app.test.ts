import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { expect, test } from 'vitest';
import { createApp } from '@/app';

test('GET /health reports status and locales', async () => {
  const server = createApp().listen(0);
  try {
    await once(server, 'listening');
    const { port } = server.address() as AddressInfo;
    const res = await fetch(`http://localhost:${port}/health`);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok', locales: ['pl', 'en'] });
  } finally {
    server.close();
  }
});
