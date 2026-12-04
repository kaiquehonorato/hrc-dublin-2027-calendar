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

test('drags a session to another day in the planner', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=training&month=6')
  const from = page.locator('[data-department="Management"][data-day="2027-06-12"]')
  const chip = from.getByRole('button', { name: /^Sample: Management briefing/ })
  await drag(page, await centre(chip), page.locator('[data-department="Management"][data-day="2027-06-10"]'))

  await expect(page.getByText('Moved Sample: Management briefing to Thursday 10 June')).toBeVisible()
  await expect(from.getByRole('button', { name: /^Sample: Management briefing/ })).toHaveCount(0)
  const moved = page.locator('[data-department="Management"][data-day="2027-06-10"]')
  await expect(moved.getByRole('button', { name: 'Sample: Management briefing, Management, 09:00 to 10:00, 10 June' })).toBeVisible()
  expect(problems).toEqual([])
})

test('drags a session to another department row in the planner', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=training&month=6')
  const chip = page
    .locator('[data-department="Management"][data-day="2027-06-12"]')
    .getByRole('button', { name: /^Sample: Management briefing/ })
  await drag(page, await centre(chip), page.locator('[data-department="Bar"][data-day="2027-06-15"]'))

  await expect(page.getByText('Moved Sample: Management briefing to Tuesday 15 June, Bar')).toBeVisible()
  await expect(
    page.locator('[data-department="Bar"][data-day="2027-06-15"]').getByRole('button', { name: /^Sample: Management briefing, Bar/ }),
  ).toBeVisible()
  expect(problems).toEqual([])
})

test('drags a session onto a Peak day in the Month view, and the notice warns; undo puts it back', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=month&month=6')
  const chip = page.locator('[data-day="2027-06-12"]').getByRole('button', { name: /^Sample: Management briefing/ })
  await drag(page, await centre(chip), page.locator('[data-day="2027-06-13"]'))

  await expect(page.getByText(/^Moved Sample: Management briefing to Sunday 13 June · Clash: Peak day$/)).toBeVisible()
  await expect(page.locator('[data-day="2027-06-13"]').getByRole('button', { name: /^Sample: Management briefing/ })).toBeVisible()

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.locator('[data-day="2027-06-12"]').getByRole('button', { name: /^Sample: Management briefing/ })).toBeVisible()
  expect(problems).toEqual([])
})

test('the drawer suggests quieter days, and one click moves the session there', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=training&month=6')
  await page
    .getByRole('button', { name: 'Sample: Management briefing, Management, 09:00 to 10:00, 12 June, clash: Peak day' })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Edit training' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('status')).toContainText('Peak day (Sample: Arena concert). Staff will be busy.')
  await dialog.getByRole('button', { name: 'Thu 10 Jun' }).click()
  await expect(dialog.getByLabel('Date')).toHaveValue('2027-06-10')
  expect(problems).toEqual([])
})

test('the poster and the dashboard both show the clash', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample')
  await expect(page.getByRole('list', { name: 'Training, June 2027' })).toContainText('clash: Peak day')

  await page.goto('/?sample&view=dashboard')
  await expect(page.getByRole('heading', { level: 2, name: 'Training on busy days' })).toBeVisible()
  await expect(page.locator('li', { hasText: 'Sample: Management briefing' })).toBeVisible()
  expect(problems).toEqual([])
})
