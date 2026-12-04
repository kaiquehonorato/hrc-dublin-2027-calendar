import type { ReactNode } from 'react'
import { IMPACT_HEAT } from './impactStyles'

interface LegendProps {
  isSample: boolean
}

const IMPACT_ITEMS = [
  { impact: 'low', label: 'Low' },
  { impact: 'medium', label: 'Medium' },
  { impact: 'high', label: 'High' },
  { impact: 'peak', label: 'Peak' },
] as const

function LegendGroup({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-poster-gap">
      <span className="mr-poster-gap font-display text-poster-legend tracking-widest text-gold uppercase">
        {heading}
      </span>
      {children}
    </div>
  )
}

function LegendItem({ swatch, label }: { swatch: ReactNode; label: string }) {
  return (
    <span className="flex items-center gap-poster-gap pr-poster-lane text-bone/70">
      {swatch}
      {label}
    </span>
  )
}

export function Legend({ isSample }: LegendProps) {
  return (
    <footer className="flex h-poster-footer items-center justify-between text-poster-legend text-bone">
      <div className="flex items-center gap-poster-pad">
        <LegendGroup heading="Impact">
          {IMPACT_ITEMS.map(({ impact, label }) => (
            <LegendItem
              key={impact}
              label={label}
              swatch={<span className={`block h-poster-lane w-poster-label ${IMPACT_HEAT[impact]}`} />}
            />
          ))}
        </LegendGroup>
        <LegendGroup heading="Status">
          <LegendItem
            label="Confirmed"
            swatch={<span className="block h-poster-lane w-poster-label bg-impact-medium" />}
          />
          <LegendItem
            label="TBC"
            swatch={<span className="block h-poster-lane w-poster-label border border-dashed border-bone bg-impact-medium" />}
          />
          <LegendItem
            label="Placeholder"
            swatch={<span className="block h-poster-lane w-poster-label border border-dotted border-gold" />}
          />
        </LegendGroup>
        <LegendGroup heading="Training">
          <LegendItem
            label="Session"
            swatch={<span className="block h-poster-lane w-poster-band rounded-sm bg-training" />}
          />
          <LegendItem
            label="Clash"
            swatch={<span className="block h-poster-lane w-poster-band rounded-sm bg-alert" />}
          />
        </LegendGroup>
        <LegendGroup heading="Weekend">
          <LegendItem
            label="Sat and Sun"
            swatch={<span className="block h-poster-lane w-poster-label border border-line bg-weekend" />}
          />
        </LegendGroup>
      </div>
      <p className="text-bone/70">{`Weeks start Monday${isSample ? ' · Sample data' : ''}`}</p>
    </footer>
  )
}
