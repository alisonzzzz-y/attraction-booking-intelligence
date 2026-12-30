import type { Page } from '@playwright/test'

// Automated tests must not use the public map server.
export async function stubMap(page: Page) {
  await page.route('https://tiles.openfreemap.org/**', (route) =>
    route.request().url().endsWith('/planet')
      ? route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({
            tilejson: '3.0.0',
            attribution:
              '<a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxzoom: 14,
            tiles: ['https://tiles.openfreemap.org/test/{z}/{x}/{y}.pbf'],
          }),
        })
      : route.fulfill({ contentType: 'application/x-protobuf', body: '' }),
  )
}
