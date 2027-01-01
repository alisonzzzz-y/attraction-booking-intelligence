import { expect, test, type Page } from '@playwright/test'
import { stubMap } from './stubMap'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-08-01T10:00:00Z'))
  await stubMap(page)
  await page.route('**/api/v1/rome/booking-priorities?**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        city: 'Rome',
        stayStartDate: '2026-09-10',
        stayEndDate: '2026-09-12',
        generatedAt: '2026-08-23T08:00:00Z',
        priorities: [],
      }),
    })
  })
})

test('loads the public preview and opens the methodology page', async ({
  page,
}) => {
  await page.goto('/')

  await expect(
    page.getByRole('link', { name: 'Attraction Booking Intelligence home' }),
  ).toContainText('Attraction Booking Intelligence')
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS(
    'font-family',
    /Figtree/,
  )
  // The font file can arrive after the heading is shown.
  await expect
    .poll(() =>
      page.evaluate(() =>
        document.fonts.check('16px "Figtree Variable"', 'Rome'),
      ),
    )
    .toBe(true)
  await expect(
    page.getByRole('heading', {
      name: 'Know what to book first in Rome',
    }),
  ).toBeVisible()
  // The opening photo must load, because the text on it is white.
  await expect
    .poll(() =>
      page
        .locator('.home-hero img')
        .evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(1000)

  await page
    .getByRole('navigation', { name: 'Primary navigation' })
    .getByRole('link', { name: 'How we check' })
    .click()

  await expect(
    page.getByRole('heading', {
      name: 'How we check',
    }),
  ).toBeVisible()
  await expect(page).toHaveURL(/\/methodology$/)
})

test('opens a home page photo to its full width under the mouse', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const photos = page.locator('.home-order .strip-photo')
  await expect(photos).toHaveCount(7)
  const strip = page.locator('.home-order .strip-photos')
  await strip.scrollIntoViewIfNeeded()
  const width = async (index: number) =>
    Math.round((await photos.nth(index).boundingBox())!.width)
  const castel = 4
  const closed = await width(castel)
  expect(closed).toBeLessThan(60)

  await photos.nth(castel).hover()
  // The photo is 390 pixels high and three to two.
  await expect.poll(() => width(castel)).toBe(585)
  await expect(photos.nth(castel).getByText('Book by 13 June')).toBeVisible()
  // The others give way, so the strip keeps its size.
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)

  await page.getByRole('heading', { name: /bookings before Rome/ }).hover()
  await expect.poll(() => width(castel)).toBe(closed)
})

test('keeps the stay in the results URL when its dates change', async ({
  page,
}) => {
  // The page where the dates were once chosen.
  await page.goto('/plan')
  await expect(page).toHaveURL(/\/$/)
  await page.getByLabel('Arrival date').fill('2026-09-10')
  await page.getByLabel('Departure date').fill('2026-09-12')
  await page.getByRole('button', { name: 'See my booking dates' }).click()

  await expect(
    page.getByRole('heading', { name: 'What each one needs' }),
  ).toBeVisible()
  await expect(page).toHaveURL(
    /\/results\?city=rome&stayStartDate=2026-09-10&stayEndDate=2026-09-12$/,
  )

  await page.getByRole('button', { name: 'Change dates' }).click()
  await page.getByLabel('Arrival date').fill('2026-10-10')
  await page.getByRole('button', { name: 'Update' }).click()
  await expect(page).toHaveURL(
    /\/results\?city=rome&stayStartDate=2026-10-10&stayEndDate=2026-10-12$/,
  )
  await expect(page.getByText('10 to 12 October 2026')).toBeVisible()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Add dates to calendar' }).click()
  expect((await download).suggestedFilename()).toBe(
    'rome-booking-reminders.ics',
  )
  await expect(page.getByText(/^7 reminders downloaded/)).toBeVisible()
})

test('shows the map in a tab that was opened before a new release', async ({
  page,
}) => {
  const mapLibrary = /\/(mapEngine|maplibre-gl)[^/]*\.(css|m?js|ts)/
  // The worker is the last file that the map needs.
  const loaded = page.waitForEvent('worker')
  await page.goto('/')
  await loaded
  // After a release the old file is gone and the host answers with the app.
  await page.route(mapLibrary, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
  )

  await page.getByLabel('Arrival date').fill('2026-09-10')
  await page.getByLabel('Departure date').fill('2026-09-12')
  await page.getByRole('button', { name: 'See my booking dates' }).click()

  await expect(page.locator('.map-pin')).toHaveCount(10)
  await expect(page.getByText('The map could not be loaded.')).toHaveCount(0)
})

for (const { height, layout, width } of [
  { height: 900, layout: 'beside', width: 1440 },
  { height: 1100, layout: 'above', width: 820 },
  { height: 844, layout: 'above', width: 390 },
]) {
  test(`links the list with the map ${layout} it at ${width} pixels`, async ({
    page,
  }) => {
    await page.route('**/api/v1/rome/**', (route) =>
      route.fulfill({ status: 503 }),
    )
    await page.setViewportSize({ width, height })
    await page.goto(
      '/results?city=rome&stayStartDate=2027-06-20&stayEndDate=2027-06-25',
    )
    const map = page.locator('.map-panel')
    const list = page.locator('.ledger')
    await expect(page.locator('.map-pin')).toHaveCount(10)
    const [mapBox, listBox] = [
      (await map.boundingBox())!,
      (await list.boundingBox())!,
    ]
    // The page starts with the list and the map.
    expect(mapBox.y).toBeLessThan(height / 2)
    if (layout === 'beside') {
      expect(mapBox.x).toBeGreaterThanOrEqual(listBox.x + listBox.width)
    } else {
      expect(mapBox.y + mapBox.height).toBeLessThanOrEqual(listBox.y)
    }

    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true)

    // The last attraction, so the page has to move in both directions.
    const row = page.locator('#result-trevi-fountain')
    const pin = page.locator('.map-pin[title="Trevi Fountain"]')
    await page
      .getByRole('button', { name: 'Show Trevi Fountain on the map' })
      .click()
    await expect(pin).toHaveClass(/map-pin-selected/)
    await expect(pin).toBeInViewport({ ratio: 1 })

    const otherRow = page.locator('#result-baths-of-caracalla')
    await page.locator('.map-pin[title="Baths of Caracalla"]').click()
    await expect(otherRow).toHaveAttribute('data-on-map', 'true')
    await expect(row).not.toHaveAttribute('data-on-map')
    await expect(otherRow).toBeInViewport({ ratio: 0.9 })

    // The rest of a row selects it too.
    await row.getByRole('heading').click()
    await expect(pin).toHaveClass(/map-pin-selected/)
    await expect(page).toHaveURL(/\/results\?/)
  })
}

for (const width of [390, 320]) {
  test(`keeps every page within a screen of ${width} pixels`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    const stay = '?city=rome&stayStartDate=2027-06-20&stayEndDate=2027-06-25'
    for (const path of [
      '/',
      '/methodology',
      `/results${stay}`,
      `/results/colosseum-archaeological-park${stay}`,
    ]) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      // The one link of the navigation stays on a line of its own.
      const link = page
        .getByRole('navigation', { name: 'Primary navigation' })
        .getByRole('link', { name: 'How we check' })
      expect((await link.boundingBox())!.height, path).toBeLessThan(50)
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        path,
      ).toBe(true)
    }
  })
}

for (const { link, path } of [
  { link: 'Terms of Use', path: '/terms' },
  { link: 'Privacy Policy', path: '/privacy' },
]) {
  test(`opens the ${link} from the footer on a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await page
      .getByRole('navigation', { name: 'Legal' })
      .getByRole('link', { name: link })
      .click()

    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(
      page.getByRole('heading', { level: 1, name: link }),
    ).toBeInViewport()
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(hasHorizontalOverflow).toBe(false)
  })
}

test('lists every attraction while the booking order is still loading', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  // The sleeping backend accepts the request but does not answer yet.
  await page.route('**/api/v1/rome/**', () => undefined)
  await page.goto(
    '/results?city=rome&stayStartDate=2027-06-20&stayEndDate=2027-06-25',
  )

  await expect(page.locator('.ledger-row')).toHaveCount(10)
  // Our own dates do not wait for the backend.
  await expect(page.locator('.ledger-date .display')).toHaveText([
    '21 April',
    '21 May',
    '21 May',
    '6 June',
    '13 June',
    '13 June',
    '17 June',
    'Walk in',
    'Walk in',
    'Walk in',
  ])
  // The page stays quiet while it waits, also after a while.
  await page.waitForTimeout(6_000)
  await expect(page.getByText(/loading|waking up/i)).toHaveCount(0)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
})

test("keeps the reader's place in the list after opening an attraction", async ({
  page,
}) => {
  await page.route('**/api/v1/rome/**', (route) =>
    route.fulfill({ status: 503 }),
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(
    '/results?city=rome&stayStartDate=2027-06-20&stayEndDate=2027-06-25',
  )
  const link = page.getByRole('link', {
    name: 'Before you go to Trevi Fountain',
  })
  await link.scrollIntoViewIfNeeded()
  const before = await page.evaluate(() => window.scrollY)
  expect(before).toBeGreaterThan(500)
  await link.click()

  await expect(page).toHaveURL(/\/results\/trevi-fountain\?city=rome/)
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
  await page.getByRole('link', { name: 'Back to all ten' }).click()
  await expect(link).toBeInViewport()
})

test('names each page and keeps results out of search', async ({ page }) => {
  for (const [path, title] of [
    ['/', 'Know what to book first in Rome'],
    ['/methodology', 'How we check'],
    ['/terms', 'Terms of Use'],
    ['/privacy', 'Privacy Policy'],
    ['/photo-credits', 'Photo credits'],
  ]) {
    await page.goto(path)
    await expect(page).toHaveTitle(`${title} | Attraction Booking Intelligence`)
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0)
  }
  for (const [path, title] of [
    ['/results', 'Rome booking plan'],
    ['/results/pantheon', 'Pantheon'],
    ['/missing', 'Page not found'],
  ]) {
    await page.goto(path)
    await expect(page).toHaveTitle(`${title} | Attraction Booking Intelligence`)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex',
    )
  }
})

test('serves the crawler files instead of the app', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text()
  expect(robots).toContain('/sitemap.xml')
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).toContain('<urlset')
})

test.describe('during a release', () => {
  // Sends the page of the version before, whose styles no longer exist: for the
  // first visits, and for the first times that the page asks for a new one.
  async function serveOldPage(
    page: Page,
    old: { checks: number; visits: number },
  ) {
    const seen = { checks: 0, visits: 0 }
    await page.route('**/assets/index-old.css', (route) =>
      route.fulfill({ status: 404 }),
    )
    await page.route('**/methodology', async (route) => {
      const kind =
        route.request().resourceType() === 'document' ? 'visits' : 'checks'
      seen[kind] += 1
      const response = await route.fetch()
      const html = await response.text()
      await route.fulfill({
        response,
        body:
          seen[kind] > old[kind]
            ? html
            : html.replace(
                '</head>',
                '<link rel="stylesheet" href="/assets/index-old.css"></head>',
              ),
      })
    })
    await page.goto('/methodology')
    return seen
  }

  // A page may still be asking for a new version when its test ends.
  test.afterEach(({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }))

  test('a page without its styles reloads by itself', async ({ page }) => {
    const seen = await serveOldPage(page, { checks: 1, visits: 1 })
    await expect.poll(() => seen.visits, { timeout: 10_000 }).toBe(2)
    expect(seen.checks).toBe(3)
    await expect(
      page.getByRole('heading', { level: 1, name: 'How we check' }),
    ).toBeVisible()
    await expect(
      page.locator('link[href="/assets/index-old.css"]'),
    ).toHaveCount(0)
  })

  test('a page that is still broken does not reload again', async ({
    page,
  }) => {
    const seen = await serveOldPage(page, { checks: 0, visits: Infinity })
    await expect.poll(() => seen.visits, { timeout: 10_000 }).toBe(2)
    await page.waitForTimeout(3_500)
    expect(seen).toEqual({ checks: 2, visits: 2 })
  })

  test('a page waits while the server has nothing new', async ({ page }) => {
    const seen = await serveOldPage(page, { checks: Infinity, visits: 1 })
    await expect.poll(() => seen.checks, { timeout: 10_000 }).toBe(3)
    expect(seen.visits).toBe(1)
  })
})
