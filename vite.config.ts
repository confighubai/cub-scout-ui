import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const configHubBackendUrl = process.env.CONFIGHUB_BACKEND_URL ?? 'https://hub.confighub.com';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: configHubBackendUrl,
        changeOrigin: true,
        secure: configHubBackendUrl.startsWith('https://'),
      },
      '/auth': {
        target: configHubBackendUrl,
        changeOrigin: true,
        secure: configHubBackendUrl.startsWith('https://'),
      },
    },
  },
});
