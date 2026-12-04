import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyTheme, rememberTheme, rememberedTheme } from './theme'

describe('theme', () => {
  afterEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
    delete document.documentElement.dataset.theme
  })

  it('opens in black and gold when nothing is remembered', () => {
    expect(rememberedTheme()).toBe('dark')
  })

  it('remembers white mode, and forgets it again for black and gold', () => {
    rememberTheme('light')
    expect(rememberedTheme()).toBe('light')
    rememberTheme('dark')
    expect(rememberedTheme()).toBe('dark')
    expect(window.localStorage.length).toBe(0)
  })

  it('reads anything unexpected in storage as black and gold', () => {
    window.localStorage.setItem('hrc-dublin-2027.theme', 'purple')
    expect(rememberedTheme()).toBe('dark')
  })

  it('falls back to black and gold when storage is blocked, and never throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(rememberedTheme()).toBe('dark')
    expect(() => rememberTheme('light')).not.toThrow()
  })

  it('marks <html> with data-theme="light" in white mode only', () => {
    applyTheme('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    applyTheme('dark')
    expect(document.documentElement).not.toHaveAttribute('data-theme')
  })
})
