import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Gap } from '../domain/gaps'
import type { CalendarEvent } from '../domain/types'
import { Dashboard } from './Dashboard'

function makeEvent(overrides: Partial<CalendarEvent> & { id: string }): CalendarEvent {
  return {
    title: 'Sample: Event',
    start_date: '2027-03-02',
    end_date: '2027-03-02',
    category: 'concert',
    impact: 'medium',
    status: 'confirmed',
    source_url: 'https://example.com/sample',
    ...overrides,
  }
}

function renderDashboard(overrides: Partial<Parameters<typeof Dashboard>[0]> = {}) {
  const props = {
    events: [] as CalendarEvent[],
    isFiltering: false,
    gaps: [] as Gap[],
    gapMinDays: 5,
    quietWeekends: [] as string[],
    onGapMinDaysChange: vi.fn(),
    onOpenWeek: vi.fn(),
    onAddFuture: vi.fn(),
    ...overrides,
  }
  render(<Dashboard {...props} />)
  return props
}

/** The number under a tile's label, e.g. "Peak days" -> "1". The tiles come first in the page. */
function tileValue(label: string): string | null {
  return screen.getAllByText(label)[0]?.nextElementSibling?.textContent ?? null
}

describe('Dashboard', () => {
  it('shows the tile numbers for a small known list', () => {
    renderDashboard({
      events: [
        makeEvent({ id: 'a', impact: 'peak', start_date: '2027-03-02', end_date: '2027-03-02' }),
        makeEvent({ id: 'b', impact: 'high', status: 'tbc', start_date: '2027-06-10', end_date: '2027-06-10' }),
      ],
    })
    expect(tileValue('Events')).toBe('2')
    expect(tileValue('Peak days')).toBe('1')
    expect(tileValue('High days')).toBe('1')
    expect(screen.getByText('1 confirmed · 1 TBC')).toBeInTheDocument()
  })

  it('shows the filtering note only when filters are on', () => {
    const { unmount } = render(
      <Dashboard
        events={[]}
        isFiltering={false}
        gaps={[]}
        gapMinDays={5}
        quietWeekends={[]}
        onGapMinDaysChange={vi.fn()}
        onOpenWeek={vi.fn()}
        onAddFuture={vi.fn()}
      />,
    )
    expect(screen.queryByText(/Stats use the current filters/)).not.toBeInTheDocument()
    unmount()
    renderDashboard({ isFiltering: true })
    expect(screen.getByText(/Stats use the current filters/)).toBeInTheDocument()
  })

  it('describes a gap with its dates, length and quiet weekends', () => {
    const gap: Gap = { start: '2027-03-11', end: '2027-03-13', days: 3, weekends: 1, planned: [] }
    renderDashboard({ gaps: [gap] })
    expect(screen.getByText('11 to 13 March · 3 days · 1 quiet weekend')).toBeInTheDocument()
  })

  it('passes the chosen minimum quiet days', () => {
    const props = renderDashboard()
    fireEvent.change(screen.getByRole('combobox', { name: 'Minimum quiet days' }), { target: { value: '7' } })
    expect(props.onGapMinDaysChange).toHaveBeenCalledWith(7)
  })

  it('opens the week of a gap start', () => {
    const gap: Gap = { start: '2027-03-11', end: '2027-03-13', days: 3, weekends: 1, planned: [] }
    const props = renderDashboard({ gaps: [gap] })
    fireEvent.click(screen.getByRole('button', { name: 'Open week of the opportunity from Thursday 11 March' }))
    expect(props.onOpenWeek).toHaveBeenCalledWith('2027-03-11')
  })

  it('adds a future event in a gap', () => {
    const gap: Gap = { start: '2027-03-11', end: '2027-03-13', days: 3, weekends: 1, planned: [] }
    const props = renderDashboard({ gaps: [gap] })
    fireEvent.click(screen.getByRole('button', { name: 'Add future event in the opportunity from Thursday 11 March' }))
    expect(props.onAddFuture).toHaveBeenCalledWith('2027-03-11')
  })

  it('gives every Open week button a unique name that starts with its visible text (R4 fix)', () => {
    // The gap and the quiet weekend both start on Friday 1 January.
    const gap: Gap = { start: '2027-01-01', end: '2027-01-08', days: 8, weekends: 1, planned: [] }
    renderDashboard({
      events: [makeEvent({ id: 'a', impact: 'peak', start_date: '2027-01-01', end_date: '2027-01-01' })],
      gaps: [gap],
      quietWeekends: ['2027-01-01'],
    })
    const names = screen.getAllByRole('button', { name: /^Open week/ }).map((button) => button.getAttribute('aria-label'))
    expect(names).toEqual([
      'Open week of Friday 1 January',
      'Open week of the opportunity from Friday 1 January',
      'Open week of the quiet weekend from Friday 1 January',
    ])
    expect(screen.getAllByText('Open week')).toHaveLength(3)
  })
})
