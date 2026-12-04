import type { ReactNode } from 'react'

interface GateScreenProps {
  /** The step's heading, under the brand. */
  heading: string
  children: ReactNode
}

/**
 * The screens before the calendar (Phase 6): not connected, log in, "Who's
 * here?" and loading. Brand on top, one step below it.
 */
export function GateScreen({ heading, children }: GateScreenProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-page p-4">
      <div className="flex w-full max-w-md flex-col gap-5 border border-line bg-panel p-6 text-bone">
        <div className="flex items-center gap-4">
          {/* On its black badge in white mode, as on the poster (Phase 8). */}
          <img
            src="/brand/hrc-dublin-logo.svg"
            alt="Hard Rock Cafe Dublin"
            className="h-16 w-auto light:rounded-sm light:bg-ink light:p-1"
          />
          <div>
            <h1 className="font-display text-2xl uppercase leading-none tracking-widest text-gold">2027 Business Calendar</h1>
            <p className="mt-1 text-sm text-bone/70">Hard Rock Cafe Dublin · Temple Bar</p>
          </div>
        </div>
        <h2 className="font-display text-lg uppercase tracking-widest text-gold">{heading}</h2>
        {children}
      </div>
    </main>
  )
}
