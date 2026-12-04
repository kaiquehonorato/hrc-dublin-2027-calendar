import { expect, test } from '@playwright/test'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

test('year poster shows all 12 months and a sample bar, with no console errors', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  page.on('pageerror', (error) => problems.push(error.message))

  await page.goto('/?sample')

  await expect(page.getByTestId('year-poster')).toBeVisible()
  for (const month of MONTHS) {
    await expect(page.getByRole('region', { name: `${month} 2027` })).toBeVisible()
  }
  await expect(page.getByText('Sample: Arena concert · TBC')).toBeVisible()

  expect(problems).toEqual([])
})

test('year poster matches the visual snapshot', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1200 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  // Always sample data: the snapshot must not change when the researched data does.
  await page.goto('/?sample')
  await page.evaluate(() => document.fonts.ready)

  await expect(page.getByTestId('year-poster')).toHaveScreenshot('year-poster.png', {
    maxDiffPixelRatio: 0.01,
  })
})

test('without Supabase settings, the default page says so and opens the sample data', async ({ page }) => {
  // playwright.config.ts builds with the settings blank, whatever .env.local holds.
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Not connected yet' })).toBeVisible()
  await page.getByRole('link', { name: 'Open the sample data' }).click()
  await expect(page.getByTestId('year-poster')).toBeVisible()
  await expect(page.getByText('SAMPLE DATA · not real events')).toBeVisible()
})
