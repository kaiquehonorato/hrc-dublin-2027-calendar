import { expect, test, type Locator, type Page } from '@playwright/test'

// Tall enough that no drop target sits near the window edge, where dnd-kit would scroll the page mid-drag.
test.use({ viewport: { width: 1600, height: 1200 } })

function watchProblems(page: Page): string[] {
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  page.on('pageerror', (error) => problems.push(error.message))
  return problems
}

/** Drags with real mouse moves: dnd-kit starts a drag after 6 px, then follows the pointer. */
async function drag(page: Page, from: { x: number; y: number }, to: Locator) {
  const box = await to.boundingBox()
  if (!box) throw new Error('drop target not visible')
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + 12, from.y, { steps: 4 })
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 })
  await page.mouse.up()
  // For 50 ms after a drop, dnd-kit swallows clicks and clears text selection (so the drop isn't also a click).
  // A person is never that fast; a test is. Wait it out, or the next click or fill is lost.
  await page.waitForTimeout(100)
}

async function centre(locator: Locator): Promise<{ x: number; y: number }> {
  const box = await locator.boundingBox()
  if (!box) throw new Error('not visible')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

test('drags a chip to another day in the Month view, then undoes it', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=month&month=6')
  const chip = page.locator('[data-day="2027-06-13"]').getByRole('button', { name: /^Sample: Arena concert/ })
  await drag(page, await centre(chip), page.locator('[data-day="2027-06-20"]'))

  await expect(page.locator('[data-day="2027-06-21"]').getByRole('button', { name: 'Sample: Arena concert, 19 to 21 June, peak impact, TBC' })).toBeVisible()
  await expect(page.locator('[data-day="2027-06-12"]').getByRole('button', { name: /^Sample: Arena concert/ })).toHaveCount(0)
  await expect(page.getByText('Moved Sample: Arena concert to 19 to 21 June')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.locator('[data-day="2027-06-12"]').getByRole('button', { name: /^Sample: Arena concert/ })).toBeVisible()
  expect(problems).toEqual([])
})

test('drags a poster bar by the day under the pointer', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample')
  const bar = page.getByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })
  const box = await bar.boundingBox()
  if (!box) throw new Error('bar not visible')
  // 5 px inside the left edge: the pointer is on 12 June.
  await drag(page, { x: box.x + 5, y: box.y + box.height / 2 }, page.locator('[data-day="2027-06-20"]'))
  await expect(page.getByRole('button', { name: 'Sample: Arena concert, 20 to 22 June, peak impact, TBC' })).toBeAttached()
  await page.keyboard.press('Control+z')
  await expect(page.getByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })).toBeAttached()
  expect(problems).toEqual([])
})

test('drags a card to another day in the Week view', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=week&week=2027-06-07')
  const card = page.locator('[data-day="2027-06-12"] article').filter({ hasText: 'Sample: Arena concert' })
  await drag(page, await centre(card.getByText('Peak')), page.locator('[data-day="2027-06-10"]'))
  await expect(page.locator('[data-day="2027-06-10"]').getByRole('button', { name: 'Edit Sample: Arena concert' })).toBeVisible()
  await expect(page.locator('[data-day="2027-06-12"]').getByRole('button', { name: 'Edit Sample: Arena concert' })).toBeVisible()
  await expect(page.locator('[data-day="2027-06-09"]').getByRole('button', { name: 'Edit Sample: Arena concert' })).toHaveCount(0)
  await expect(page.getByText('Moved Sample: Arena concert to 10 to 12 June')).toBeVisible()
  expect(problems).toEqual([])
})

test('drops the Future event chip on a day to plan a placeholder', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=month&month=6')
  await drag(page, await centre(page.getByRole('button', { name: 'Add future event' })), page.locator('[data-day="2027-06-08"]'))
  const dialog = page.getByRole('dialog', { name: 'New event' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByLabel('Start date')).toHaveValue('2027-06-08')
  await expect(dialog.getByRole('textbox', { name: 'Title', exact: true })).toBeFocused()
  await dialog.getByRole('textbox', { name: 'Title', exact: true }).fill('Sample: Tribute night')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('[data-day="2027-06-08"]').getByRole('button', { name: /^Sample: Tribute night, 8 June, medium impact, placeholder/ })).toBeVisible()
  expect(problems).toEqual([])
})

test('a click on a poster bar opens the drawer, and Esc gives focus back', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample')
  const bar = page.getByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })
  await bar.click()
  const dialog = page.getByRole('dialog', { name: 'Edit event' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('textbox', { name: 'Title', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(bar).toBeFocused()
  expect(problems).toEqual([])
})

test('a drop on a day outside 2027 is refused with a notice (R5)', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=week')
  const card = page.locator('[data-day="2027-01-01"] article').filter({ hasText: "Sample: New Year's Day" })
  await drag(page, await centre(card.getByText('Medium')), page.locator('[data-day="2026-12-31"]'))
  await expect(page.getByText("Sample: New Year's Day can't move outside 2027")).toBeVisible()
  await expect(page.locator('[data-day="2027-01-01"]').getByRole('button', { name: "Edit Sample: New Year's Day" })).toBeVisible()

  await drag(page, await centre(page.getByRole('button', { name: 'Add future event' })), page.locator('[data-day="2026-12-30"]'))
  await expect(page.getByText("A future event can't go outside 2027")).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(problems).toEqual([])
})
