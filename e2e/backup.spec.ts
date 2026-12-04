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
