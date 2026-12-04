import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { NO_FILTERS } from '../domain/filters'
import { FilterBar } from './FilterBar'

describe('FilterBar', () => {
  it('starts with every switch on', () => {
    render(<FilterBar filters={NO_FILTERS} onChange={vi.fn()} shownCount={25} totalCount={25} />)
    const switches = screen.getAllByRole('switch')
    // 9 categories, Training, 4 impact levels, 3 statuses.
    expect(switches).toHaveLength(17)
    for (const item of switches) expect(item).toHaveAttribute('aria-checked', 'true')
  })

  it('reports a category switched off', () => {
    const onChange = vi.fn()
    render(<FilterBar filters={NO_FILTERS} onChange={onChange} shownCount={25} totalCount={25} />)
    fireEvent.click(screen.getByRole('switch', { name: 'Cruise' }))
    expect(onChange).toHaveBeenCalledWith({ ...NO_FILTERS, hiddenCategories: ['cruise'] })
  })

  it('switches a hidden status back on', () => {
    const onChange = vi.fn()
    const filters = { ...NO_FILTERS, hiddenStatuses: ['tbc' as const, 'placeholder' as const] }
    render(<FilterBar filters={filters} onChange={onChange} shownCount={10} totalCount={25} />)
    expect(screen.getByRole('switch', { name: 'TBC' })).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(screen.getByRole('switch', { name: 'TBC' }))
    expect(onChange).toHaveBeenCalledWith({ ...NO_FILTERS, hiddenStatuses: ['placeholder'] })
  })

  it('has a switch for Training', () => {
    const onChange = vi.fn()
    render(<FilterBar filters={NO_FILTERS} onChange={onChange} shownCount={25} totalCount={25} />)
    fireEvent.click(screen.getByRole('switch', { name: 'Training' }))
    expect(onChange).toHaveBeenCalledWith({ ...NO_FILTERS, hideTraining: true })
  })

  it('disables Show all while everything shows', () => {
    render(<FilterBar filters={NO_FILTERS} onChange={vi.fn()} shownCount={25} totalCount={25} />)
    expect(screen.getByRole('button', { name: 'Show all' })).toBeDisabled()
  })

  it('turns every switch back on and clears the search with Show all', () => {
    const onChange = vi.fn()
    const filters = { ...NO_FILTERS, hiddenImpacts: ['low' as const], hideTraining: true, query: 'arena' }
    render(<FilterBar filters={filters} onChange={onChange} shownCount={3} totalCount={25} />)
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }))
    expect(onChange).toHaveBeenCalledWith(NO_FILTERS)
  })

  it('shows the count of events shown, and says when Training is hidden', () => {
    const { rerender } = render(<FilterBar filters={NO_FILTERS} onChange={vi.fn()} shownCount={3} totalCount={25} />)
    expect(screen.getByText('Showing 3 of 25 events')).toBeInTheDocument()
    rerender(<FilterBar filters={{ ...NO_FILTERS, hideTraining: true }} onChange={vi.fn()} shownCount={25} totalCount={25} />)
    expect(screen.getByText('Showing 25 of 25 events · Training hidden')).toBeInTheDocument()
  })
})
