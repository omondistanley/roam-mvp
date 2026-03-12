import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react(),
    // SPA fallback: serve index.html for all non-asset routes
    {
      name: 'spa-fallback',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (
            req.url &&
            !req.url.includes('.') &&
            !req.url.startsWith('/@')
          ) {
            req.url = '/';
          }
          next();
        });
      },
    },
  ],
});
