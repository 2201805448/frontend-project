import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    {
      name: 'disable-304',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          // Remove conditional headers to force the server to ignore browser cache
          // This prevents 304 responses and forces a fresh 200 OK download
          delete req.headers['if-none-match'];
          delete req.headers['if-modified-since'];
          next();
        });
      },
    },
  ],
  server: {
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
    },
    watch: {
      usePolling: true,
      interval: 100,
    },
    // Force dependency pre-bundling on server start
    force: true,
    hmr: {
      overlay: true,
    }
  },
  optimizeDeps: {
    include: ['vue', 'vue-router', 'pinia', 'lucide-vue-next', 'axios'],
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
})
