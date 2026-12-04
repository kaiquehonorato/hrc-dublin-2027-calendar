import { expect, test, type Page } from '@playwright/test'

/*
 * Prints each view to PDF as Chrome's print dialog would (print media, the page's
 * own @page size) and checks the paper and the page count. Phase 5V.
 */

function watchProblems(page: Page): string[] {
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  page.on('pageerror', (error) => problems.push(error.message))
  return problems
}

/** The printed PDF's page count and its first page's size in mm. */
async function printed(page: Page): Promise<{ pages: number; width: number; height: number }> {
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1')
  const pages = pdf.match(/\/Type\s*\/Page\b/g)?.length ?? 0
  const box = /\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/.exec(pdf)
  const mm = (points: string | undefined) => Math.round((Number(points) * 25.4) / 72)
  return { pages, width: mm(box?.[1]), height: mm(box?.[2]) }
}

const A4_LANDSCAPE = { pages: 1, width: 297, height: 210 }

test('the Year prints on one A4 landscape page, or one A3 page', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample')
  expect(await printed(page)).toEqual(A4_LANDSCAPE)
  await page.getByRole('combobox', { name: 'Paper' }).selectOption('A3')
  expect(await printed(page)).toEqual({ pages: 1, width: 420, height: 297 })
  expect(problems).toEqual([])
})

test('the Year prints on one A1 page in black and gold, while A4 stays light (Phase 7)', async ({ page }) => {
  const problems = watchProblems(page)
  const paper = page.getByRole('combobox', { name: 'Paper' })
  const printedBackground = async () => {
    await page.emulateMedia({ media: 'print' })
    const color = await page.locator('main').evaluate((main) => getComputedStyle(main).backgroundColor)
    // null, not 'screen': with screen media emulated, page.pdf() prints with it and skips the @page rule.
    await page.emulateMedia({ media: null })
    return color
  }
  await page.goto('/?sample')
  await expect(paper.getByRole('option', { name: 'A1 poster (print shop)' })).toBeAttached()
  expect(await printedBackground()).toBe('rgb(255, 255, 255)')
  await paper.selectOption('A1')
  expect(await printed(page)).toEqual({ pages: 1, width: 841, height: 594 })
  expect(await printedBackground()).toBe('rgb(10, 10, 10)')
  expect(problems).toEqual([])
})

test('the Month, Week and Training views print on one A4 landscape page each', async ({ page }) => {
  const problems = watchProblems(page)
  for (const url of ['/?sample&view=month&month=6', '/?sample&view=week&week=2027-06-07', '/?sample&view=training&month=7']) {
    await page.goto(url)
    expect(await printed(page), url).toEqual(A4_LANDSCAPE)
  }
  expect(problems).toEqual([])
})

test('the Day view prints on A4 portrait', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=day&day=2027-06-12')
  expect(await printed(page)).toEqual({ pages: 1, width: 210, height: 297 })
  expect(problems).toEqual([])
})

test('a print shows the header and the view, without the controls', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=month&month=6&hide=cruise,training')
  await expect(page.getByText('HRC Dublin 2027 · June 2027')).toBeHidden()

  await page.emulateMedia({ media: 'print' })
  await expect(page.getByText('HRC Dublin 2027 · June 2027')).toBeVisible()
  await expect(page.getByText(/^Hidden: Cruise, Training · Printed /)).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'June 2027' })).toBeVisible()
  for (const name of ['Print', 'Next month', 'Undo']) {
    await expect(page.getByRole('button', { name })).toBeHidden()
  }
  await expect(page.getByRole('switch', { name: 'Concert' })).toBeHidden()
  expect(problems).toEqual([])
})

test('the Training print lists attendee names; the screen shows only the count', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=training&month=7')
  await page.getByRole('button', { name: 'Edit Sample: Rock Shop till training, Tuesday 6 July' }).click()
  await page.getByRole('textbox', { name: 'Attendees' }).fill('Sample Person A\nSample Person B')
  await page.getByRole('button', { name: 'Save' }).click()
  const row = page.getByRole('row', { name: /Sample: Rock Shop till training/ })
  await expect(row.getByText('2 / 6')).toBeVisible()
  await expect(row.getByText('Sample Person A, Sample Person B')).toBeHidden()

  await page.emulateMedia({ media: 'print' })
  await expect(row.getByText('Sample Person A, Sample Person B')).toBeVisible()
  await expect(row.getByRole('button', { name: /^Duplicate/ })).toBeHidden()
  expect(await printed(page)).toEqual(A4_LANDSCAPE)
  expect(problems).toEqual([])
})

test('a long print header stays on one line, so the Year still prints on one page (R5V fix)', async ({ page }) => {
  const problems = watchProblems(page)
  const hide = 'concert,sport,festival,holiday,conference,cruise,tourism_peak,hrc_promo,training,low,tbc,placeholder'
  await page.goto(`/?sample&hide=${hide}&q=${encodeURIComponent('Sample long search '.repeat(12))}`)
  expect(await printed(page)).toEqual(A4_LANDSCAPE)
  expect(problems).toEqual([])
})
