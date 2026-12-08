import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const api = process.env.API_URL ?? 'http://localhost:3000';

// In development (and tests) use the shared package's TypeScript source directly: no build step
// to forget, and edits to shared code hot-reload. Production builds use the compiled package.
const sharedSource = fileURLToPath(new URL('../../packages/shared/src/index.ts', import.meta.url));

export default defineConfig(({ command }) => ({
  plugins: [react()],
  resolve: command === 'serve' ? { alias: { '@chachas/shared': sharedSource } } : {},
  server: {
    port: 5173,
    // Same-origin in dev too, so cookies and relative URLs behave exactly like production.
    proxy: { '/api': api, '/media': api },
  },
  build: { sourcemap: true, chunkSizeWarningLimit: 600 },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
}));
