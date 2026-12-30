import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './live',
  reporter: 'list',
  timeout: 240_000,
  // One visitor at a time, so the check adds little load to the public site.
  workers: 1,
  use: {
    baseURL: 'https://attraction-booking-intelligence.vercel.app',
    // Draws the map without a graphics card.
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
})
