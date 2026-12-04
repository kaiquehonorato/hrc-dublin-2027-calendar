import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { loadSampleData } from '../data/loadData'
import { trainingClashes } from '../domain/training'
import type { Department } from '../domain/types'
import { TrainingView } from './TrainingView'

const data = loadSampleData()
const BRIEFING = data.trainings.find((training) => training.title === 'Sample: Management briefing')
if (!BRIEFING) throw new Error('sample data has no Management briefing')
const CLASHES = trainingClashes(data.events, data.trainings)

function renderView(overrides: Partial<Parameters<typeof TrainingView>[0]> = {}) {
  const props = {
    month: 5,
    events: data.events,
    trainings: data.trainings,
    clashes: CLASHES,
    department: null as Department | null,
    onMonthChange: vi.fn(),
    onDepartmentChange: vi.fn(),
    onOpenTraining: vi.fn(),
    onAddTraining: vi.fn(),
    onDuplicateTraining: vi.fn(),
    ...overrides,
  }
  render(<TrainingView {...props} />)
  return props
}

describe('TrainingView', () => {
  it('shows the month heading', () => {
    renderView()
    expect(screen.getByRole('heading', { level: 1, name: 'Training · June 2027' })).toBeInTheDocument()
  })

  it('opens a planner session from its chip, which names its clash', () => {
    const props = renderView()
    const chip = screen.getByRole('button', {
      name: 'Sample: Management briefing, Management, 09:00 to 10:00, 12 June, clash: Peak day',
    })
    fireEvent.click(chip)
    expect(props.onOpenTraining).toHaveBeenCalledWith(BRIEFING.id)
  })

  it('shows the busy strip: Peak on 12 to 14 June and Low once', () => {
    renderView()
    const busy = within(screen.getByRole('row', { name: /^Busy/ }))
    expect(busy.getAllByText('Peak')).toHaveLength(3)
    expect(busy.getAllByText('Low')).toHaveLength(1)
  })

  it('changes the department filter from its chips', () => {
    const props = renderView()
    fireEvent.click(screen.getByRole('button', { name: 'Bar' }))
    expect(props.onDepartmentChange).toHaveBeenCalledWith('Bar')
  })

  it('shows only the chosen department and the All row', () => {
    renderView({ department: 'Bar' })
    const rowHeaders = screen.getAllByRole('rowheader').map((header) => header.textContent)
    expect(rowHeaders).toEqual(['Busy', 'Bar', 'All'])
  })

  it('duplicates a session from the list', () => {
    const props = renderView()
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate Sample: Management briefing, Saturday 12 June' }))
    expect(props.onDuplicateTraining).toHaveBeenCalledWith(BRIEFING.id)
  })

  it('adds a session on the first of the month', () => {
    const props = renderView()
    fireEvent.click(screen.getByRole('button', { name: 'Add training' }))
    expect(props.onAddTraining).toHaveBeenCalledWith('2027-06-01', undefined)
  })

  it('says so when a month has no training', () => {
    renderView({ month: 1 })
    expect(screen.getByText('No training in February 2027.')).toBeInTheDocument()
  })
})
