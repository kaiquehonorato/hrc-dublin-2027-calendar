import { CATEGORY_LABEL, IMPACT_LABEL, STATUS_LABEL } from '../domain/labels'
import { isFiltering, NO_FILTERS, toggleValue, type EventFilters } from '../domain/filters'
import { EVENT_CATEGORIES, EVENT_STATUSES, IMPACTS } from '../domain/schemas'

interface FilterBarProps {
  filters: EventFilters
  onChange: (filters: EventFilters) => void
  shownCount: number
  totalCount: number
}

const CHIP_BASE =
  'px-2 py-1 text-sm focus-visible:outline-2 focus-visible:outline-gold'

/** Category, impact and status toggles, a text search, and the count of events shown. */
export function FilterBar({ filters, onChange, shownCount, totalCount }: FilterBarProps) {
  const chip = (on: boolean) => `${CHIP_BASE} border ${on ? 'border-gold bg-gold/15 text-gold' : 'border-line text-bone/70'}`

  return (
    <div className="mb-4 flex flex-col gap-3">
      <div className="flex flex-wrap gap-6">
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mr-2 font-display text-xs uppercase tracking-widest text-gold">Category</legend>
          {EVENT_CATEGORIES.map((category) => {
            const on = filters.categories.includes(category)
            return (
              <button
                key={category}
                type="button"
                aria-pressed={on}
                className={chip(on)}
                onClick={() =>
                  onChange({ ...filters, categories: toggleValue(filters.categories, category, EVENT_CATEGORIES) })
                }
              >
                {CATEGORY_LABEL[category]}
              </button>
            )
          })}
        </fieldset>
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mr-2 font-display text-xs uppercase tracking-widest text-gold">Impact</legend>
          {IMPACTS.map((impact) => {
            const on = filters.impacts.includes(impact)
            return (
              <button
                key={impact}
                type="button"
                aria-pressed={on}
                className={chip(on)}
                onClick={() => onChange({ ...filters, impacts: toggleValue(filters.impacts, impact, IMPACTS) })}
              >
                {IMPACT_LABEL[impact]}
              </button>
            )
          })}
        </fieldset>
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mr-2 font-display text-xs uppercase tracking-widest text-gold">Status</legend>
          {EVENT_STATUSES.map((status) => {
            const on = filters.statuses.includes(status)
            return (
              <button
                key={status}
                type="button"
                aria-pressed={on}
                className={chip(on)}
                onClick={() => onChange({ ...filters, statuses: toggleValue(filters.statuses, status, EVENT_STATUSES) })}
              >
                {STATUS_LABEL[status]}
              </button>
            )
          })}
        </fieldset>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Search events"
          placeholder="Search title or venue"
          value={filters.query}
          onChange={(event) => onChange({ ...filters, query: event.target.value })}
          className="w-64 border border-line bg-panel px-2 py-1 text-sm text-bone placeholder:text-bone/50 focus-visible:outline-2 focus-visible:outline-gold"
        />
        <button
          type="button"
          disabled={!isFiltering(filters)}
          onClick={() => onChange(NO_FILTERS)}
          className="border border-line px-2 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold"
        >
          Clear filters
        </button>
        <p aria-live="polite" className="text-sm text-bone/70">
          {`Showing ${shownCount} of ${totalCount} events`}
        </p>
      </div>
    </div>
  )
}
