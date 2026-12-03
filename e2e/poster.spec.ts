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

test('the default page shows the live data, without the sample badge', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('year-poster')).toBeVisible()
  await expect(page.getByText('SAMPLE DATA · not real events')).toHaveCount(0)
})
