import { useState } from 'react'
import { applyTheme, rememberTheme, rememberedTheme, type Theme } from '../theme/theme'

/**
 * White mode on or off (user, Phase 8): the screen only, remembered on this
 * device. A toggle button, so a screen reader says "White mode, toggle button,
 * pressed" when the screen is white. Never printed: prints keep their palette.
 */
export function ThemeToggle() {
  // main.tsx showed the remembered theme before the first render; this reads the same choice.
  const [theme, setTheme] = useState<Theme>(rememberedTheme)
  const toggle = () => {
    const next: Theme = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    applyTheme(next)
    rememberTheme(next)
  }
  const on = theme === 'light'
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={toggle}
      className={`ml-auto border px-3 py-1 font-display text-sm uppercase tracking-widest focus-visible:outline-2 focus-visible:outline-gold print:hidden ${
        on ? 'border-gold text-gold' : 'border-line text-bone/80 hover:text-gold'
      }`}
    >
      White mode
    </button>
  )
}
