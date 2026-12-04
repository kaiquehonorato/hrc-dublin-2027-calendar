import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { CalendarEvent, Training } from '../domain/types'
import { WeekView } from './WeekView'

function makeEvent(overrides: Partial<CalendarEvent> & { id: string }): CalendarEvent {
  return {
    title: 'Sample: Event',
    start_date: '2027-03-16',
    end_date: '2027-03-16',
    category: 'sport',
    impact: 'high',
    status: 'confirmed',
    source_url: 'https://example.com/sample',
    ...overrides,
  }
}

function renderWeek(overrides: Partial<Parameters<typeof WeekView>[0]> = {}) {
  const props = {
    weekStart: '2027-03-15',
    events: [] as CalendarEvent[],
    trainings: [] as Training[],
    gaps: [],
    clashes: new Map<string, 'high' | 'peak'>(),
    onWeekChange: vi.fn(),
    onOpenDay: vi.fn(),
    onOpenEvent: vi.fn(),
    onOpenTraining: vi.fn(),
    ...overrides,
  }
  render(<WeekView {...props} />)
  return props
}

describe('WeekView', () => {
  it('shows the week heading', () => {
    renderWeek()
    expect(screen.getByRole('heading', { level: 1, name: 'Week of 15 March 2027' })).toBeInTheDocument()
  })

  it('opens the Day view from a day heading', () => {
    const props = renderWeek()
    fireEvent.click(screen.getByRole('button', { name: 'Wed 17 Mar' }))
    expect(props.onOpenDay).toHaveBeenCalledWith('2027-03-17')
  })

  it('shows an event card with its venue, TBC badge and source link', () => {
    renderWeek({
      events: [
        makeEvent({
          id: 'a',
          title: 'Sample: Match',
          venue: 'Aviva Stadium',
          status: 'tbc',
          source_url: 'https://example.com/match',
          expected_attendance: 13000,
        }),
      ],
    })
    expect(screen.getByRole('heading', { level: 3, name: 'Sample: Match' })).toBeInTheDocument()
    expect(screen.getByText('Aviva Stadium · Sport')).toBeInTheDocument()
    expect(screen.getByText('TBC')).toBeInTheDocument()
    expect(screen.getByText('~13,000 people')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: /Source/ })
    expect(link).toHaveAttribute('href', 'https://example.com/match')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('opens an event from the button in its card heading', () => {
    const props = renderWeek({ events: [makeEvent({ id: 'a', title: 'Sample: Match' })] })
    fireEvent.click(screen.getByRole('button', { name: 'Edit Sample: Match' }))
    expect(props.onOpenEvent).toHaveBeenCalledWith('a')
  })

  it('marks the days outside 2027 and disables Previous week at the first week', () => {
    renderWeek({ weekStart: '2026-12-28' })
    expect(screen.getAllByText('Outside 2027')).toHaveLength(4)
    expect(screen.getByRole('button', { name: 'Previous week' })).toBeDisabled()
  })

  it('shows a training with its time range', () => {
    renderWeek({
      trainings: [
        {
          id: 't1',
          title: 'Allergen refresher',
          department: 'FOH',
          trainer: 'Sample trainer',
          date: '2027-03-17',
          start_time: '10:00',
          end_time: '11:30',
          attendees: [],
          mandatory: false,
          status: 'planned',
        },
      ],
    })
    expect(screen.getByText('10:00 to 11:30 · Allergen refresher · FOH')).toBeInTheDocument()
  })

  it('marks a training on a busy day as a clash and opens it', () => {
    const training: Training = {
      id: 'c',
      title: 'Sample: Allergen refresher',
      department: 'FOH',
      trainer: 'Sample Trainer',
      date: '2027-03-16',
      start_time: '10:00',
      end_time: '11:30',
      attendees: [],
      mandatory: false,
      status: 'planned',
    }
    const props = renderWeek({ trainings: [training], clashes: new Map([['c', 'high']]) })
    expect(screen.getByText('! 10:00 to 11:30 · Sample: Allergen refresher · FOH')).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', { name: /Sample: Allergen refresher, FOH, 10:00 to 11:30, 16 March, clash: High day/ }),
    )
    expect(props.onOpenTraining).toHaveBeenCalledWith('c')
  })
})
