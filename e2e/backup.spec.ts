import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('the Dashboard exports a backup and imports it back after a change (sample data)', async ({ page }) => {
  await page.goto('/?sample&view=dashboard')
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export backup' }).click()
  const download = await downloading
  expect(download.suggestedFilename()).toMatch(/^hrc-dublin-2027-backup-\d{4}-\d{2}-\d{2}\.json$/)
  const backup = JSON.parse(await readFile(await download.path(), 'utf8'))
  expect(backup).toMatchObject({ app: 'hrc-dublin-2027-calendar', format: 1 })
  expect(backup.events).toHaveLength(25)

  // The same file with one event renamed: one changed row, the rest unchanged.
  const arena = backup.events.find((event: { title: string }) => event.title === 'Sample: Arena concert')
  arena.title = 'Sample: Arena gig'
  await page.getByLabel('Backup file').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  })
  const rows = backup.events.length + backup.trainings.length
  await expect(page.getByText(`This file: 0 new, 1 changed, ${rows - 1} unchanged.`)).toBeVisible()
  await page.getByRole('button', { name: 'Import 1 row' }).click()
  await expect(page.getByText('Imported 0 new and 1 changed rows.')).toBeVisible()
  await expect(page.getByText('Imported 1 row. Undo starts again from here.')).toBeVisible()

  await page.getByRole('button', { name: /^Year$/ }).click()
  await expect(page.getByText('Sample: Arena gig · TBC')).toBeVisible()
})

test('?backup opens a file in this tab, without the sample badge, and prints it as the A1 poster (Phase 7)', async ({ page }) => {
  // A sample file, as every test uses: what counts is that it comes from a file, not the bundle.
  await page.goto('/?backup')
  await page.getByLabel('Backup file').setInputFiles('data/sample-events-2027.json')
  await expect(page.getByTestId('year-poster')).toBeVisible()
  await expect(page.getByText('Sample: Arena concert · TBC')).toBeVisible()
  await expect(page.getByText('SAMPLE DATA · not real events')).toBeHidden()
  await expect(page.getByText(/This is a backup file: edits stay in this browser tab/)).toBeVisible()
  // playwright.config.ts builds with a fixed site address, so the QR code is there.
  await expect(page.getByRole('img', { name: 'QR code for https://hrc-dublin-2027.example.com/' })).toBeVisible()
  await page.getByRole('combobox', { name: 'Paper' }).selectOption('A1')
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1')
  expect(/\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/.exec(pdf)?.slice(1).map((points) => Math.round((Number(points) * 25.4) / 72))).toEqual([
    841, 594,
  ])
})

test('a reload of an opened backup asks for the file again, in the same view, and never shows the login (Phase 8 fix)', async ({ page }) => {
  await page.goto('/?backup')
  await page.getByLabel('Backup file').setInputFiles('data/sample-events-2027.json')
  await page.getByRole('button', { name: /^Month$/ }).click()
  await expect(page).toHaveURL(/\?backup&view=month$/)
  await page.reload()
  await page.getByLabel('Backup file').setInputFiles('data/sample-events-2027.json')
  await expect(page.getByRole('heading', { level: 1, name: 'January 2027' })).toBeVisible()
})
