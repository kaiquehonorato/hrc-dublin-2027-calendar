import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { NO_FILTERS } from '../domain/filters'
import { FilterBar } from './FilterBar'

describe('FilterBar', () => {
  it('reports a category toggled on', () => {
    const onChange = vi.fn()
    render(<FilterBar filters={NO_FILTERS} onChange={onChange} shownCount={25} totalCount={25} />)
    fireEvent.click(screen.getByRole('button', { name: 'Sport' }))
    expect(onChange).toHaveBeenCalledWith({ ...NO_FILTERS, categories: ['sport'] })
  })

  it('disables Clear filters when nothing is filtered', () => {
    render(<FilterBar filters={NO_FILTERS} onChange={vi.fn()} shownCount={25} totalCount={25} />)
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeDisabled()
  })

  it('clears every filter when Clear filters is pressed', () => {
    const onChange = vi.fn()
    const filters = { ...NO_FILTERS, impacts: ['peak' as const] }
    render(<FilterBar filters={filters} onChange={onChange} shownCount={3} totalCount={25} />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(onChange).toHaveBeenCalledWith(NO_FILTERS)
  })

  it('shows the count of events shown', () => {
    render(<FilterBar filters={NO_FILTERS} onChange={vi.fn()} shownCount={3} totalCount={25} />)
    expect(screen.getByText('Showing 3 of 25 events')).toBeInTheDocument()
  })
})
