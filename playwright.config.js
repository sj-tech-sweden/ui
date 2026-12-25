import { defineConfig, devices } from '@playwright/test'

// The demo page in a real browser: `npm run check:browser`. jsdom, which `npm test` uses, has no layout, layers or colours.
const url = 'http://localhost:4199'

export default defineConfig({
  testDir: 'browser',
  testMatch: '*.check.js',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: { baseURL: url },
  projects: [
    { name: 'computer', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run demo:build && npx vite preview --config demo/vite.config.js --port 4199 --strictPort',
    url,
    reuseExistingServer: false,
  },
})
