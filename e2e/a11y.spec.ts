import { expect, test, type Page } from '@playwright/test'

/*
 * Accessibility basics on every screen (Phase 8 hardening):
 * - every button, link and form field has a name a screen reader can say;
 * - every image has alt text;
 * - nothing hidden from screen readers (aria-hidden) can take keyboard focus.
 *   (The later pieces of a poster bar split around a full day are the R5 case;
 *   the sample has none, so EventBar.test.tsx covers them.)
 * Colour contrast has its own test (contrast.spec.ts).
 */

async function problems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = []
    const describe = (element: Element) =>
      `<${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}> ${(element.textContent ?? '').trim().slice(0, 40)}`
    const textOf = (id: string) => document.getElementById(id)?.textContent?.trim() ?? ''
    const nameOf = (element: HTMLElement): string => {
      const labelledBy = element.getAttribute('aria-labelledby')
      if (labelledBy) return labelledBy.split(/\s+/).map(textOf).join(' ').trim()
      const label = element.getAttribute('aria-label')?.trim()
      if (label) return label
      if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement) {
        const fromLabels = Array.from(element.labels ?? [])
          .map((item) => item.textContent?.trim() ?? '')
          .join(' ')
          .trim()
        if (fromLabels) return fromLabels
        if (element instanceof HTMLInputElement && ['submit', 'button'].includes(element.type)) return element.value
      }
      const inner = (element.innerText || element.textContent || '').trim()
      return inner || element.getAttribute('title')?.trim() || ''
    }

    for (const element of Array.from(document.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [role="button"]'))) {
      if (element.closest('[aria-hidden="true"]') || (element instanceof HTMLInputElement && element.type === 'hidden')) continue
      if (!nameOf(element)) found.push(`no name: ${describe(element)}`)
    }
    for (const image of Array.from(document.querySelectorAll('img'))) {
      if (!image.hasAttribute('alt')) found.push(`no alt: ${image.getAttribute('src')}`)
    }
    for (const hidden of Array.from(document.querySelectorAll<HTMLElement>('[aria-hidden="true"]'))) {
      const focusable = [hidden, ...Array.from(hidden.querySelectorAll<HTMLElement>('*'))].filter(
        (element) => element.tabIndex >= 0 && !(element as HTMLButtonElement).disabled && element.matches('button, a[href], input, select, textarea, [tabindex]'),
      )
      for (const element of focusable) found.push(`focusable inside aria-hidden: ${describe(element)}`)
    }
    return found
  })
}

const SCREENS = [
  '/?sample',
  '/?sample&view=month&month=6',
  '/?sample&view=week&week=2027-06-07',
  '/?sample&view=day&day=2027-06-12',
  '/?sample&view=training&month=7',
  '/?sample&view=dashboard',
  '/',
  '/?backup',
]

test('every control has a name, every image has alt text, and nothing hidden takes focus (Phase 8)', async ({ page }) => {
  const report: string[] = []
  for (const url of SCREENS) {
    await page.goto(url)
    await page.waitForLoadState('networkidle')
    for (const problem of await problems(page)) report.push(`${url}: ${problem}`)
  }
  await page.goto('/?sample&view=training&month=7')
  await page.getByRole('button', { name: 'Add training' }).click()
  for (const problem of await problems(page)) report.push(`training drawer: ${problem}`)
  expect(report).toEqual([])
})
