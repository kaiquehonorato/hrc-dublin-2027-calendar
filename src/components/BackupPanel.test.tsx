import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadSampleData } from '../data/loadData'
import type { ImportPlan } from '../domain/backup'
import { BackupPanel } from './BackupPanel'

const { events, trainings } = loadSampleData()
const first = events[0]!

function renderPanel(canImport = true) {
  // Writes what it was given, as the sample data does.
  const onImport = vi.fn(async (plan: ImportPlan) => plan)
  render(<BackupPanel events={events} trainings={trainings} canImport={canImport} onImport={onImport} />)
  return { onImport }
}

const choose = (text: string) =>
  fireEvent.change(screen.getByLabelText('Backup file'), {
    target: { files: [new File([text], 'backup.json', { type: 'application/json' })] },
  })

// jsdom has no createObjectURL; the export test sets one. Put back what was there, so no later test sees it (R6).
const { createObjectURL, revokeObjectURL } = URL

describe('BackupPanel', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    URL.createObjectURL = createObjectURL
    URL.revokeObjectURL = revokeObjectURL
  })

  it('exports every row as one dated JSON file', async () => {
    const createObjectURL = vi.fn((blob: Blob) => (void blob, 'blob:backup'))
    URL.createObjectURL = createObjectURL
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    renderPanel()
    fireEvent.click(screen.getByRole('button', { name: 'Export backup' }))
    const link = click.mock.contexts[0] as HTMLAnchorElement
    expect(link.download).toMatch(/^hrc-dublin-2027-backup-\d{4}-\d{2}-\d{2}\.json$/)
    const backup = JSON.parse(await createObjectURL.mock.calls[0]![0].text())
    expect(backup).toMatchObject({ app: 'hrc-dublin-2027-calendar', format: 1, events, trainings })
    expect(screen.getByText(`Exported ${events.length} events and ${trainings.length} training sessions.`)).toBeInTheDocument()
  })

  it('shows what a file would change, and imports only on the second click', async () => {
    const { onImport } = renderPanel()
    const newEvent = { ...first, id: '0b9f5f43-8d47-4c1e-9a43-5d0f7b1c2e3a', title: 'Sample: New gig' }
    choose(JSON.stringify([{ ...first, impact: 'low' }, newEvent, events[1], { title: 'no dates' }]))
    expect(await screen.findByText('This file: 1 new, 1 changed, 1 unchanged · 1 row skipped.')).toBeInTheDocument()
    expect(onImport).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Import 2 rows' }))
    expect(await screen.findByText('Imported 1 new and 1 changed rows.')).toBeInTheDocument()
    expect(onImport).toHaveBeenCalledWith(expect.objectContaining({ events: [{ ...first, impact: 'low' }, newEvent] }))
  })

  it('reports what was written, which the shared calendar plans again against the server (R6)', async () => {
    const { onImport } = renderPanel()
    onImport.mockImplementationOnce(async (plan) => ({ ...plan, added: 0, changed: 0, unchanged: 1, events: [] }))
    choose(JSON.stringify([{ ...first, impact: 'low' }]))
    fireEvent.click(await screen.findByRole('button', { name: 'Import 1 row' }))
    expect(await screen.findByText('Imported 0 new and 0 changed rows.')).toBeInTheDocument()
  })

  it('says rows saved before a failed import still show', async () => {
    const { onImport } = renderPanel()
    onImport.mockRejectedValueOnce(new Error('violates check constraint'))
    choose(JSON.stringify([{ ...first, impact: 'low' }]))
    fireEvent.click(await screen.findByRole('button', { name: 'Import 1 row' }))
    expect(
      await screen.findByText(
        'Import failed: violates check constraint. Nothing was lost; the calendar shows every row saved so far.',
      ),
    ).toBeInTheDocument()
  })

  it('says when a file is not a backup, and waits for saves before importing', async () => {
    renderPanel(false)
    choose('not json')
    expect(await screen.findByText('This file is not JSON.')).toBeInTheDocument()
    choose(JSON.stringify([{ ...first, impact: 'low' }]))
    expect(await screen.findByRole('button', { name: 'Import 1 row' })).toBeDisabled()
  })
})
