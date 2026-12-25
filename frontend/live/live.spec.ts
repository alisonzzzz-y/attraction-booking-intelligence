import { expect, test } from '@playwright/test'

// Read-only check of the public site. It does not save a trip.
test('a visitor can get a booking order and a day plan', async ({ page }) => {
  // Automated tests must not use the public OpenStreetMap server.
  await page.route('https://tile.openstreetmap.org/**', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
    }),
  )
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  const nextYear = new Date().getUTCFullYear() + 1
  await page.goto('/')
  await page.getByRole('link', { name: 'Plan a Rome stay' }).first().click()
  await page.getByLabel('Arrival date').fill(`${nextYear}-06-20`)
  await page.getByLabel('Departure date').fill(`${nextYear}-06-25`)
  await page.getByRole('button', { name: 'Find Rome attractions' }).click()

  const startedAt = Date.now()
  await expect(page.locator('.result-card')).toHaveCount(10)
  console.log(`Cards after ${Date.now() - startedAt} ms`)
  // The free backend may need up to two minutes to wake up.
  await expect(page.getByText('10 attractions in booking order')).toBeVisible({
    timeout: 130_000,
  })
  console.log(`Booking order after ${Date.now() - startedAt} ms`)
  await expect(page.locator('.results-map-pin')).toHaveCount(13)

  await page.getByRole('button', { name: 'Draft a day plan' }).click()
  await expect(
    page.getByText('Arranged by our rules, without AI.'),
  ).toBeVisible({ timeout: 30_000 })

  await page
    .getByRole('button', { name: 'View details for Borghese Gallery' })
    .click()
  await expect(
    page.getByRole('dialog', { name: 'Borghese Gallery' }),
  ).toContainText('Opening days')

  // A shared link must work without going through the home page.
  await page.goto('/privacy')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Privacy Policy' }),
  ).toBeVisible()
  expect(errors).toEqual([])
})
