import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { BackupFile } from './BackupFile'
import { loadSampleData } from './data/loadData'

const choose = (text: string) =>
  fireEvent.change(screen.getByLabelText('Backup file'), { target: { files: [new File([text], 'backup.json')] } })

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
})
