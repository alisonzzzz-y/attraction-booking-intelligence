import { expect, test } from '@playwright/test'
import { stubMap } from '../e2e/stubMap'

// Read-only check of the public site.
test('a visitor can find out when to book and how', async ({ page }) => {
  await stubMap(page)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  const nextYear = new Date().getUTCFullYear() + 1
  await page.goto('/')
  await page.getByLabel('Arrival date').fill(`${nextYear}-06-20`)
  await page.getByLabel('Departure date').fill(`${nextYear}-06-25`)
  await page.getByRole('button', { name: 'See my booking dates' }).click()

  const startedAt = Date.now()
  await expect(page.locator('.ledger-row')).toHaveCount(10)
  console.log(`List after ${Date.now() - startedAt} ms`)
  // The free backend may need up to two minutes to wake up.
  await expect(
    page.getByRole('heading', { name: 'Three you can walk into' }),
  ).toBeVisible({
    timeout: 130_000,
  })
  console.log(`Booking order after ${Date.now() - startedAt} ms`)
  await expect(page.locator('.map-pin')).toHaveCount(10)

  await page.getByRole('link', { name: 'How to book Borghese Gallery' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Borghese Gallery' }),
  ).toBeVisible()
  await expect(page.getByRole('article')).toContainText('Official opening days')

  // A shared link must work without going through the home page.
  await page.goto('/privacy')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Privacy Policy' }),
  ).toBeVisible()
  expect(errors).toEqual([])
})
