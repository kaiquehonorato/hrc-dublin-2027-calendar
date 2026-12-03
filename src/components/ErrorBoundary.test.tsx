import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { ErrorBoundary } from './ErrorBoundary'

function Boom(): never {
  throw new Error('boom')
}

describe('ErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders its children when nothing throws', () => {
    render(
      <ErrorBoundary>
        <p>All good</p>
      </ErrorBoundary>,
    )
    expect(screen.getByText('All good')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows the recovery panel with a Reload button when a child throws', () => {
    // React and the boundary both log the caught error, and React's dev build re-throws it
    // on window, which jsdom prints. Silence both so the test output stays clean.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const markHandled = (event: ErrorEvent) => event.preventDefault()
    window.addEventListener('error', markHandled)
    onTestFinished(() => window.removeEventListener('error', markHandled))
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.')
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
  })
})
