import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  beforeEach(() => {
    // The sample file has a fixed 25 events, so the counts are stable.
    window.history.replaceState(null, '', '/?sample')
  })

  it('shows the poster by default', () => {
    render(<App />)
    expect(screen.getByTestId('year-poster')).toBeInTheDocument()
  })

  it('switches to the month view and writes it to the URL', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /^Month$/  }))
    expect(screen.getByRole('heading', { level: 1, name: 'January 2027' })).toBeInTheDocument()
    expect(window.location.search).toBe('?sample&view=month')
  })

  it('switches to the dashboard', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /^Dashboard$/ }))
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
  })

  it('narrows the count when a search is typed', () => {
    render(<App />)
    expect(screen.getByText('Showing 25 of 25 events')).toBeInTheDocument()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search events' }), { target: { value: 'cruise' } })
    expect(screen.getByText('Showing 1 of 25 events')).toBeInTheDocument()
  })
})
