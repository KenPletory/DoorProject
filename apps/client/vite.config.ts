import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const { VITE_PUBLIC_SERVER_URL: publicServer } = loadEnv(mode, process.cwd(), 'VITE_');
  if (publicServer) {
    const url = new URL(publicServer);
    if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
      throw new Error('VITE_PUBLIC_SERVER_URL must be a public HTTPS origin, with no path or credentials.');
    }
  }
  return {
    base: './',
    plugins: [react()],
    server: { port: 5173, strictPort: true },
    build: { sourcemap: false }
  };
});
