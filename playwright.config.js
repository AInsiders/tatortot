import { defineConfig } from '@playwright/test';

const preview = process.env.TATORTOT_PREVIEW === '1';
const port = preview ? 4191 : 4173;
const path = (process.env.PAGES_BASE_PATH || '/').replace(/\/?$/, '/');
const baseURL = process.env.TATORTOT_TEST_URL || 'http://127.0.0.1:' + port + path;

export default defineConfig({
  testDir: './tests',
  timeout: 30000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  reporter: 'list',
  use: {
    baseURL,
    browserName: 'chromium',
    trace: 'retain-on-failure',
    viewport: { width: 1440, height: 900 },
  },
  webServer: process.env.TATORTOT_TEST_URL ? undefined : {
    command: 'npm run ' + (preview ? 'preview' : 'dev') + ' -- --port ' + port + ' --strictPort',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
