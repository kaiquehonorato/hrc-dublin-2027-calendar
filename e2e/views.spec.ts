import { expect, test, type Page } from '@playwright/test'

/** Collects console errors and uncaught page errors, so each test can assert there were none. */
function watchProblems(page: Page): string[] {
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  page.on('pageerror', (error) => problems.push(error.message))
  return problems
}

test('switches to the month view and moves to the next month', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample')

  await page.getByRole('button', { name: /^Month$/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'January 2027' })).toBeVisible()
  expect(page.url()).toContain('view=month')

  await page.getByRole('button', { name: 'Next month' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'February 2027' })).toBeVisible()

  expect(problems).toEqual([])
})

test('reloading a month link opens the same month', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=month&month=6')
  await expect(page.getByRole('heading', { level: 1, name: 'June 2027' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'June 2027' })).toBeVisible()

  expect(problems).toEqual([])
})

test('switches to the week view and the dashboard', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample')

  await page.getByRole('button', { name: /^Week$/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: /^Week of/ })).toBeVisible()

  await page.getByRole('button', { name: /^Dashboard$/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Opportunities' })).toBeVisible()

  expect(problems).toEqual([])
})

test('a category filter narrows the count and keeps the poster visible', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample')
  await expect(page.getByText('Showing 25 of 25 events')).toBeVisible()

  await page.getByRole('button', { name: 'Cruise', exact: true }).click()
  await expect(page.getByText('Showing 1 of 25 events')).toBeVisible()
  await expect(page.getByTestId('year-poster')).toBeVisible()

  expect(problems).toEqual([])
})

test('filters in the URL survive a reload, and the app writes them back (R4)', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&cat=cruise&q=sample')
  await expect(page.getByText('Showing 1 of 25 events')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Cruise', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('searchbox', { name: 'Search events' })).toHaveValue('sample')

  await page.getByRole('button', { name: 'High', exact: true }).click()
  await expect(page).toHaveURL(/cat=cruise&impact=high&q=sample/)

  await page.reload()
  await expect(page.getByRole('button', { name: 'High', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Showing 0 of 25 events')).toBeVisible()

  expect(problems).toEqual([])
})

test('each view opens where you left it (R4)', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=month&month=6')
  await page.getByRole('button', { name: /^Year$/ }).click()
  await page.getByRole('button', { name: /^Month$/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'June 2027' })).toBeVisible()

  await page.getByRole('button', { name: /^Week$/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Week of 31 May 2027' })).toBeVisible()
  await page.getByRole('button', { name: 'Next week' }).click()
  await page.getByRole('button', { name: /^Dashboard$/ }).click()
  await page.getByRole('button', { name: /^Week$/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Week of 7 June 2027' })).toBeVisible()

  expect(problems).toEqual([])
})
