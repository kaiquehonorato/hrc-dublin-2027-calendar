import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Gap } from '../domain/gaps'
import type { CalendarEvent, Training } from '../domain/types'
import { MonthView } from './MonthView'

function makeTraining(overrides: Partial<Training> & { id: string }): Training {
  return {
    title: 'Sample: Briefing',
    department: 'FOH',
    trainer: 'Sample Trainer',
    date: '2027-03-10',
    start_time: '10:00',
    end_time: '11:00',
    attendees: [],
    mandatory: false,
    status: 'planned',
    ...overrides,
  }
}

function makeEvent(overrides: Partial<CalendarEvent> & { id: string }): CalendarEvent {
  return {
    title: 'Sample: Event',
    start_date: '2027-03-10',
    end_date: '2027-03-10',
    category: 'concert',
    impact: 'medium',
    status: 'confirmed',
    source_url: 'https://example.com/sample',
    ...overrides,
  }
}

function renderMonth(overrides: Partial<Parameters<typeof MonthView>[0]> = {}) {
  const props = {
    month: 2,
    events: [] as CalendarEvent[],
    trainings: [] as Training[],
    gaps: [] as Gap[],
    gapMinDays: 5,
    clashes: new Map<string, 'high' | 'peak'>(),
    onMonthChange: vi.fn(),
    onOpenWeek: vi.fn(),
    onOpenEvent: vi.fn(),
    onOpenTraining: vi.fn(),
    ...overrides,
  }
  render(<MonthView {...props} />)
  return props
}

describe('MonthView', () => {
  it('shows the month heading', () => {
    renderMonth()
    expect(screen.getByRole('heading', { level: 1, name: 'March 2027' })).toBeInTheDocument()
  })

  it('shows four event chips and a "+1 more" line for five events on one day', () => {
    const events = ['A', 'B', 'C', 'D', 'E'].map((letter, index) =>
      makeEvent({ id: `e${index}`, title: `Sample: ${letter}`, impact: 'high' }),
    )
    renderMonth({ events })
    const list = screen.getByRole('list', { name: 'Events' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(4)
    expect(screen.getByText('+1 more')).toBeInTheDocument()
  })

  it('disables Previous at January and Next at December', () => {
    const { unmount } = render(
      <MonthView
        month={0}
        events={[]}
        trainings={[]}
        gaps={[]}
        gapMinDays={5}
        clashes={new Map()}
        onMonthChange={vi.fn()}
        onOpenWeek={vi.fn()}
        onOpenEvent={vi.fn()}
        onOpenTraining={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeDisabled()
    unmount()
    render(
      <MonthView
        month={11}
        events={[]}
        trainings={[]}
        gaps={[]}
        gapMinDays={5}
        clashes={new Map()}
        onMonthChange={vi.fn()}
        onOpenWeek={vi.fn()}
        onOpenEvent={vi.fn()}
        onOpenTraining={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled()
  })

  it('opens the week of the clicked day', () => {
    const props = renderMonth()
    fireEvent.click(screen.getByRole('button', { name: 'Open week of Wednesday 17 March' }))
    expect(props.onOpenWeek).toHaveBeenCalledWith('2027-03-17')
  })

  it('marks a training on a busy day as a clash and opens it', () => {
    const training = makeTraining({ id: 'b', date: '2027-03-10' })
    const props = renderMonth({ trainings: [training], clashes: new Map([['b', 'peak']]) })
    expect(screen.getByText('! 10:00 Sample: Briefing')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Sample: Briefing, FOH, 10:00 to 11:00, 10 March, clash: Peak day/ }))
    expect(props.onOpenTraining).toHaveBeenCalledWith('b')
  })

  it('opens an event from its chip', () => {
    const props = renderMonth({ events: [makeEvent({ id: 'a', title: 'Sample: Gig' })] })
    fireEvent.click(screen.getByRole('button', { name: 'Sample: Gig, 10 March, medium impact, confirmed' }))
    expect(props.onOpenEvent).toHaveBeenCalledWith('a')
  })

  it('marks each day of a seven-day gap as an opportunity', () => {
    const gap: Gap = { start: '2027-03-01', end: '2027-03-07', days: 7, weekends: 1, planned: [] }
    renderMonth({ gaps: [gap] })
    expect(screen.getAllByText('Opportunity')).toHaveLength(7)
  })
})
