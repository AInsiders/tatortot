import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const paths = { home: '', factory: 'factory/', tots: 'tots/', files: 'files/', about: 'about/' };
const headerUrl = new URL('./src/site-header.html', import.meta.url);

export default defineConfig({
  base: process.env.PAGES_BASE_PATH ? process.env.PAGES_BASE_PATH.replace(/\/?$/, '/') : '/',
  plugins: [{
    name: 'shared-site-navigation',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(/    <!-- site-header: (\w+) -->/, (_, page) => {
          const current = '<a href="%BASE_URL%' + paths[page] + '"';
          const header = readFileSync(headerUrl, 'utf8').trimEnd();
          return header.replaceAll(current, (link, index) => {
            return index < header.indexOf('<nav ') ? link : link + ' aria-current="page"';
          });
        });
      },
    },
  }],
  build: {
    rollupOptions: {
      input: {
        lab: fileURLToPath(new URL('./index.html', import.meta.url)),
        factory: fileURLToPath(new URL('./factory/index.html', import.meta.url)),
        tots: fileURLToPath(new URL('./tots/index.html', import.meta.url)),
        files: fileURLToPath(new URL('./files/index.html', import.meta.url)),
        about: fileURLToPath(new URL('./about/index.html', import.meta.url)),
        recipe: fileURLToPath(new URL('./recipe/index.html', import.meta.url)),
        history: fileURLToPath(new URL('./history/index.html', import.meta.url)),
        science: fileURLToPath(new URL('./science/index.html', import.meta.url)),
      },
    },
  },
});
