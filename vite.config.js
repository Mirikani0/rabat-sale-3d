import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // three.js ships as one ~580 kB chunk; raise the notice limit so the
    // production build stays warning-free.
    chunkSizeWarningLimit: 1500,
  },
});
