import type { ReactNode } from 'react'
import type { View } from '../views/viewState'
import { ThemeToggle } from './ThemeToggle'

interface AppBarProps {
  view: View
  onViewChange: (view: View) => void
  isSample: boolean
  /** Shown at the right end of the bar (the print controls). */
  children?: ReactNode
  /** The shared calendar's account bar (Phase 6), after the print controls. */
  account?: ReactNode
}

const VIEW_BUTTONS: { view: View; label: string }[] = [
  { view: 'year', label: 'Year' },
  { view: 'month', label: 'Month' },
  { view: 'week', label: 'Week' },
  { view: 'day', label: 'Day' },
  { view: 'training', label: 'Training' },
  { view: 'dashboard', label: 'Dashboard' },
]

/**
 * Top bar: the brand, the view switcher, the sample tag, then at the right the
 * white mode toggle (Phase 8), the print controls and the account. The poster header
 * owns the page's only h1 and logo, so the brand here is a paragraph.
 */
export function AppBar({ view, onViewChange, isSample, children, account }: AppBarProps) {
  return (
    <header className="mb-4 flex flex-wrap items-center gap-4 print:hidden">
      <p className="font-display text-xl uppercase tracking-widest text-gold">HRC Dublin 2027</p>
      <nav aria-label="Views">
        <ul className="flex flex-wrap gap-2">
          {VIEW_BUTTONS.map((item) => {
            const current = item.view === view
            return (
              <li key={item.view}>
                <button
                  type="button"
                  aria-current={current ? 'page' : undefined}
                  onClick={() => onViewChange(item.view)}
                  className={`px-3 py-1.5 font-display text-sm uppercase tracking-widest focus-visible:outline-2 focus-visible:outline-gold ${
                    current ? 'bg-gold text-on-accent' : 'border border-line text-bone/80 hover:text-gold'
                  }`}
                >
                  {item.label}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>
      {isSample && (
        <span className="border border-gold px-2 py-0.5 text-xs uppercase tracking-widest text-gold">Sample data</span>
      )}
      {/* One group at the right: a flex row would share its free space among several ml-auto items. */}
      <div className="ml-auto flex flex-wrap items-center gap-4">
        <ThemeToggle />
        {children}
        {account}
      </div>
    </header>
  )
}
