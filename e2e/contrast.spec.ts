import { expect, test, type Page } from '@playwright/test'

/*
 * Readable in both modes (white mode decision, Phase 8): every text on screen
 * reaches WCAG AA against what is behind it, 4.5:1, or 3:1 for large text
 * (24 px, or 18.66 px bold). Disabled controls are exempt, as WCAG allows.
 *
 * The page measures itself: each text's colour, with the opacity of the
 * element and its parents, over the backgrounds behind it, found from the
 * elements under the text's centre. A canvas turns any CSS colour (oklab,
 * color-mix) into sRGB.
 */

interface Failure {
  text: string
  ratio: number
  needed: number
  color: string
  background: string
}

/** Texts under `root` (a CSS selector) that miss AA. */
async function lowContrast(page: Page, root = 'body'): Promise<Failure[]> {
  return page.evaluate((rootSelector) => {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const context = canvas.getContext('2d', { willReadFrequently: true })!
    /** Any CSS colour as [r, g, b, a], with a from 0 to 1. */
    const rgba = (css: string): [number, number, number, number] => {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = '#000'
      context.fillStyle = css
      context.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
      return [r!, g!, b!, a! / 255]
    }
    const over = (top: [number, number, number, number], below: [number, number, number]): [number, number, number] => [
      top[0] * top[3] + below[0] * (1 - top[3]),
      top[1] * top[3] + below[1] * (1 - top[3]),
      top[2] * top[3] + below[2] * (1 - top[3]),
    ]
    const luminance = ([r, g, b]: [number, number, number]) => {
      const channel = (value: number) => {
        const c = value / 255
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
    }
    const opacity = (element: Element) => {
      let product = 1
      for (let node: Element | null = element; node; node = node.parentElement) product *= Number(getComputedStyle(node).opacity)
      return product
    }
    /** The colour behind a point: the backgrounds of the elements there, painted from the bottom up. */
    const backdrop = (x: number, y: number, text: Element): [number, number, number] => {
      // Elements that ignore the pointer are still painted, so let every element take part while measuring.
      const stack = document.elementsFromPoint(x, y).filter((element) => element !== text && !text.contains(element))
      let color: [number, number, number] = rgba(getComputedStyle(document.documentElement).backgroundColor)[3] > 0
        ? (rgba(getComputedStyle(document.documentElement).backgroundColor).slice(0, 3) as [number, number, number])
        : [255, 255, 255]
      for (const element of stack.reverse()) {
        const fill = rgba(getComputedStyle(element).backgroundColor)
        if (fill[3] === 0) continue
        color = over([fill[0], fill[1], fill[2], fill[3] * opacity(element)], color)
      }
      // The text's own element can have a fill too (a chip, a button).
      const own = rgba(getComputedStyle(text).backgroundColor)
      if (own[3] > 0) color = over([own[0], own[1], own[2], own[3] * opacity(text)], color)
      return color
    }

    const style = document.createElement('style')
    style.textContent = '* { pointer-events: auto !important; }'
    document.head.append(style)
    const failures: Failure[] = []
    const seen = new Set<string>()
    /** Screen-reader-only text (Tailwind's sr-only) is never seen. */
    const hidden = (element: Element) => {
      for (let node: Element | null = element; node; node = node.parentElement) {
        if (getComputedStyle(node).clipPath === 'inset(50%)') return true
      }
      return false
    }
    /** The part of a box that is not clipped by an ancestor's overflow: a truncated label is read where it shows. */
    const visible = (rect: DOMRect, element: Element) => {
      let [left, top, right, bottom] = [rect.left, rect.top, rect.right, rect.bottom]
      for (let node: Element | null = element; node; node = node.parentElement) {
        if (getComputedStyle(node).overflow === 'visible') continue
        const clip = node.getBoundingClientRect()
        left = Math.max(left, clip.left)
        top = Math.max(top, clip.top)
        right = Math.min(right, clip.right)
        bottom = Math.min(bottom, clip.bottom)
      }
      return right - left > 1 && bottom - top > 1 ? { x: (left + right) / 2, y: (top + bottom) / 2 } : null
    }
    const walker = document.createTreeWalker(document.querySelector(rootSelector)!, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim() ?? ''
      const element = node.parentElement
      if (!text || !element) continue
      if (element.closest(':disabled, [aria-disabled="true"], option, script, style') || hidden(element)) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      const box = Array.from(range.getClientRects())
        .map((rect) => visible(rect, element))
        .find((point) => point !== null)
      if (!box) continue
      const computed = getComputedStyle(element)
      if (computed.visibility !== 'visible') continue
      const { x, y } = box
      if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) continue
      const background = backdrop(x, y, element)
      const fg = rgba(computed.color)
      const color = over([fg[0], fg[1], fg[2], fg[3] * opacity(element)], background)
      const [light, dark] = [luminance(color), luminance(background)].sort((a, b) => b - a)
      const ratio = (light! + 0.05) / (dark! + 0.05)
      const size = parseFloat(computed.fontSize)
      const large = size >= 24 || (size >= 18.66 && Number(computed.fontWeight) >= 700)
      const needed = large ? 3 : 4.5
      const key = `${text}|${computed.color}|${background.join(',')}`
      if (ratio < needed && !seen.has(key)) {
        seen.add(key)
        failures.push({
          text: text.slice(0, 60),
          ratio: Math.round(ratio * 100) / 100,
          needed,
          color: `rgb(${color.map(Math.round).join(', ')})`,
          background: `rgb(${background.map(Math.round).join(', ')})`,
        })
      }
    }
    style.remove()
    return failures
  }, root)
}

const SCREENS = [
  '/?sample',
  '/?sample&view=month&month=6',
  '/?sample&view=week&week=2027-06-07',
  '/?sample&view=day&day=2027-06-12',
  '/?sample&view=training&month=7',
  '/?sample&view=dashboard',
  '/?sample&view=month&month=6&hide=concert,low,tbc',
  '/',
  '/?backup',
]

for (const theme of ['black and gold', 'white mode'] as const) {
  test(`every text on screen reaches WCAG AA in ${theme} (Phase 8)`, async ({ page }) => {
    // Tall enough that the whole poster, a month and the dashboard are measured on screen.
    await page.setViewportSize({ width: 1600, height: 2400 })
    if (theme === 'white mode') await page.addInitScript(() => window.localStorage.setItem('hrc-dublin-2027.theme', 'light'))
    const report: string[] = []
    for (const url of SCREENS) {
      await page.goto(url)
      await page.evaluate(() => document.fonts.ready)
      for (const failure of await lowContrast(page)) {
        report.push(`${url}: "${failure.text}" ${failure.ratio}:1 (needs ${failure.needed}) ${failure.color} on ${failure.background}`)
      }
    }
    // The drawers: an event and a training session.
    await page.goto('/?sample&view=month&month=6')
    await page.getByRole('button', { name: /^Sample: Arena concert/ }).first().click()
    for (const failure of await lowContrast(page, 'dialog[open]')) report.push(`event drawer: "${failure.text}" ${failure.ratio}:1 ${failure.color} on ${failure.background}`)
    expect(report).toEqual([])
  })
}
