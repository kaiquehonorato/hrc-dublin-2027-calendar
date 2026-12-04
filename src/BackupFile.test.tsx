import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { BackupFile } from './BackupFile'
import { loadSampleData } from './data/loadData'

const choose = (text: string) => pick(new File([text], 'backup.json'))
const pick = (file: File) => fireEvent.change(screen.getByLabelText('Backup file'), { target: { files: [file] } })

describe('BackupFile', () => {
  beforeEach(() => window.history.replaceState(null, '', '/?backup'))

  it('opens the calendar with the rows of the chosen file, not the sample badge', async () => {
    const { events } = loadSampleData()
    render(<BackupFile />)
    choose(JSON.stringify(events))
    expect(await screen.findByTestId('year-poster')).toBeInTheDocument()
    expect(screen.queryByText('SAMPLE DATA · not real events')).not.toBeInTheDocument()
    expect(screen.getByText(/This is a backup file: edits stay in this browser tab/)).toBeInTheDocument()
  })

  it('says when the file is not a backup', async () => {
    render(<BackupFile />)
    choose('not json')
    expect(await screen.findByRole('alert')).toHaveTextContent('This file is not JSON.')
  })

  it('gives the file field a fresh input after each choice, so the same file can be picked again (Phase 8 fix)', async () => {
    render(<BackupFile />)
    const first = screen.getByLabelText('Backup file')
    choose('not json')
    await screen.findByRole('alert')
    expect(screen.getByLabelText('Backup file')).not.toBe(first)
  })

  it('says when the file cannot be read (Phase 8 fix)', async () => {
    render(<BackupFile />)
    const gone = new File(['{}'], 'moved.json')
    gone.text = () => Promise.reject(new Error('The file was moved.'))
    pick(gone)
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't read moved.json: The file was moved.")
  })
})
