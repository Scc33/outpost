import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'test/browser',
  timeout: 30000,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4175',
    channel: process.env.PW_CHANNEL,
    viewport: { width: 1280, height: 720 },
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node dist/test/preview.js',
    url: 'http://127.0.0.1:4175',
    reuseExistingServer: false,
  },
})
