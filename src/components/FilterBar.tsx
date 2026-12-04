import { CATEGORY_LABEL, IMPACT_LABEL, STATUS_LABEL } from '../domain/labels'
import { NO_FILTERS, isShowingAll, toggleValue, type EventFilters } from '../domain/filters'
import { EVENT_CATEGORIES, EVENT_STATUSES, IMPACTS } from '../domain/schemas'

interface FilterBarProps {
  filters: EventFilters
  onChange: (filters: EventFilters) => void
  shownCount: number
  totalCount: number
}

const LEGEND = 'mr-2 font-display text-xs uppercase tracking-widest text-gold'

/** One show/hide switch: gold while shown, struck through while hidden. */
function Switch({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className={`border px-2 py-1 text-sm focus-visible:outline-2 focus-visible:outline-gold ${
        on ? 'border-gold bg-gold/15 text-gold' : 'border-line text-bone/50 line-through hover:text-bone'
      }`}
    >
      {label}
    </button>
  )
}

/**
 * Show/hide switches for every category, Training, every impact level and every
 * status, plus the search (user, 4 Dec 2026). Every switch starts on. The
 * calendar views and their prints show only what is switched on.
 */
export function FilterBar({ filters, onChange, shownCount, totalCount }: FilterBarProps) {
  return (
    <div className="mb-4 flex flex-col gap-3 print:hidden">
      <div className="flex flex-wrap gap-6">
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className={LEGEND}>Show</legend>
          {EVENT_CATEGORIES.map((category) => (
            <Switch
              key={category}
              label={CATEGORY_LABEL[category]}
              on={!filters.hiddenCategories.includes(category)}
              onToggle={() =>
                onChange({
                  ...filters,
                  hiddenCategories: toggleValue(filters.hiddenCategories, category, EVENT_CATEGORIES),
                })
              }
            />
          ))}
          <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />
          <Switch
            label="Training"
            on={!filters.hideTraining}
            onToggle={() => onChange({ ...filters, hideTraining: !filters.hideTraining })}
          />
        </fieldset>
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className={LEGEND}>Impact</legend>
          {IMPACTS.map((impact) => (
            <Switch
              key={impact}
              label={IMPACT_LABEL[impact]}
              on={!filters.hiddenImpacts.includes(impact)}
              onToggle={() => onChange({ ...filters, hiddenImpacts: toggleValue(filters.hiddenImpacts, impact, IMPACTS) })}
            />
          ))}
        </fieldset>
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className={LEGEND}>Status</legend>
          {EVENT_STATUSES.map((status) => (
            <Switch
              key={status}
              label={STATUS_LABEL[status]}
              on={!filters.hiddenStatuses.includes(status)}
              onToggle={() =>
                onChange({ ...filters, hiddenStatuses: toggleValue(filters.hiddenStatuses, status, EVENT_STATUSES) })
              }
            />
          ))}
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
          disabled={isShowingAll(filters)}
          onClick={() => onChange(NO_FILTERS)}
          className="border border-line px-2 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold"
        >
          Show all
        </button>
        <p aria-live="polite" className="text-sm text-bone/70">
          {`Showing ${shownCount} of ${totalCount} events${filters.hideTraining ? ' · Training hidden' : ''}`}
        </p>
      </div>
    </div>
  )
}
