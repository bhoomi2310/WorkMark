import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  let proxyTarget = 'http://localhost:5001';
  if (env.VITE_API_URL) {
    try {
      proxyTarget = new URL(env.VITE_API_URL).origin;
    } catch {
      // Fall back to default local backend origin if VITE_API_URL is relative (e.g. '/api')
    }
  }

  return {
    plugins: [react()],
    server: {
      port: 3000,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
    },
  };
});

