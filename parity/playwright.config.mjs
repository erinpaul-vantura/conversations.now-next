import { defineConfig } from '@playwright/test'

export default defineConfig({
  testMatch: 'capture.spec.mjs',
  fullyParallel: true,
  workers: 4,
  reporter: 'dot',
  projects: [
    // Keep paused opacity animations off Chromium's independent compositor clock.
    { name: 'chromium', use: { browserName: 'chromium', launchOptions: {
      args: ['--disable-threaded-animation', '--disable-partial-raster',
        ...(process.env.SOFTWARE_RENDERING === '1' ? ['--disable-gpu', '--disable-gpu-compositing'] : [])],
    } } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  use: {
    deviceScaleFactor: 1, locale: 'en-US', timezoneId: 'UTC',
    storageState: { cookies: [], origins: [] }, serviceWorkers: 'block',
    actionTimeout: 5000,
  },
  metadata: {
    ref: process.env.REF || 'http://localhost:4100',
    new: process.env.NEW || 'http://localhost:3000',
  },
})
