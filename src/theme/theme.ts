/*
 * White mode (user, Phase 8). The screen is black and gold, the brand, unless
 * someone switches on white mode in the app bar. The choice is remembered on
 * this device, like the "Who's here?" name. It changes the screen only: the
 * `light` variant in tokens.css reads data-theme="light" on <html> under
 * screen media, so A4 and A3 always print light and the A1 poster always
 * prints black and gold.
 */

export type Theme = 'dark' | 'light'

const THEME_KEY = 'hrc-dublin-2027.theme'

/** The remembered choice. Black and gold unless white mode was chosen; storage can be blocked (private browsing). */
export function rememberedTheme(): Theme {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

/** Remembers the choice on this device. Black and gold, the default, is stored as no entry. */
export function rememberTheme(theme: Theme): void {
  try {
    if (theme === 'light') window.localStorage.setItem(THEME_KEY, 'light')
    else window.localStorage.removeItem(THEME_KEY)
  } catch {
    // Not remembered: the next visit opens in black and gold.
  }
}

/** Shows the theme: data-theme="light" on <html> in white mode, no attribute in black and gold. */
export function applyTheme(theme: Theme, root: HTMLElement = document.documentElement): void {
  if (theme === 'light') root.dataset.theme = 'light'
  else delete root.dataset.theme
}
