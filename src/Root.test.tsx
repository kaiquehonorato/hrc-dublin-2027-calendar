import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Root } from './Root'

/** Settings supabase-js refuses: a project URL without https:// (R6). */
function stubBadSettings() {
  vi.stubEnv('VITE_SUPABASE_URL', 'abcdefghijklmnop.supabase.co')
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'public-anon-key')
  vi.stubEnv('VITE_TEAM_EMAIL', 'team@example.com')
}

describe('Root', () => {
  beforeEach(stubBadSettings)
  afterEach(() => vi.unstubAllEnvs())

  it('says what is wrong with settings supabase-js refuses (R6)', () => {
    window.history.replaceState(null, '', '/')
    render(<Root />)
    expect(screen.getByRole('heading', { name: 'Not connected yet' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent("The Supabase settings in .env.local don't work: Invalid supabaseUrl")
  })

  it('still opens the sample data with those settings (R6)', () => {
    window.history.replaceState(null, '', '/?sample')
    render(<Root />)
    expect(screen.getByTestId('year-poster')).toBeInTheDocument()
  })
})
