import { defineConfig, devices } from '@playwright/test'
import { readLocalStack } from './e2e/support/localStack.js'

readLocalStack()

const host = '127.0.0.1'
const port = 4173
const siteUrl = `http://${host}:${port}`

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: siteUrl,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'phone-chromium', use: devices['Pixel 7'] },
    {
      name: 'phone-webkit',
      use: devices['iPhone 15'],
      testMatch: 'booking.spec.js',
    },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --host ${host} --port ${port} --strictPort`,
    url: siteUrl,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
