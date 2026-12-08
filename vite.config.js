import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { staticSeoPages } from './scripts/static-seo.js';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), staticSeoPages()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    host: true,
  },
});
