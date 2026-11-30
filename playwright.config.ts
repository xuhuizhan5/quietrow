import { defineConfig } from '@playwright/test';

const url = 'http://127.0.0.1:4183/quietrow/';

export default defineConfig({
  testDir: './tests/browser',
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url, viewport: { width: 1360, height: 900 } },
  webServer: {
    command:
      (process.env.CI ? '' : 'npm run build && ') +
      'npm run preview -- --host 127.0.0.1 --port 4183 --strictPort --base /quietrow/',
    url,
    reuseExistingServer: !process.env.CI,
  },
});
