import { fileURLToPath } from 'url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { 'ferrydock/core': fileURLToPath(new URL('./libs/core/src/index.ts', import.meta.url)) },
  },
  test: {
    include: ['libs/*/src/**/*.test.ts'],
    environment: 'node',
    // The preview tests encode a test clip with ffmpeg and extract twelve frames from it.
    testTimeout: 30_000,
  },
});
