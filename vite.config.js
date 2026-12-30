import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  base: process.env.PAGES_BASE_PATH ? process.env.PAGES_BASE_PATH.replace(/\/?$/, '/') : '/',
  build: {
    rollupOptions: {
      input: {
        lab: fileURLToPath(new URL('./index.html', import.meta.url)),
        recipe: fileURLToPath(new URL('./recipe/index.html', import.meta.url)),
        history: fileURLToPath(new URL('./history/index.html', import.meta.url)),
        science: fileURLToPath(new URL('./science/index.html', import.meta.url)),
      },
    },
  },
});
