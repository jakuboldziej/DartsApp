import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { environment: 'node', globalSetup: './src/dev/testDatabase.ts' },
});
