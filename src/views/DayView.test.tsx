import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { loadSampleData } from '../data/loadData'
import { findGaps } from '../domain/gaps'
import { trainingClashes } from '../domain/training'
import { DayView } from './DayView'

const data = loadSampleData()
const CLASHES = trainingClashes(data.events, data.trainings)
const GAPS = findGaps(data.events, 5)

function renderDay(overrides: Partial<Parameters<typeof DayView>[0]> = {}) {
  const props = {
    day: '2027-06-12',
    events: data.events,
    trainings: data.trainings,
    trainingHidden: false,
    gaps: GAPS,
    gapMinDays: 5,
    clashes: CLASHES,
    onDayChange: vi.fn(),
    onOpenEvent: vi.fn(),
    onOpenTraining: vi.fn(),
    ...overrides,
  }
  render(<DayView {...props} />)
  return props
}

describe('DayView', () => {
  it('names the day and how busy it is', () => {
    renderDay()
    expect(screen.getByRole('heading', { level: 1, name: 'Saturday 12 June 2027' })).toBeInTheDocument()
    expect(screen.getByText('Busy level: Peak')).toBeInTheDocument()
  })

  it('shows each event with its details, and opens it for editing', () => {
    const props = renderDay()
    expect(screen.getByText('12 to 14 June · Sample Arena · Concert')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit Sample: Arena concert' }))
    expect(props.onOpenEvent).toHaveBeenCalledWith(expect.any(String))
  })

  it('shows each session with its clash and attendees, and opens it for editing', () => {
    const props = renderDay()
    expect(screen.getByText('09:00 to 10:00 · Management · Sample Trainer · Sample Office')).toBeInTheDocument()
    expect(screen.getByText('! Peak day: staff will be busy.')).toBeInTheDocument()
    expect(screen.getByText('Attendees (0 of 5): none yet')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit Sample: Management briefing' }))
    expect(props.onOpenTraining).toHaveBeenCalledWith(expect.any(String))
  })

  it('leaves the Training section out while Training is switched off', () => {
    renderDay({ trainings: [], trainingHidden: true })
    expect(screen.queryByRole('heading', { level: 2, name: 'Training' })).not.toBeInTheDocument()
  })

  it('says when a day is quiet, and that it is part of an opportunity', () => {
    renderDay({ day: '2027-06-02' })
    expect(screen.getByText('Busy level: no events')).toBeInTheDocument()
    expect(screen.getByText('No events on this day.')).toBeInTheDocument()
    expect(screen.getByText('No training on this day.')).toBeInTheDocument()
    expect(screen.getByText(/^Opportunity: part of a run of 83 days \(21 March to 11 June\)/)).toBeInTheDocument()
  })

  it('moves to the previous and the next day, but not out of 2027', () => {
    const props = renderDay()
    fireEvent.click(screen.getByRole('button', { name: 'Previous day' }))
    expect(props.onDayChange).toHaveBeenCalledWith('2027-06-11')
    fireEvent.click(screen.getByRole('button', { name: 'Next day' }))
    expect(props.onDayChange).toHaveBeenCalledWith('2027-06-13')
  })

  it('has no previous day on 1 January', () => {
    renderDay({ day: '2027-01-01' })
    expect(screen.getByRole('button', { name: 'Previous day' })).toBeDisabled()
  })

  it('has no next day on 31 December', () => {
    renderDay({ day: '2027-12-31' })
    expect(screen.getByRole('button', { name: 'Next day' })).toBeDisabled()
  })

  it('jumps to a day picked in the date field', () => {
    const props = renderDay()
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: '2027-09-25' } })
    expect(props.onDayChange).toHaveBeenCalledWith('2027-09-25')
  })

  it('waits while a year is typed digit by digit, and puts the day back on leaving the field (R5V fix)', () => {
    const props = renderDay()
    const field = screen.getByLabelText('Day')
    // Chrome reports each digit of the year as it is typed.
    for (const value of ['0002-09-25', '0020-09-25', '0202-09-25', '2028-09-25']) {
      fireEvent.change(field, { target: { value } })
      expect(field).toHaveValue(value)
    }
    expect(props.onDayChange).not.toHaveBeenCalled()
    fireEvent.blur(field)
    expect(field).toHaveValue('2027-06-12')
  })
})
