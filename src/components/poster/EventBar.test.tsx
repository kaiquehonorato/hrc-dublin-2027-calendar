import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Bar } from '../../domain/poster'
import type { CalendarEvent } from '../../domain/types'
import { EventBar } from './EventBar'

const FESTIVAL: CalendarEvent = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Sample: Long festival',
  start_date: '2027-09-03',
  end_date: '2027-09-20',
  category: 'festival',
  impact: 'high',
  status: 'tbc',
}

const piece = (isFirstSegment: boolean): Bar => ({
  event: FESTIVAL,
  startColumn: isFirstSegment ? 3 : 13,
  endColumn: isFirstSegment ? 11 : 20,
  labelEndColumn: isFirstSegment ? 11 : 20,
  lane: 0,
  continuesBefore: !isFirstSegment,
  continuesAfter: isFirstSegment,
  isFirstSegment,
})

describe('EventBar', () => {
  it('lets the later piece of a split bar be clicked but never tabbed to, and hides it from screen readers (R5 note)', () => {
    const { container } = render(
      <ul>
        <EventBar bar={piece(true)} month={8} onOpenEvent={vi.fn()} />
        <EventBar bar={piece(false)} month={8} onOpenEvent={vi.fn()} />
      </ul>,
    )
    const [first, later] = Array.from(container.querySelectorAll('li'))
    expect(first).not.toHaveAttribute('aria-hidden')
    expect(later).toHaveAttribute('aria-hidden', 'true')
    expect(later!.querySelector('button')).toHaveAttribute('tabindex', '-1')
    // Only the first piece is a named button for screen readers and the Tab key.
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })
})
