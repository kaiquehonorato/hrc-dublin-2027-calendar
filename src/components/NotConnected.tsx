import { GateScreen } from './GateScreen'

/**
 * The default page of a copy with no Supabase settings in .env.local, or with
 * settings supabase-js refuses (`problem`, R6). The sample data still works.
 */
export function NotConnected({ problem }: { problem?: string }) {
  return (
    <GateScreen heading="Not connected yet">
      {problem ? (
        <p role="alert" className="text-sm text-alert">
          {`The Supabase settings in .env.local don't work: ${problem}`}
        </p>
      ) : (
        <p className="text-sm">
          This copy of the calendar has no Supabase settings, so it can't open the team's shared calendar.
        </p>
      )}
      <p className="text-sm text-bone/70">
        To set it up, follow <code>docs/supabase-setup.md</code>. To look around first, open the sample data.
      </p>
      <a
        href="?sample"
        className="self-start bg-gold px-3 py-1 font-display text-sm uppercase tracking-widest text-on-accent focus-visible:outline-2 focus-visible:outline-gold"
      >
        Open the sample data
      </a>
      <a href="?backup" className="self-start text-sm text-gold underline focus-visible:outline-2 focus-visible:outline-gold">
        Open a backup file
      </a>
    </GateScreen>
  )
}
