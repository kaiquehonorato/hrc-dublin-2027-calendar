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

test('a category switch hides that category and keeps the poster visible', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample')
  await expect(page.getByText('Showing 25 of 25 events')).toBeVisible()

  await page.getByRole('switch', { name: 'Cruise' }).click()
  await expect(page.getByRole('switch', { name: 'Cruise' })).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByText('Showing 24 of 25 events')).toBeVisible()
  await expect(page.getByTestId('year-poster')).toBeVisible()

  expect(problems).toEqual([])
})

test('switches in the URL survive a reload, and the app writes them back', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&hide=cruise&q=sample')
  await expect(page.getByText('Showing 24 of 25 events')).toBeVisible()
  await expect(page.getByRole('switch', { name: 'Cruise' })).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByRole('searchbox', { name: 'Search events' })).toHaveValue('sample')

  await page.getByRole('switch', { name: 'Training' }).click()
  await page.getByRole('switch', { name: 'Low' }).click()
  await expect(page).toHaveURL(/hide=cruise,training,low&q=sample/)

  await page.reload()
  await expect(page.getByRole('switch', { name: 'Low' })).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByText('Showing 19 of 25 events · Training hidden')).toBeVisible()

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

test.describe('the Day view date field', () => {
  // Chrome orders a date field's parts by locale: month, day, year in en-US.
  test.use({ locale: 'en-US' })

  test('typing a date digit by digit lands on that day (R5V fix)', async ({ page }) => {
    await page.goto('/?sample&view=day&day=2027-06-12')
    await page.getByLabel('Day', { exact: true }).focus()
    // While the year is typed, Chrome reports 0002, 0020 and 0202 first; those used to jump to 1 January.
    await page.keyboard.type('09252027')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Saturday 25 September 2027')
    await expect(page).toHaveURL(/day=2027-09-25/)
  })
})
