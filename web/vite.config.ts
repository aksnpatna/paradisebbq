import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const SHARED_DATA_PATH = path.resolve(__dirname, '../shared/restaurant_data.json');

/**
 * Exposes shared/restaurant_data.json at /restaurant_data.json in both dev
 * and production builds (dist/restaurant_data.json) without duplicating files.
 */
function exposeSharedRestaurantData(): Plugin {
  return {
    name: 'expose-shared-restaurant-data',
    configureServer(server) {
      server.middlewares.use('/restaurant_data.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.end(fs.readFileSync(SHARED_DATA_PATH, 'utf-8'));
      });
    },
    writeBundle(options) {
      const outDir = options.dir || path.resolve(__dirname, 'dist');
      fs.copyFileSync(SHARED_DATA_PATH, path.join(outDir, 'restaurant_data.json'));
    }
  };
}

export default defineConfig({
  plugins: [react(), exposeSharedRestaurantData()],
  server: {
    fs: {
      allow: [path.resolve(__dirname, '..')]
    }
  }
});
