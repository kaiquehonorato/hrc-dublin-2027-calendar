import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { draftFromEvent, newEventDraft } from '../domain/eventForm'
import type { CalendarEvent } from '../domain/types'
import { EventDrawer } from './EventDrawer'

const SHOW: CalendarEvent = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Sample: Show',
  start_date: '2027-03-10',
  end_date: '2027-03-12',
  category: 'concert',
  impact: 'medium',
  status: 'tbc',
}

function renderDrawer(overrides: Partial<Parameters<typeof EventDrawer>[0]> = {}) {
  const props = {
    heading: 'Edit event',
    initial: draftFromEvent(SHOW),
    base: SHOW,
    onSave: vi.fn(),
    onDelete: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  }
  const view = render(<EventDrawer {...props} />)
  return { ...props, rerender: (next: Partial<typeof props>) => view.rerender(<EventDrawer {...props} {...next} />) }
}

describe('EventDrawer', () => {
  it('opens as a dialog named by its heading, with the title field focused', () => {
    renderDrawer()
    expect(screen.getByRole('dialog', { name: 'Edit event' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveFocus()
  })

  it('saves the changed event', () => {
    const props = renderDrawer()
    fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), { target: { value: 'Sample: Gig' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(props.onSave).toHaveBeenCalledWith({ ...SHOW, title: 'Sample: Gig' }, { ...draftFromEvent(SHOW), title: 'Sample: Gig' })
  })

  it('keeps the length when the start date changes', () => {
    renderDrawer()
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2027-03-20' } })
    expect(screen.getByLabelText('End date')).toHaveValue('2027-03-22')
  })

  it('shows the errors and does not save an invalid form', () => {
    const props = renderDrawer({ initial: newEventDraft('2027-03-10', 'future'), base: { id: SHOW.id } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(props.onSave).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Check Title.')
    const title = screen.getByRole('textbox', { name: 'Title' })
    expect(title).toHaveAttribute('aria-invalid', 'true')
    expect(title).toHaveAccessibleDescription('Required')
  })

  it('closes with Cancel and with Esc', () => {
    const props = renderDrawer()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(props.onClose).toHaveBeenCalledTimes(1)
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(props.onClose).toHaveBeenCalledTimes(2)
  })

  it('offers Delete only for an existing event', () => {
    const props = renderDrawer()
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(props.onDelete).toHaveBeenCalledTimes(1)
  })

  it('has no Delete button for a new event', () => {
    renderDrawer({ heading: 'New event', onDelete: undefined })
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
  })

  it('shows a conflict over the form, with the draft it brings, and keeps the drawer open (Phase 8)', () => {
    const props = renderDrawer()
    fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), { target: { value: 'Sample: Typed' } })
    const draft = { ...draftFromEvent(SHOW), title: 'Sample: Typed', impact: 'low' as const }
    props.rerender({ conflict: { message: 'Not saved: someone else changed Sample: Show while it was open.', draft } })
    expect(screen.getByRole('alert')).toHaveTextContent('Not saved: someone else changed Sample: Show while it was open.')
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('Sample: Typed')
    expect(screen.getByRole('combobox', { name: 'Impact' })).toHaveValue('low')
    expect(screen.getByRole('dialog', { name: 'Edit event' })).toBeInTheDocument()
  })
})
