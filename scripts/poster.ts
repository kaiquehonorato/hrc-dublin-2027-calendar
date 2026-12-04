/*
 * npm run poster [-- <file>] (Phase 7): the A1 poster as a vector PDF, for a
 * print shop. It opens the built page at ?backup, picks the file, chooses the
 * A1 paper and prints, as a person would with "Save as PDF". The file is a
 * backup from the Dashboard (Export backup) or a research file; without one,
 * data/events-2027.json. `npm run poster` builds first.
 *
 * Writes poster/hrc-dublin-2027-A1.pdf (gitignored). Set PW_CHROMIUM_PATH to
 * use a browser that is already installed, as for the e2e tests.
 */
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { preview } from 'vite'

const PORT = 4175
const source = resolve(process.argv[2] ?? 'data/events-2027.json')
const output = resolve('poster/hrc-dublin-2027-A1.pdf')

const server = await preview({ preview: { port: PORT, strictPort: true }, logLevel: 'warn' })
const executablePath = process.env.PW_CHROMIUM_PATH
const browser = await chromium.launch(executablePath ? { executablePath } : {})
try {
  const page = await browser.newPage()
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  await page.goto(`http://localhost:${PORT}/?backup`)
  await page.getByLabel('Backup file').setInputFiles(source)
  await page.getByTestId('year-poster').waitFor()
  const skipped = page.getByText(/rows? skipped$/)
  if (await skipped.isVisible()) console.warn(`Warning: ${await skipped.innerText()} (open ?backup in a browser to see which).`)
  await page.getByRole('combobox', { name: 'Paper' }).selectOption('A1')
  await page.evaluate(() => document.fonts.ready)
  await mkdir(dirname(output), { recursive: true })
  // Print media and the page's own @page size (A1 landscape), as "Save as PDF" makes it.
  await page.pdf({ path: output, preferCSSPageSize: true, printBackground: true })
  if (problems.length > 0) throw new Error(`The page reported errors: ${problems.join('; ')}`)
  console.log(`Poster from ${source}\nWrote ${output}`)
} finally {
  await browser.close()
  await new Promise<void>((done, fail) => server.httpServer.close((error) => (error ? fail(error) : done())))
}
