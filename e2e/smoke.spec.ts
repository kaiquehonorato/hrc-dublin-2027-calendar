import { expect, test } from '@playwright/test'

test('home page loads with heading and logo', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1, name: '2027 Business Calendar' })).toBeVisible()

  const logo = page.getByRole('img', { name: 'Hard Rock Cafe Dublin' })
  await expect(logo).toBeVisible()
  await expect
    .poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0)
})
