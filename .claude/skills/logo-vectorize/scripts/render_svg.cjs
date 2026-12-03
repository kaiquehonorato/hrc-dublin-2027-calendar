// Render an SVG to a PNG of any width with the project's Playwright Chromium.
// Usage: node .claude/skills/logo-vectorize/scripts/render_svg.cjs IN.svg OUT.png WIDTH [BACKGROUND]
//   BACKGROUND is any CSS colour; default transparent.
// Set PW_CHROMIUM_PATH (e.g. /opt/pw-browsers/chromium) if the bundled browser is missing.
const fs = require('node:fs')
const { chromium } = require('@playwright/test')

async function main() {
  const [input, output, widthArg, background = 'transparent'] = process.argv.slice(2)
  const width = Number(widthArg)
  if (!input || !output || !Number.isInteger(width) || width <= 0) {
    console.error('usage: render_svg.cjs IN.svg OUT.png WIDTH [BACKGROUND]')
    process.exit(2)
  }
  const svg = fs.readFileSync(input, 'utf8').replace(/<\?xml[^>]*>/, '')
  const viewBox = /viewBox="([\d.\s-]+)"/.exec(svg)
  if (!viewBox) throw new Error('SVG has no viewBox')
  const [, , vw, vh] = viewBox[1].trim().split(/\s+/).map(Number)
  const height = Math.round((width * vh) / vw)
  const sized = svg.replace(/<svg([^>]*?)\swidth="[^"]*"\s+height="[^"]*"/, '<svg$1').replace('<svg', `<svg width="${width}" height="${height}"`)

  const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {})
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  await page.setContent(`<html><body style="margin:0;background:${background}">${sized}</body></html>`)
  await page.screenshot({ path: output, omitBackground: background === 'transparent' })
  await browser.close()
  console.log(`wrote ${output} (${width}x${height})`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
