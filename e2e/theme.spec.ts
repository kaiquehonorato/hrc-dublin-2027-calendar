import { expect, test, type Page } from '@playwright/test'

/*
 * White mode (user, Phase 8): a toggle in the app bar, remembered on this
 * device. It changes the screen only: A4 and A3 always print light, and the A1
 * poster always prints black and gold.
 */

const BLACK = 'rgb(10, 10, 10)'
const WHITE = 'rgb(255, 255, 255)'

const background = (page: Page) => page.locator('main').evaluate((main) => getComputedStyle(main).backgroundColor)

/** Every colour token as the print sees it, for the paper chosen now. */
async function printPalette(page: Page): Promise<Record<string, string>> {
  await page.emulateMedia({ media: 'print' })
  const palette = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement)
    const names = Array.from(document.styleSheets)
      .flatMap((sheet) => Array.from(sheet.cssRules))
      .flatMap((rule) => (rule.cssText.match(/--color-[a-z-]+/g) ?? []) as string[])
    return Object.fromEntries([...new Set(names)].sort().map((name) => [name, style.getPropertyValue(name).trim()]))
  })
  // null, not 'screen': with screen media emulated, page.pdf() would print with it.
  await page.emulateMedia({ media: null })
  return palette
}

test('the White mode toggle turns the screen white and back, and each device remembers it', async ({ page }) => {
  await page.goto('/?sample')
  const toggle = page.getByRole('button', { name: 'White mode' })
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  expect(await background(page)).toBe(BLACK)

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  expect(await background(page)).toBe(WHITE)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

  // Remembered after a reload, in every view.
  await page.goto('/?sample&view=month&month=6')
  await expect(page.getByRole('button', { name: 'White mode' })).toHaveAttribute('aria-pressed', 'true')
  expect(await background(page)).toBe(WHITE)

  await page.getByRole('button', { name: 'White mode' }).click()
  expect(await background(page)).toBe(BLACK)
  await page.reload()
  await expect(page.getByRole('button', { name: 'White mode' })).toHaveAttribute('aria-pressed', 'false')
  expect(await background(page)).toBe(BLACK)
})

test('white mode also covers the screens before the calendar', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('hrc-dublin-2027.theme', 'light'))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Not connected yet' })).toBeVisible()
  expect(await background(page)).toBe(WHITE)
})

test('prints are the same in white mode: A4 and A3 light, the A1 poster black and gold', async ({ page }) => {
  const paper = page.getByRole('combobox', { name: 'Paper' })
  const palettes = async () => {
    const result: Record<string, Record<string, string>> = {}
    for (const choice of ['A4', 'A3', 'A1']) {
      await paper.selectOption(choice)
      result[choice] = await printPalette(page)
    }
    await paper.selectOption('A4')
    return result
  }
  await page.goto('/?sample')
  const dark = await palettes()
  await page.getByRole('button', { name: 'White mode' }).click()
  const light = await palettes()

  expect(light).toEqual(dark)
  expect(dark.A4!['--color-page']).toBe('#fff')
  expect(dark.A3!['--color-page']).toBe('#fff')
  expect(dark.A1!['--color-page']).toBe('#0a0a0a')
  // The screen in white mode uses the same light palette as the A4 print: it is defined once.
  const screen = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-gold').trim())
  expect(screen).toBe(dark.A4!['--color-gold'])
})

test('year poster in white mode matches its visual snapshot', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1200 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => window.localStorage.setItem('hrc-dublin-2027.theme', 'light'))
  // Always sample data, as for the black-and-gold snapshot (e2e/poster.spec.ts).
  await page.goto('/?sample')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.getByTestId('year-poster')).toHaveScreenshot('year-poster-white.png', {
    maxDiffPixelRatio: 0.01,
  })
})
