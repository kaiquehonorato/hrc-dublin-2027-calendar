import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ThemeToggle } from './ThemeToggle'

describe('ThemeToggle', () => {
  afterEach(() => {
    window.localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  it('starts off, in black and gold', () => {
    render(<ThemeToggle />)
    expect(screen.getByRole('button', { name: 'White mode' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('turns white mode on and off, shows it on <html> and remembers it', () => {
    render(<ThemeToggle />)
    const toggle = screen.getByRole('button', { name: 'White mode' })
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(window.localStorage.getItem('hrc-dublin-2027.theme')).toBe('light')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(document.documentElement).not.toHaveAttribute('data-theme')
    expect(window.localStorage.getItem('hrc-dublin-2027.theme')).toBeNull()
  })

  it('starts pressed when white mode was chosen on this device before', () => {
    window.localStorage.setItem('hrc-dublin-2027.theme', 'light')
    render(<ThemeToggle />)
    expect(screen.getByRole('button', { name: 'White mode' })).toHaveAttribute('aria-pressed', 'true')
  })
})
