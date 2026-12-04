# Phase 5V: Show/hide switches, Day view, print any view

**Model:** Haiku 5.5, effort high
**Opening line to paste in a new chat:** `Read docs/handoffs/phase-5V.md and execute it exactly. If that file is missing, first run: git fetch origin ccr-ad9eae98-c7gucm && git merge --ff-only FETCH_HEAD`

## Goal
Three things the user asked for on 4 December 2026:
- **Show/hide switches.** One switch per category, one for **Training**, one per impact level and one per status.
  - All switches are on by default. Turning one off hides that kind in the Year, Month, Week and Day views, and in prints.
  - The search box stays. **Show all** turns every switch back on and clears the search.
- **A Day view.** One day in full: its busy level, any opportunity gap, every event with all its details, and the training sessions with their attendees. Open it from a day heading in the Week view, or from the new **Day** button in the app bar.
- **Print any view.** A **Print** button on the Year, Month, Week, Day and Training views opens the browser's print dialog.
  - Each view has its own paper: the Year prints on A4 or A3 landscape.
  - Prints use a light, ink-saving style.
  - A print header names the view, the dates and what is hidden.
  - The Training print adds the attendees' names.

## How to use this handoff
R5 built this phase once and verified it end to end. **Every code block below is that verified code.** The checks were:
- `npm run check` after every step: 305, then 333, 333 and 349 unit tests;
- the e2e suite green after every step (21 tests, then 26), with the poster snapshot unchanged;
- the print and views specs repeated 5 times;
- both test time zones;
- each print rendered to PDF and inspected.

How to apply the blocks:
- **Copy each block exactly**, comments included. Don't reformat, rename, reorder or "improve" anything.
- A block marked **full file** replaces the whole file, or creates it if it is new.
- A block marked **diff** shows changes in place: lines with `-` go, lines with `+` come in, and unmarked lines are context that must already be there. Apply diffs by editing; don't paste the `+`/`-` signs.
- Diffs apply in step order. Step 3's `App.tsx` diff assumes step 1's is already in.
- If a check fails, first compare your file with the block line by line. Most failures are copy slips.

## Read first
- `CLAUDE.md`: all rules.
  - Rule 1 (scope) and rule 2 (green check) matter most.
  - Rule 5 (tokens only): the print colours are tokens in `tokens.css`, never hex in components.
- `docs/ROADMAP.md`: the **Show / hide** and **Printing** decisions, and the R5 log.
- `src/domain/filters.ts`, `src/views/viewState.ts`, `src/components/FilterBar.tsx` and `src/App.tsx`: the code you change most.
- `src/views/WeekView.tsx` and `TrainingView.tsx`, and `src/theme/tokens.css`.

## Scope (do exactly this)
1. **Switches, day state and print helpers.**
   - The filters become show/hide switches.
   - The URL gets `hide=` and `day=`.
   - `todayIso()` goes in `clock.ts`.
   - New pure print helpers in `src/views/print.ts`.
   - The switch bar is not rendered on the Training view.
2. **The print look.**
   - The light print palette and `print.css`.
   - A `page` colour token.
   - `print:hidden` on every control.
   - The Print controls and print header components.
   - Print classes for the Training planner.
3. **The Day view and App wiring:**
   - `DayView`;
   - day headings in the Week view that open it;
   - the Day button;
   - the Print button and the print header in `App.tsx`.
4. **Print e2e tests and all checks.**
5. **Screenshots and print PDFs** for the user.

## Out of scope (do NOT do)
- **A1 paper**, `npm run poster`, the print proof, the stronger weekend tone and the QR code: all Phase 7.
- Printing the Dashboard. It has no Print button.
- Any new dependency: no print, PDF or "react-to-print" library.
- Keeping the old `cat=`, `impact=` and `status=` URL parameters working. R5 decision: they are ignored.
- Fixing the Training planner's width on screen. It overflows at 1600 px (31 day columns) and scrolls sideways; that is Phase 8. Only its **print** classes change here.
- Saving (Phase 6), keyboard drag, and drawer focus fixes (Phase 8).
- Changes to:
  - `data/`, `src/data/loadData.ts` or the schemas;
  - `public/brand/`, `.claude/`, `netlify.toml` or the CI workflow;
  - the poster snapshot PNG.

  **On screen the poster must look exactly as before**, so `e2e/poster.spec.ts` must pass without regenerating its snapshot.

If something seems needed but is listed here, stop and write it under **Questions for Opus**.

## Why the code looks like this (R5 decisions)
**Switches**
- The filter lists hold what is switched **off**:
  - `hiddenCategories`, `hiddenImpacts` and `hiddenStatuses`;
  - `hideTraining`.

  So a link with no `hide=` shows everything, and a category added later starts visible.
- An event is hidden when its category, its impact **or** its status is off. The search then keeps only events whose title, short title or venue match.
- Each switch is a `<button role="switch" aria-checked>`, so screen readers say "on" or "off". An off switch is dimmed **and** struck through, so its state doesn't rely on colour.
- The URL has one `hide=` list in a fixed order: categories, then `training`, then impacts, then statuses. For example: `hide=cruise,training,low`.
- The count line reads `Showing 19 of 25 events · Training hidden`.
- **What the switches never change:**
  - Gaps, quiet weekends and training clashes always use every event.
  - The **Training view** always shows every session, so it has no switch bar.
  - The Dashboard's event lists follow the switches, as the Phase 4 filters did. Its training sections don't.
- `isFiltering` ignores the Training switch, because that switch hides no events. `isShowingAll` includes it, and it disables **Show all**.

**Day view**
- `day=` holds a date inside 2027. The default, 1 January, is left out of the URL.
- Month, week and day stay in step:
  - in the Day view the day wins;
  - `changeMonth` keeps the day if it is in the month, and otherwise uses the 1st;
  - `changeWeek` keeps the day if it is in the week, and otherwise uses the week's first day in the month.

  So **Day** in the app bar opens on the day you were last near.
- The Day view's section is a drop target (`data-day`), like a Week column, so the Future event chip can be dropped on it. **Add event** starts on its day.
- Training cards list the attendees by name. The Day view is the place to check who is booked.

**Printing**
- **Print** calls `window.print()`, the browser's own dialog, which also saves as PDF.
- The paper comes from `pageSetup(view, yearPaper)`:

  | View | Paper |
  |---|---|
  | Day | A4 portrait |
  | Week, Month, Training | A4 landscape |
  | Year | A4 or A3 landscape (a select next to Print) |

  - A static stylesheet can't change `@page` per view, so `App.tsx` renders `<style>{pageCss(page)}</style>`.
  - That style also sets `--print-area-height`, the poster's printable height.
- **A print is what the screen shows.**
  - The app bar, switch bar, edit bar, data warnings and navigation buttons are `print:hidden`.
  - `PrintHeader` appears only in print, with two lines:
    - `HRC Dublin 2027 · June 2027`;
    - `Hidden: Cruise, Training · Printed 4 December 2026`.
  - The Training print instead names its departments: `Every department`, `Departments: Bar and All` or `Department: All`.
- **Light, ink-saving style** (user, R5). An `@media print :root` block in `tokens.css` swaps the colour tokens, so components don't change.
  - A new `page` token is the page background: ink on screen, white in print.
  - `ink` stays black in print because it is the text colour on gold, training and alert fills. That is why the view backgrounds move from `bg-ink` to `bg-page`.
  - The white logo sits on a black badge in print (`print:bg-ink`).
- **Sizes.**
  - In print the root font size is 12 px, so every `rem` size shrinks to 75 %. A 6-week month, a week and a 31-day training planner each fit one A4 landscape page.
  - The poster scales to the printable height minus the 12 mm header, so it fills one page on A4 and on A3.
- **Fills always print.** `print-color-adjust: exact` keeps the impact bars, heat strips and training colours.
- **The Training print** (user, R5) is the planner plus the session list. Each row adds the attendees' names, shown only on paper so staff find themselves on the wall copy. The Duplicate and Edit buttons and the Add row are hidden.
- **The date** on the print header comes from `todayIso()` in `src/data/clock.ts`, still the only file that reads the clock.
- **Phase 7 note.** The A1 poster stays black and gold. It is made with **screen** media (`page.emulateMedia({ media: 'screen' })`), so the light palette never reaches it.

## Files to create / change
| Step | File | |
|---|---|---|
| 1 | `src/domain/filters.ts`, `filters.test.ts` | switches |
| 1 | `src/components/FilterBar.tsx`, `FilterBar.test.tsx` | switch bar |
| 1 | `src/views/viewState.ts`, `viewState.test.ts` | `day`, `hide=` |
| 1 | `src/data/clock.ts`, `clock.test.ts` | `todayIso` |
| 1 | `src/views/print.ts`, `print.test.ts` | new |
| 1 | `src/App.tsx`, `src/App.test.tsx`, `e2e/views.spec.ts` | Training switch, no switch bar on Training |
| 2 | `src/theme/tokens.css`, `src/theme/print.css` (new), `src/index.css` | print palette |
| 2 | `src/views/YearPoster.tsx`, `src/components/poster/PosterHeader.tsx` | `bg-page`, logo badge |
| 2 | `src/components/EventChip.tsx`, `TrainingChip.tsx` | wrap in print |
| 2 | `src/components/DataWarnings.tsx`, `EditBar.tsx`, `MonthNav.tsx` | `print:hidden` |
| 2 | `src/views/TrainingView.tsx` | planner and names in print |
| 2 | `src/components/PrintControls.tsx`, `PrintHeader.tsx` | new |
| 3 | `src/views/DayView.tsx`, `DayView.test.tsx` | new |
| 3 | `src/views/WeekView.tsx`, `WeekView.test.tsx` | day headings open the Day view |
| 3 | `src/components/AppBar.tsx` | Day button, print slot |
| 3 | `src/App.tsx`, `src/App.test.tsx` | Day view, Print, print header |
| 4 | `e2e/print.spec.ts` | new |
| 6 | `docs/ROADMAP.md` | tick Phase 5V |

## Shared rules for all code
Same as Phase 5:
- Dates are `YYYY-MM-DD` strings, parsed only with date-fns `parseISO`.
- **Only `src/data/clock.ts`** reads the clock or makes ids.
- Colours only through token classes. Hex values live only in `tokens.css`.
- A `.tsx` file exports components only. Shared constants and helpers live in `.ts` files (`print.ts`).
- Every button, select and input gets `focus-visible:outline-2 focus-visible:outline-gold`.

## Steps

### 0. Sync and install
```bash
git fetch origin ccr-ad9eae98-c7gucm && git merge --ff-only FETCH_HEAD
```
"Already up to date" is fine. If the merge is refused, run `git log --oneline -1 -- docs/handoffs/phase-5V.md`. If that prints a commit, your branch already holds this work, so carry on. If it prints nothing, stop and ask the user.

Then run `npm ci` and `npm run check`. It must be green with **305 tests** before you change anything.

After **each** of steps 1 to 4: run `npm run check`, commit with the message given, and push to your session branch.

### 1. Switches, day state and print helpers

**a. `src/domain/filters.ts`** (full file)
```ts
import type { CalendarEvent, EventCategory, EventStatus, Impact } from './types'

/*
 * Show/hide switches (user, 4 Dec 2026). Every switch starts on. A category,
 * impact or status switched off hides those events in every calendar view and
 * in prints; the search keeps only events whose title, short title or venue
 * match. Gaps and training clashes never use these: they always see every event.
 */

export interface EventFilters {
  /** Categories switched off. */
  hiddenCategories: EventCategory[]
  /** Impact levels switched off. */
  hiddenImpacts: Impact[]
  /** Statuses switched off. */
  hiddenStatuses: EventStatus[]
  /** Training switched off: sessions leave the Year, Month, Week and Day views. The Training view always shows them. */
  hideTraining: boolean
  /** Free text, matched against title, short title and venue. '' means no search. */
  query: string
}

export const NO_FILTERS: EventFilters = {
  hiddenCategories: [],
  hiddenImpacts: [],
  hiddenStatuses: [],
  hideTraining: false,
  query: '',
}

/** Lower case, no accents, for accent-insensitive search. */
function normaliseText(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

/** The query as it is matched: normalised first, then trimmed, so " ^ · " is empty. */
function searchText(query: string): string {
  return normaliseText(query).trim()
}

/**
 * True when a switch or the search hides events. The Training switch hides no
 * events, so it doesn't count. A query of only accents ("^", "·") hides nothing.
 */
export function isFiltering(filters: EventFilters): boolean {
  return (
    filters.hiddenCategories.length > 0 ||
    filters.hiddenImpacts.length > 0 ||
    filters.hiddenStatuses.length > 0 ||
    searchText(filters.query) !== ''
  )
}

/** True when every switch is on and nothing is searched: "Show all" has nothing to do. */
export function isShowingAll(filters: EventFilters): boolean {
  return !isFiltering(filters) && !filters.hideTraining
}

export function matchesFilters(event: CalendarEvent, filters: EventFilters): boolean {
  if (filters.hiddenCategories.includes(event.category)) return false
  if (filters.hiddenImpacts.includes(event.impact)) return false
  if (filters.hiddenStatuses.includes(event.status)) return false
  const query = searchText(filters.query)
  if (query === '') return true
  return [event.title, event.short_title, event.venue].some(
    (text) => text !== undefined && normaliseText(text).includes(query),
  )
}

/** The events that pass the switches and the search, in the input order. */
export function filterEvents(events: readonly CalendarEvent[], filters: EventFilters): CalendarEvent[] {
  return events.filter((event) => matchesFilters(event, filters))
}

/** Adds or removes a value and returns the list in `order`, so URLs stay stable. */
export function toggleValue<T extends string>(list: readonly T[], value: T, order: readonly T[]): T[] {
  const next = list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
  return order.filter((item) => next.includes(item))
}
```

**b. `src/domain/filters.test.ts`** (full file)
```ts
import { describe, expect, it } from 'vitest'
import { EVENT_CATEGORIES } from './schemas'
import {
  NO_FILTERS,
  filterEvents,
  isFiltering,
  isShowingAll,
  toggleValue,
  type EventFilters,
} from './filters'
import type { CalendarEvent } from './types'

function makeEvent(overrides: Partial<CalendarEvent> & { id: string }): CalendarEvent {
  return {
    title: 'Sample: Event',
    start_date: '2027-06-15',
    end_date: '2027-06-15',
    category: 'concert',
    impact: 'medium',
    status: 'confirmed',
    source_url: 'https://example.com/sample',
    ...overrides,
  }
}

const events: CalendarEvent[] = [
  makeEvent({ id: 'a', title: 'Concert at the arena', category: 'concert', impact: 'high', status: 'confirmed', venue: 'Bord Gáis Energy Theatre' }),
  makeEvent({ id: 'b', title: 'IRE v ENG', short_title: 'IRE v ENG', category: 'sport', impact: 'peak', status: 'confirmed' }),
  makeEvent({ id: 'c', title: 'Cruise call', category: 'cruise', impact: 'low', status: 'tbc' }),
  makeEvent({ id: 'd', title: 'Own promo', category: 'hrc_promo', impact: 'medium', status: 'placeholder' }),
]

function withFilters(overrides: Partial<EventFilters>): EventFilters {
  return { ...NO_FILTERS, ...overrides }
}

describe('filterEvents', () => {
  it('keeps everything with every switch on', () => {
    expect(filterEvents(events, NO_FILTERS).map((event) => event.id)).toEqual(['a', 'b', 'c', 'd'])
  })

  it('hides a category that is switched off', () => {
    expect(filterEvents(events, withFilters({ hiddenCategories: ['cruise'] })).map((e) => e.id)).toEqual(['a', 'b', 'd'])
  })

  it('hides every impact level that is switched off', () => {
    expect(filterEvents(events, withFilters({ hiddenImpacts: ['low', 'medium'] })).map((e) => e.id)).toEqual(['a', 'b'])
  })

  it('hides an event when any of its switches is off', () => {
    expect(
      filterEvents(events, withFilters({ hiddenCategories: ['sport'], hiddenStatuses: ['placeholder'] })).map((e) => e.id),
    ).toEqual(['a', 'c'])
  })

  it('hides no events when only Training is switched off', () => {
    expect(filterEvents(events, withFilters({ hideTraining: true }))).toHaveLength(4)
  })

  it('matches the venue without accents or case', () => {
    expect(filterEvents(events, withFilters({ query: 'gais' })).map((e) => e.id)).toEqual(['a'])
  })

  it('matches a short title with a space', () => {
    expect(filterEvents(events, withFilters({ query: 'ire v' })).map((e) => e.id)).toEqual(['b'])
  })

  it('ignores a query that is only spaces', () => {
    expect(filterEvents(events, withFilters({ query: '   ' }))).toHaveLength(4)
  })

  it('keeps the input order', () => {
    expect(filterEvents([...events].reverse(), withFilters({ hiddenImpacts: ['low', 'medium'] })).map((e) => e.id)).toEqual([
      'b',
      'a',
    ])
  })
})

describe('isFiltering', () => {
  it('is false with no filters and true with a query', () => {
    expect(isFiltering(NO_FILTERS)).toBe(false)
    expect(isFiltering({ ...NO_FILTERS, query: 'x' })).toBe(true)
    expect(isFiltering({ ...NO_FILTERS, query: '   ' })).toBe(false)
  })

  it('is false for a query of accents only, which matches everything (R4 fix)', () => {
    const accentsOnly = { ...NO_FILTERS, query: ' ^ · ' }
    expect(isFiltering(accentsOnly)).toBe(false)
    expect(filterEvents(events, accentsOnly)).toHaveLength(events.length)
  })

  it('is true for a switch that is off, but not for the Training switch', () => {
    expect(isFiltering(withFilters({ hiddenStatuses: ['tbc'] }))).toBe(true)
    expect(isFiltering(withFilters({ hideTraining: true }))).toBe(false)
  })
})

describe('isShowingAll', () => {
  it('is true only with every switch on and no search', () => {
    expect(isShowingAll(NO_FILTERS)).toBe(true)
    expect(isShowingAll(withFilters({ hideTraining: true }))).toBe(false)
    expect(isShowingAll(withFilters({ hiddenCategories: ['cruise'] }))).toBe(false)
    expect(isShowingAll(withFilters({ query: 'arena' }))).toBe(false)
  })
})

describe('toggleValue', () => {
  it('adds a value in the given order', () => {
    expect(toggleValue(['sport'], 'concert', EVENT_CATEGORIES)).toEqual(['concert', 'sport'])
  })

  it('removes a value that is already there', () => {
    expect(toggleValue(['concert', 'sport'], 'sport', EVENT_CATEGORIES)).toEqual(['concert'])
  })
})
```

**c. `src/components/FilterBar.tsx`** (full file)
```tsx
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
```

**d. `src/components/FilterBar.test.tsx`** (full file)
```tsx
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { NO_FILTERS } from '../domain/filters'
import { FilterBar } from './FilterBar'

describe('FilterBar', () => {
  it('starts with every switch on', () => {
    render(<FilterBar filters={NO_FILTERS} onChange={vi.fn()} shownCount={25} totalCount={25} />)
    const switches = screen.getAllByRole('switch')
    // 9 categories, Training, 4 impact levels, 3 statuses.
    expect(switches).toHaveLength(17)
    for (const item of switches) expect(item).toHaveAttribute('aria-checked', 'true')
  })

  it('reports a category switched off', () => {
    const onChange = vi.fn()
    render(<FilterBar filters={NO_FILTERS} onChange={onChange} shownCount={25} totalCount={25} />)
    fireEvent.click(screen.getByRole('switch', { name: 'Cruise' }))
    expect(onChange).toHaveBeenCalledWith({ ...NO_FILTERS, hiddenCategories: ['cruise'] })
  })

  it('switches a hidden status back on', () => {
    const onChange = vi.fn()
    const filters = { ...NO_FILTERS, hiddenStatuses: ['tbc' as const, 'placeholder' as const] }
    render(<FilterBar filters={filters} onChange={onChange} shownCount={10} totalCount={25} />)
    expect(screen.getByRole('switch', { name: 'TBC' })).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(screen.getByRole('switch', { name: 'TBC' }))
    expect(onChange).toHaveBeenCalledWith({ ...NO_FILTERS, hiddenStatuses: ['placeholder'] })
  })

  it('has a switch for Training', () => {
    const onChange = vi.fn()
    render(<FilterBar filters={NO_FILTERS} onChange={onChange} shownCount={25} totalCount={25} />)
    fireEvent.click(screen.getByRole('switch', { name: 'Training' }))
    expect(onChange).toHaveBeenCalledWith({ ...NO_FILTERS, hideTraining: true })
  })

  it('disables Show all while everything shows', () => {
    render(<FilterBar filters={NO_FILTERS} onChange={vi.fn()} shownCount={25} totalCount={25} />)
    expect(screen.getByRole('button', { name: 'Show all' })).toBeDisabled()
  })

  it('turns every switch back on and clears the search with Show all', () => {
    const onChange = vi.fn()
    const filters = { ...NO_FILTERS, hiddenImpacts: ['low' as const], hideTraining: true, query: 'arena' }
    render(<FilterBar filters={filters} onChange={onChange} shownCount={3} totalCount={25} />)
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }))
    expect(onChange).toHaveBeenCalledWith(NO_FILTERS)
  })

  it('shows the count of events shown, and says when Training is hidden', () => {
    const { rerender } = render(<FilterBar filters={NO_FILTERS} onChange={vi.fn()} shownCount={3} totalCount={25} />)
    expect(screen.getByText('Showing 3 of 25 events')).toBeInTheDocument()
    rerender(<FilterBar filters={{ ...NO_FILTERS, hideTraining: true }} onChange={vi.fn()} shownCount={25} totalCount={25} />)
    expect(screen.getByText('Showing 25 of 25 events · Training hidden')).toBeInTheDocument()
  })
})
```

**e. `src/views/viewState.ts`** (full file)
```ts
import { parseISO } from 'date-fns'
import {
  FIRST_WEEK,
  YEAR_END,
  YEAR_START,
  addDaysIso,
  clampWeek,
  firstOfMonth,
  isInYear,
  isIsoDate,
  mondayOf,
  weekDays,
  weekTouchesMonth,
} from '../domain/calendar'
import { DEFAULT_GAP_MIN_DAYS, GAP_MIN_DAY_OPTIONS } from '../domain/gaps'
import { NO_FILTERS, type EventFilters } from '../domain/filters'
import { DEPARTMENTS, EVENT_CATEGORIES, EVENT_STATUSES, IMPACTS } from '../domain/schemas'
import type { Department } from '../domain/types'

/*
 * The screen in the URL: which view, which month, week or day, the show/hide
 * switches and the gap length. A reload or a shared link opens the same screen.
 * Pure functions; App.tsx reads and writes the URL with them.
 */

export const VIEWS = ['year', 'month', 'week', 'day', 'training', 'dashboard'] as const
export type View = (typeof VIEWS)[number]

export interface ViewState {
  view: View
  /** 0-based month. */
  month: number
  /** A Monday, FIRST_WEEK..LAST_WEEK. */
  week: string
  /** The Day view's day, YYYY-MM-DD inside 2027. */
  day: string
  filters: EventFilters
  gapMinDays: number
  /** The Training view's department filter; null means every department. */
  department: Department | null
}

export const DEFAULT_VIEW_STATE: ViewState = {
  view: 'year',
  month: 0,
  week: FIRST_WEEK,
  day: YEAR_START,
  filters: NO_FILTERS,
  gapMinDays: DEFAULT_GAP_MIN_DAYS,
  department: null,
}

/** Keeps the listed values that are known, in enum order, with no duplicates. */
function knownValues<T extends string>(raw: string | null, known: readonly T[]): T[] {
  if (!raw) return []
  const requested = raw.split(',')
  return known.filter((value) => requested.includes(value))
}

function parseView(raw: string | null): View {
  return (VIEWS as readonly string[]).includes(raw ?? '') ? (raw as View) : 'year'
}

function parseMonth(raw: string | null): number {
  const number = Number(raw)
  return /^\d+$/.test(raw ?? '') && number >= 1 && number <= 12 ? number - 1 : 0
}

function parseWeek(raw: string | null): string {
  if (raw === null || !isIsoDate(raw)) return FIRST_WEEK
  return clampWeek(mondayOf(raw))
}

function parseDay(raw: string | null): string {
  return raw !== null && isIsoDate(raw) && isInYear(raw) ? raw : YEAR_START
}

/** The `hide` list: categories, `training`, impacts and statuses that are switched off. Unknown values are dropped. */
function parseHidden(raw: string | null, query: string): EventFilters {
  return {
    hiddenCategories: knownValues(raw, EVENT_CATEGORIES),
    hiddenImpacts: knownValues(raw, IMPACTS),
    hiddenStatuses: knownValues(raw, EVENT_STATUSES),
    hideTraining: knownValues(raw, ['training']).length > 0,
    query,
  }
}

function parseGap(raw: string | null): number {
  const number = Number(raw)
  return (GAP_MIN_DAY_OPTIONS as readonly number[]).includes(number) ? number : DEFAULT_GAP_MIN_DAYS
}

function parseDepartment(raw: string | null): Department | null {
  return (DEPARTMENTS as readonly string[]).includes(raw ?? '') ? (raw as Department) : null
}

export function parseViewState(search: string): ViewState {
  const params = new URLSearchParams(search)
  const state: ViewState = {
    view: parseView(params.get('view')),
    month: parseMonth(params.get('month')),
    week: parseWeek(params.get('week')),
    day: parseDay(params.get('day')),
    filters: parseHidden(params.get('hide'), params.get('q') ?? ''),
    gapMinDays: parseGap(params.get('gap')),
    department: parseDepartment(params.get('dept')),
  }
  // Month, week and day are always in step. The Day view's day wins, the Week view's week wins, and in every
  // other view the month wins.
  if (state.view === 'day') return changeDay(state, state.day)
  return state.view === 'week' ? changeWeek(state, state.week) : changeMonth(state, state.month)
}

/** Everything that is switched off, as the `hide` list: categories, then training, impacts and statuses. */
function hiddenList(filters: EventFilters): string[] {
  return [
    ...filters.hiddenCategories,
    ...(filters.hideTraining ? ['training'] : []),
    ...filters.hiddenImpacts,
    ...filters.hiddenStatuses,
  ]
}

/** The query string without the leading '?'. Parameters at their default are left out. */
export function serializeViewState(state: ViewState, isSample: boolean): string {
  const parts: string[] = []
  if (isSample) parts.push('sample')
  if (state.view !== DEFAULT_VIEW_STATE.view) parts.push(`view=${state.view}`)
  if (state.month !== DEFAULT_VIEW_STATE.month) parts.push(`month=${state.month + 1}`)
  if (state.week !== DEFAULT_VIEW_STATE.week) parts.push(`week=${state.week}`)
  if (state.day !== DEFAULT_VIEW_STATE.day) parts.push(`day=${state.day}`)
  if (state.department !== null) parts.push(`dept=${encodeURIComponent(state.department)}`)
  const hidden = hiddenList(state.filters)
  if (hidden.length > 0) parts.push(`hide=${hidden.join(',')}`)
  if (state.filters.query !== '') parts.push(`q=${encodeURIComponent(state.filters.query)}`)
  if (state.gapMinDays !== DEFAULT_GAP_MIN_DAYS) parts.push(`gap=${state.gapMinDays}`)
  return parts.join('&')
}

/** The month a week belongs to: the month of its Thursday, clamped into 2027. */
function monthOfWeek(monday: string): number {
  const thursday = addDaysIso(monday, 3)
  if (thursday < YEAR_START) return 0
  if (thursday > YEAR_END) return 11
  return parseISO(thursday).getMonth()
}

/** 0-based month of a YYYY-MM-DD date. */
function monthOf(iso: string): number {
  return parseISO(iso).getMonth()
}

/**
 * Shows `month` (0-based). The week moves to the week holding the 1st when it
 * doesn't touch the month, so the Week view follows the Month view. The day
 * stays when it is in the month, and otherwise becomes the 1st.
 */
export function changeMonth(state: ViewState, month: number): ViewState {
  const day = monthOf(state.day) === month ? state.day : firstOfMonth(month)
  if (weekTouchesMonth(state.week, month)) return { ...state, month, day }
  return { ...state, month, day, week: mondayOf(firstOfMonth(month)) }
}

/**
 * Shows the week holding `iso`. The month stays when the week still touches it
 * (a week across two months keeps the month you came from); otherwise it
 * becomes the month of the week's Thursday. The day stays when it is in the
 * week, and otherwise becomes the week's first day in that month.
 */
export function changeWeek(state: ViewState, iso: string): ViewState {
  const week = clampWeek(mondayOf(iso))
  const month = weekTouchesMonth(week, state.month) ? state.month : monthOfWeek(week)
  const days = weekDays(week).filter(isInYear)
  const day = days.includes(state.day) ? state.day : (days.find((date) => monthOf(date) === month) ?? YEAR_START)
  return { ...state, week, month, day }
}

/** Shows the day `iso` (kept inside 2027), with its week and month. */
export function changeDay(state: ViewState, iso: string): ViewState {
  const day = iso < YEAR_START ? YEAR_START : iso > YEAR_END ? YEAR_END : iso
  return { ...state, day, week: mondayOf(day), month: monthOf(day) }
}

/**
 * Changes only the view. Month, week and day are already in step (changeMonth,
 * changeWeek, changeDay and parseViewState keep them so), so every view opens
 * where the user last was.
 */
export function switchView(state: ViewState, view: View): ViewState {
  return { ...state, view }
}

/** Week view on the week holding `iso`. */
export function openWeek(state: ViewState, iso: string): ViewState {
  return { ...changeWeek(state, iso), view: 'week' }
}

/** Day view on `iso`. */
export function openDay(state: ViewState, iso: string): ViewState {
  return { ...changeDay(state, iso), view: 'day' }
}

/**
 * The day a new event starts on when it is added from the edit bar: the day in
 * the Day view, the week's Monday in the Week view (1 January for the first
 * week), otherwise the 1st of the current month.
 */
export function contextDate(state: ViewState): string {
  if (state.view === 'day') return state.day
  if (state.view === 'week') return state.week < YEAR_START ? YEAR_START : state.week
  return firstOfMonth(state.month)
}
```

**f. `src/views/viewState.test.ts`** (full file)
```ts
import { describe, expect, it } from 'vitest'
import { FIRST_WEEK, LAST_WEEK } from '../domain/calendar'
import { DEFAULT_GAP_MIN_DAYS } from '../domain/gaps'
import { NO_FILTERS } from '../domain/filters'
import {
  DEFAULT_VIEW_STATE,
  changeDay,
  changeMonth,
  changeWeek,
  contextDate,
  openDay,
  openWeek,
  parseViewState,
  serializeViewState,
  switchView,
  type ViewState,
} from './viewState'

describe('parseViewState', () => {
  it('returns the defaults for an empty query string', () => {
    expect(parseViewState('')).toEqual(DEFAULT_VIEW_STATE)
  })

  it('reads the view and the month (1-based in the URL)', () => {
    const state = parseViewState('?view=month&month=3')
    expect(state.view).toBe('month')
    expect(state.month).toBe(2)
  })

  it('snaps a week to its Monday', () => {
    expect(parseViewState('?view=week&week=2027-03-17').week).toBe('2027-03-15')
  })

  it('clamps weeks into 2027 and rejects invalid dates', () => {
    expect(parseViewState('?view=week&week=2026-12-01').week).toBe(FIRST_WEEK)
    expect(parseViewState('?view=week&week=2028-01-05').week).toBe(LAST_WEEK)
    expect(parseViewState('?view=week&week=2027-02-30').week).toBe(FIRST_WEEK)
  })

  it('reads the switches that are off from one hide list, in enum order, dropping unknown values', () => {
    const state = parseViewState('?hide=sport,bogus,peak,training,concert,sport,tbc,low')
    expect(state.filters).toEqual({
      hiddenCategories: ['concert', 'sport'],
      hiddenImpacts: ['low', 'peak'],
      hiddenStatuses: ['tbc'],
      hideTraining: true,
      query: '',
    })
  })

  it("ignores Phase 4's show-only parameters", () => {
    expect(parseViewState('?cat=cruise&impact=high&status=tbc').filters).toEqual(NO_FILTERS)
  })

  it('falls back to the defaults for unknown or out-of-range values', () => {
    expect(parseViewState('?view=nope&month=13&gap=4')).toEqual(DEFAULT_VIEW_STATE)
  })

  it('reads the gap length, 3 or 7', () => {
    expect(parseViewState('?gap=3').gapMinDays).toBe(3)
    expect(parseViewState('?gap=7').gapMinDays).toBe(7)
    expect(parseViewState('?gap=7').gapMinDays).not.toBe(DEFAULT_GAP_MIN_DAYS)
  })

  it('puts month and week in step: the week wins in the Week view, the month everywhere else', () => {
    expect(parseViewState('?view=week&week=2027-06-23')).toMatchObject({ week: '2027-06-21', month: 5 })
    expect(parseViewState('?view=month&month=6')).toMatchObject({ month: 5, week: '2027-05-31' })
    expect(parseViewState('?month=3&week=2027-03-29')).toMatchObject({ month: 2, week: '2027-03-29' })
  })

  it('puts the day in step too: the day wins in the Day view', () => {
    expect(parseViewState('?view=day&day=2027-06-12&month=2')).toMatchObject({
      day: '2027-06-12',
      week: '2027-06-07',
      month: 5,
    })
    expect(parseViewState('?view=month&month=6&day=2027-03-03')).toMatchObject({ month: 5, day: '2027-06-01' })
    expect(parseViewState('?view=week&week=2027-06-07&day=2027-06-10')).toMatchObject({ day: '2027-06-10' })
  })

  it('reads only real days of 2027', () => {
    expect(parseViewState('?view=day&day=2027-02-30').day).toBe('2027-01-01')
    expect(parseViewState('?view=day&day=2028-01-01').day).toBe('2027-01-01')
  })

  it('decodes the search text', () => {
    expect(parseViewState('?q=Bord%20G%C3%A1is').filters.query).toBe('Bord Gáis')
  })

  it('reads the training view and its department', () => {
    const state = parseViewState('?view=training&month=6&dept=Rock%20Shop')
    expect(state).toMatchObject({ view: 'training', month: 5, department: 'Rock Shop' })
    const training: ViewState = { ...DEFAULT_VIEW_STATE, view: 'training', month: 5, department: 'Rock Shop' }
    expect(serializeViewState(training, false)).toBe('view=training&month=6&dept=Rock%20Shop')
  })

  it('reads a plus-encoded department and drops unknown ones', () => {
    expect(parseViewState('?dept=Rock+Shop').department).toBe('Rock Shop')
    expect(parseViewState('?dept=Kitchen').department).toBeNull()
  })
})

describe('serializeViewState', () => {
  it('writes nothing for the defaults', () => {
    expect(serializeViewState(DEFAULT_VIEW_STATE, false)).toBe('')
  })

  it('writes a bare sample flag for sample data', () => {
    expect(serializeViewState(DEFAULT_VIEW_STATE, true)).toBe('sample')
  })

  it('writes the month view for March on sample data', () => {
    const state: ViewState = { ...DEFAULT_VIEW_STATE, view: 'month', month: 2 }
    expect(serializeViewState(state, true)).toBe('sample&view=month&month=3')
  })

  it('encodes the search text and keeps commas unencoded', () => {
    const state: ViewState = {
      ...DEFAULT_VIEW_STATE,
      filters: { ...NO_FILTERS, query: 'Bord Gáis', hiddenCategories: ['concert', 'sport'] },
    }
    const text = serializeViewState(state, false)
    expect(text).toContain('q=Bord%20G%C3%A1is')
    expect(text).toContain('hide=concert,sport')
  })

  it('writes the switches that are off as one hide list: categories, training, impacts, statuses', () => {
    const state: ViewState = {
      ...DEFAULT_VIEW_STATE,
      filters: { ...NO_FILTERS, hiddenCategories: ['cruise'], hideTraining: true, hiddenImpacts: ['low'], hiddenStatuses: ['placeholder'] },
    }
    expect(serializeViewState(state, true)).toBe('sample&hide=cruise,training,low,placeholder')
  })

  it('writes the Day view and its day', () => {
    expect(serializeViewState(openDay(DEFAULT_VIEW_STATE, '2027-06-12'), false)).toBe(
      'view=day&month=6&week=2027-06-07&day=2027-06-12',
    )
  })

  it('survives a round trip with every field set', () => {
    const state: ViewState = {
      view: 'week',
      month: 5,
      week: '2027-06-21',
      day: '2027-06-23',
      filters: {
        hiddenCategories: ['concert', 'tourism_peak'],
        hiddenImpacts: ['high', 'peak'],
        hiddenStatuses: ['tbc'],
        hideTraining: true,
        query: 'a&b c+d',
      },
      gapMinDays: 7,
      department: 'Rock Shop',
    }
    expect(parseViewState('?' + serializeViewState(state, false))).toEqual(state)
  })
})

describe('changeMonth', () => {
  it('moves the week to the week holding the 1st when the week is outside the month', () => {
    expect(changeMonth(DEFAULT_VIEW_STATE, 2)).toMatchObject({ month: 2, week: '2027-03-01' })
  })

  it('keeps the week when it already touches the month', () => {
    expect(changeMonth({ ...DEFAULT_VIEW_STATE, week: '2027-03-29' }, 2).week).toBe('2027-03-29')
  })

  it('keeps the day when it is in the month, and otherwise moves it to the 1st', () => {
    const june12 = changeDay(DEFAULT_VIEW_STATE, '2027-06-12')
    expect(changeMonth(june12, 5).day).toBe('2027-06-12')
    expect(changeMonth(june12, 6).day).toBe('2027-07-01')
  })
})

describe('changeWeek', () => {
  it('snaps to the Monday and takes the month of the Thursday', () => {
    expect(changeWeek(DEFAULT_VIEW_STATE, '2027-03-31')).toMatchObject({ week: '2027-03-29', month: 3 })
  })

  it('keeps the month while the week still touches it', () => {
    expect(changeWeek({ ...DEFAULT_VIEW_STATE, month: 2 }, '2027-03-31')).toMatchObject({ week: '2027-03-29', month: 2 })
  })

  it('clamps into the weeks of 2027', () => {
    expect(changeWeek(DEFAULT_VIEW_STATE, '2026-12-01').week).toBe(FIRST_WEEK)
    expect(changeWeek(DEFAULT_VIEW_STATE, '2028-01-05')).toMatchObject({ week: LAST_WEEK, month: 11 })
  })

  it('keeps the day when it is in the week, and otherwise takes its first day in the month', () => {
    const june12 = changeDay(DEFAULT_VIEW_STATE, '2027-06-12')
    expect(changeWeek(june12, '2027-06-09').day).toBe('2027-06-12')
    expect(changeWeek(june12, '2027-06-16').day).toBe('2027-06-14')
    // The week of 31 May keeps June (it touches it), so its day is 1 June, not Monday 31 May.
    expect(changeWeek(june12, '2027-05-31')).toMatchObject({ month: 5, day: '2027-06-01' })
    expect(changeWeek(DEFAULT_VIEW_STATE, FIRST_WEEK).day).toBe('2027-01-01')
  })
})

describe('changeDay and openDay', () => {
  it('moves the week and the month with the day', () => {
    expect(changeDay(DEFAULT_VIEW_STATE, '2027-03-31')).toMatchObject({ day: '2027-03-31', week: '2027-03-29', month: 2 })
    expect(changeDay(DEFAULT_VIEW_STATE, '2027-01-01')).toMatchObject({ week: FIRST_WEEK, month: 0 })
  })

  it('keeps the day inside 2027', () => {
    expect(changeDay(DEFAULT_VIEW_STATE, '2026-12-31').day).toBe('2027-01-01')
    expect(changeDay(DEFAULT_VIEW_STATE, '2028-01-01').day).toBe('2027-12-31')
  })

  it('opens the Day view, and the other views follow it', () => {
    const day = openDay({ ...DEFAULT_VIEW_STATE, view: 'week' }, '2027-09-25')
    expect(day).toMatchObject({ view: 'day', day: '2027-09-25' })
    expect(switchView(day, 'week').week).toBe('2027-09-20')
    expect(switchView(day, 'month').month).toBe(8)
  })
})

describe('switchView', () => {
  it('changes only the view', () => {
    const state: ViewState = { ...DEFAULT_VIEW_STATE, month: 5, week: '2027-05-31' }
    for (const view of ['year', 'month', 'week', 'day', 'training', 'dashboard'] as const) {
      expect(switchView(state, view)).toEqual({ ...state, view })
    }
  })

  it('comes back to the month you left (R4 fix)', () => {
    const june = changeMonth({ ...DEFAULT_VIEW_STATE, view: 'month' }, 5)
    const back = switchView(switchView(june, 'year'), 'month')
    expect(back.month).toBe(5)
    expect(switchView(june, 'week').week).toBe('2027-05-31')
  })

  it('comes back to the week you left (R4 fix)', () => {
    const week = changeWeek({ ...DEFAULT_VIEW_STATE, view: 'week' }, '2027-02-08')
    expect(switchView(switchView(week, 'dashboard'), 'week').week).toBe('2027-02-08')
    expect(switchView(week, 'month').month).toBe(1)
  })

  it('keeps March after opening the week of 31 March from the March view (R4 fix)', () => {
    const march = changeMonth({ ...DEFAULT_VIEW_STATE, view: 'month' }, 2)
    expect(switchView(openWeek(march, '2027-03-31'), 'month').month).toBe(2)
  })
})

describe('openWeek', () => {
  it('opens the week view on the Monday of the clicked day', () => {
    expect(openWeek(DEFAULT_VIEW_STATE, '2027-06-26')).toMatchObject({ view: 'week', week: '2027-06-21', month: 5 })
  })
})

describe('contextDate', () => {
  it('is the 1st of the month outside the Week view', () => {
    expect(contextDate(DEFAULT_VIEW_STATE)).toBe('2027-01-01')
    expect(contextDate({ ...DEFAULT_VIEW_STATE, month: 5 })).toBe('2027-06-01')
  })

  it('is the day in the Day view', () => {
    expect(contextDate(openDay(DEFAULT_VIEW_STATE, '2027-06-12'))).toBe('2027-06-12')
  })

  it('is the Monday in the Week view, and 1 January for the first week', () => {
    expect(contextDate({ ...DEFAULT_VIEW_STATE, view: 'week', week: '2027-03-15', month: 2 })).toBe('2027-03-15')
    expect(contextDate({ ...DEFAULT_VIEW_STATE, view: 'week' })).toBe('2027-01-01')
  })
})
```

**g. `src/data/clock.ts`** (diff)
```diff
--- a/src/data/clock.ts
+++ b/src/data/clock.ts
@@ -1,3 +1,5 @@
+import { format } from 'date-fns'
+
 /*
  * The only place that reads the clock or makes ids. Domain code takes these
  * values as arguments, so it stays pure and testable.
@@ -8,6 +10,11 @@ export function nowIso(): string {
   return new Date().toISOString()
 }
 
+/** Today in local time, YYYY-MM-DD (the "Printed" date on prints). */
+export function todayIso(): string {
+  return format(new Date(), 'yyyy-MM-dd')
+}
+
 /**
  * A new row id (a v4 UUID, as the schemas require). crypto.randomUUID exists only
  * on HTTPS and localhost, so a phone testing the dev server over the LAN (plain
```

**h. `src/data/clock.test.ts`** (diff)
```diff
--- a/src/data/clock.test.ts
+++ b/src/data/clock.test.ts
@@ -1,6 +1,6 @@
 import { afterEach, describe, expect, it, vi } from 'vitest'
 import { z } from 'zod'
-import { newId, nowIso } from './clock'
+import { newId, nowIso, todayIso } from './clock'
 
 const realCrypto = globalThis.crypto
 
@@ -11,6 +11,10 @@ describe('clock', () => {
     expect(z.iso.datetime({ offset: true }).safeParse(nowIso()).success).toBe(true)
   })
 
+  it("gives today's date as YYYY-MM-DD", () => {
+    expect(todayIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
+  })
+
   it('makes v4 UUIDs', () => {
     expect(z.uuidv4().safeParse(newId()).success).toBe(true)
   })
```

**i. `src/views/print.ts`** (full file, new)
```ts
import { format, parseISO } from 'date-fns'
import { formatDayLong, formatWeekTitle } from '../domain/calendar'
import type { EventFilters } from '../domain/filters'
import { CATEGORY_LABEL, IMPACT_LABEL, MONTH_NAMES, STATUS_LABEL } from '../domain/labels'
import type { View, ViewState } from './viewState'

/*
 * Printing (user, 4 Dec 2026). A print is what the screen shows, so it follows
 * the switches and the search. These pure helpers pick the paper and write the
 * print header; App.tsx renders them, and src/theme/print.css does the rest.
 */

export const PAPERS = ['A4', 'A3'] as const
export type Paper = (typeof PAPERS)[number]

export interface PageSetup {
  paper: Paper
  orientation: 'portrait' | 'landscape'
}

/** Paper sides in mm. */
const PAPER_MM: Record<Paper, { short: number; long: number }> = {
  A4: { short: 210, long: 297 },
  A3: { short: 297, long: 420 },
}

export const PRINT_MARGIN_MM = 10

/** The views with a Print button. The Dashboard has none. */
export function isPrintable(view: View): boolean {
  return view !== 'dashboard'
}

/** Day on A4 portrait; Week, Month and Training on A4 landscape; Year on A4 or A3 landscape. */
export function pageSetup(view: View, yearPaper: Paper): PageSetup {
  if (view === 'year') return { paper: yearPaper, orientation: 'landscape' }
  if (view === 'day' || view === 'dashboard') return { paper: 'A4', orientation: 'portrait' }
  return { paper: 'A4', orientation: 'landscape' }
}

/** "A4 landscape" */
export function pageLabel(setup: PageSetup): string {
  return `${setup.paper} ${setup.orientation}`
}

/**
 * The @page rule for the current view, plus the printable height that the poster
 * sizes itself by (--print-area-height, used in print.css).
 */
export function pageCss(setup: PageSetup): string {
  const sides = PAPER_MM[setup.paper]
  const height = (setup.orientation === 'portrait' ? sides.long : sides.short) - 2 * PRINT_MARGIN_MM
  return (
    `@page { size: ${setup.paper} ${setup.orientation}; margin: ${PRINT_MARGIN_MM}mm; }\n` +
    `@media print { :root { --print-area-height: ${height}mm; } }`
  )
}

/** The first header line after "HRC Dublin 2027": the view and its dates. */
export function printTitle(state: ViewState): string {
  switch (state.view) {
    case 'year':
      return 'Year 2027'
    case 'month':
      return `${MONTH_NAMES[state.month]} 2027`
    case 'week':
      return formatWeekTitle(state.week)
    case 'day':
      return `${formatDayLong(state.day)} 2027`
    case 'training':
      return `Training · ${MONTH_NAMES[state.month]} 2027`
    case 'dashboard':
      return 'Dashboard'
  }
}

/** What the switches hide, in the switch bar's order, e.g. ["Cruise", "Training", "Low impact", "TBC"]. */
export function hiddenLabels(filters: EventFilters): string[] {
  return [
    ...filters.hiddenCategories.map((category) => CATEGORY_LABEL[category]),
    ...(filters.hideTraining ? ['Training'] : []),
    ...filters.hiddenImpacts.map((impact) => `${IMPACT_LABEL[impact]} impact`),
    ...filters.hiddenStatuses.map((status) => STATUS_LABEL[status]),
  ]
}

/**
 * The second header line: what the page leaves out, and the date it was printed.
 * The Training view ignores the switches and names its departments instead.
 */
export function printScope(state: ViewState, today: string): string {
  const parts: string[] = []
  if (state.view === 'training') {
    if (state.department === null) parts.push('Every department')
    else parts.push(state.department === 'All' ? 'Department: All' : `Departments: ${state.department} and All`)
  } else {
    const hidden = hiddenLabels(state.filters)
    parts.push(hidden.length > 0 ? `Hidden: ${hidden.join(', ')}` : 'Everything shown')
    const query = state.filters.query.trim()
    if (query !== '') parts.push(`Search: “${query}”`)
  }
  parts.push(`Printed ${format(parseISO(today), 'd MMMM yyyy')}`)
  return parts.join(' · ')
}
```

**j. `src/views/print.test.ts`** (full file, new)
```ts
import { describe, expect, it } from 'vitest'
import { NO_FILTERS } from '../domain/filters'
import { hiddenLabels, isPrintable, pageCss, pageLabel, pageSetup, printScope, printTitle } from './print'
import { DEFAULT_VIEW_STATE, changeMonth, changeWeek, openDay, type ViewState } from './viewState'

describe('pageSetup', () => {
  it('prints the Day view on A4 portrait, and Week, Month and Training on A4 landscape', () => {
    expect(pageSetup('day', 'A3')).toEqual({ paper: 'A4', orientation: 'portrait' })
    for (const view of ['week', 'month', 'training'] as const) {
      expect(pageSetup(view, 'A3')).toEqual({ paper: 'A4', orientation: 'landscape' })
    }
  })

  it('prints the Year on the chosen paper, landscape', () => {
    expect(pageLabel(pageSetup('year', 'A4'))).toBe('A4 landscape')
    expect(pageLabel(pageSetup('year', 'A3'))).toBe('A3 landscape')
  })

  it('has no Print button on the Dashboard', () => {
    expect(isPrintable('dashboard')).toBe(false)
    expect(isPrintable('training')).toBe(true)
  })
})

describe('pageCss', () => {
  it('writes the @page rule and the printable height', () => {
    expect(pageCss({ paper: 'A4', orientation: 'landscape' })).toBe(
      '@page { size: A4 landscape; margin: 10mm; }\n@media print { :root { --print-area-height: 190mm; } }',
    )
    expect(pageCss({ paper: 'A3', orientation: 'landscape' })).toContain('--print-area-height: 277mm')
    expect(pageCss({ paper: 'A4', orientation: 'portrait' })).toContain('--print-area-height: 277mm')
  })
})

describe('printTitle', () => {
  it('names the view and its dates', () => {
    const june: ViewState = changeMonth(DEFAULT_VIEW_STATE, 5)
    expect(printTitle(DEFAULT_VIEW_STATE)).toBe('Year 2027')
    expect(printTitle({ ...june, view: 'month' })).toBe('June 2027')
    expect(printTitle({ ...changeWeek(june, '2027-06-09'), view: 'week' })).toBe('Week of 7 June 2027')
    expect(printTitle(openDay(june, '2027-06-12'))).toBe('Saturday 12 June 2027')
    expect(printTitle({ ...june, view: 'training' })).toBe('Training · June 2027')
  })
})

describe('printScope', () => {
  it('says when everything is shown, and the print date', () => {
    expect(printScope(DEFAULT_VIEW_STATE, '2026-12-04')).toBe('Everything shown · Printed 4 December 2026')
  })

  it('lists what is hidden in the switch bar order, and the search', () => {
    const filters = {
      ...NO_FILTERS,
      hiddenStatuses: ['placeholder' as const],
      hiddenImpacts: ['low' as const],
      hideTraining: true,
      hiddenCategories: ['cruise' as const, 'tourism_peak' as const],
      query: ' arena ',
    }
    expect(hiddenLabels(filters)).toEqual(['Cruise', 'Tourism peak', 'Training', 'Low impact', 'Placeholder'])
    expect(printScope({ ...DEFAULT_VIEW_STATE, filters }, '2027-01-15')).toBe(
      'Hidden: Cruise, Tourism peak, Training, Low impact, Placeholder · Search: “arena” · Printed 15 January 2027',
    )
  })

  it('names the departments in the Training view, which ignores the switches', () => {
    const training: ViewState = { ...DEFAULT_VIEW_STATE, view: 'training', filters: { ...NO_FILTERS, hideTraining: true } }
    expect(printScope(training, '2026-12-04')).toBe('Every department · Printed 4 December 2026')
    expect(printScope({ ...training, department: 'Bar' }, '2026-12-04')).toBe(
      'Departments: Bar and All · Printed 4 December 2026',
    )
    expect(printScope({ ...training, department: 'All' }, '2026-12-04')).toBe('Department: All · Printed 4 December 2026')
  })
})
```

**k. `src/App.tsx`** (diff). The Training switch empties the calendar views of sessions, and the Training view has no switch bar.
```diff
--- a/src/App.tsx
+++ b/src/App.tsx
@@ -72,6 +72,9 @@ function App() {
   // Clashes use every live event, so a filter never hides one.
   const clashes = useMemo(() => trainingClashes(events, trainings), [events, trainings])
   const shown = useMemo(() => filterEvents(events, state.filters), [events, state.filters])
+  // The Training switch empties the calendar views of sessions. The Training view, the Dashboard and the clashes
+  // always use every session.
+  const shownTrainings = state.filters.hideTraining ? [] : trainings
   // Gaps and quiet weekends always use every event, so filters never invent quiet days.
   const gaps = useMemo(() => findGaps(events, state.gapMinDays), [events, state.gapMinDays])
   const weekends = useMemo(() => quietWeekends(events), [events])
@@ -188,7 +191,10 @@ function App() {
     <main className="min-h-dvh bg-ink p-4">
       <AppBar view={state.view} onViewChange={setView} isSample={data.isSample} />
       <DataWarnings errors={data.errors} />
-      <FilterBar filters={state.filters} onChange={setFilters} shownCount={shown.length} totalCount={events.length} />
+      {/* The Training view always shows every session and is busy from every event, so it has no switches. */}
+      {state.view !== 'training' && (
+        <FilterBar filters={state.filters} onChange={setFilters} shownCount={shown.length} totalCount={events.length} />
+      )}
 
       <CalendarDnd
         events={events}
@@ -210,7 +216,7 @@ function App() {
         {state.view === 'year' && (
           <YearPoster
             events={shown}
-            trainings={trainings}
+            trainings={shownTrainings}
             clashes={clashes}
             isSample={data.isSample}
             onOpenEvent={openEvent}
@@ -220,7 +226,7 @@ function App() {
           <MonthView
             month={state.month}
             events={shown}
-            trainings={trainings}
+            trainings={shownTrainings}
             gaps={gaps}
             gapMinDays={state.gapMinDays}
             clashes={clashes}
@@ -234,7 +240,7 @@ function App() {
           <WeekView
             weekStart={state.week}
             events={shown}
-            trainings={trainings}
+            trainings={shownTrainings}
             gaps={gaps}
             clashes={clashes}
             onWeekChange={(week) => setState((current) => changeWeek(current, week))}
```

**l. `src/App.test.tsx`** (diff). A new `describe` at the end of the file. Step 3 adds more tests to it.
```diff
--- a/src/App.test.tsx
+++ b/src/App.test.tsx
@@ -157,3 +157,25 @@ describe('App training', () => {
   })
 })
 
+describe('App switches, Day view and printing', () => {
+  beforeEach(() => window.history.replaceState(null, '', '/?sample&view=month&month=6'))
+
+  it('hides a category with its switch and writes it to the URL', () => {
+    render(<App />)
+    fireEvent.click(screen.getByRole('switch', { name: 'Concert' }))
+    expect(screen.queryByRole('button', { name: /^Sample: Arena concert/ })).not.toBeInTheDocument()
+    expect(window.location.search).toContain('hide=concert')
+  })
+
+  it('hides training in the calendar views, but never in the Training view', () => {
+    render(<App />)
+    const briefing = /^Sample: Management briefing, Management/
+    expect(screen.getByRole('button', { name: briefing })).toBeInTheDocument()
+    fireEvent.click(screen.getByRole('switch', { name: 'Training' }))
+    expect(screen.queryByRole('button', { name: briefing })).not.toBeInTheDocument()
+    fireEvent.click(screen.getByRole('button', { name: /^Training$/ }))
+    expect(screen.getByRole('button', { name: briefing })).toBeInTheDocument()
+    // The Training view has no switches: they don't change it.
+    expect(screen.queryByRole('switch')).not.toBeInTheDocument()
+  })
+})
```

**m. `e2e/views.spec.ts`** (diff)
```diff
--- a/e2e/views.spec.ts
+++ b/e2e/views.spec.ts
@@ -49,31 +49,33 @@ test('switches to the week view and the dashboard', async ({ page }) => {
   expect(problems).toEqual([])
 })
 
-test('a category filter narrows the count and keeps the poster visible', async ({ page }) => {
+test('a category switch hides that category and keeps the poster visible', async ({ page }) => {
   const problems = watchProblems(page)
   await page.goto('/?sample')
   await expect(page.getByText('Showing 25 of 25 events')).toBeVisible()
 
-  await page.getByRole('button', { name: 'Cruise', exact: true }).click()
-  await expect(page.getByText('Showing 1 of 25 events')).toBeVisible()
+  await page.getByRole('switch', { name: 'Cruise' }).click()
+  await expect(page.getByRole('switch', { name: 'Cruise' })).toHaveAttribute('aria-checked', 'false')
+  await expect(page.getByText('Showing 24 of 25 events')).toBeVisible()
   await expect(page.getByTestId('year-poster')).toBeVisible()
 
   expect(problems).toEqual([])
 })
 
-test('filters in the URL survive a reload, and the app writes them back (R4)', async ({ page }) => {
+test('switches in the URL survive a reload, and the app writes them back', async ({ page }) => {
   const problems = watchProblems(page)
-  await page.goto('/?sample&cat=cruise&q=sample')
-  await expect(page.getByText('Showing 1 of 25 events')).toBeVisible()
-  await expect(page.getByRole('button', { name: 'Cruise', exact: true })).toHaveAttribute('aria-pressed', 'true')
+  await page.goto('/?sample&hide=cruise&q=sample')
+  await expect(page.getByText('Showing 24 of 25 events')).toBeVisible()
+  await expect(page.getByRole('switch', { name: 'Cruise' })).toHaveAttribute('aria-checked', 'false')
   await expect(page.getByRole('searchbox', { name: 'Search events' })).toHaveValue('sample')
 
-  await page.getByRole('button', { name: 'High', exact: true }).click()
-  await expect(page).toHaveURL(/cat=cruise&impact=high&q=sample/)
+  await page.getByRole('switch', { name: 'Training' }).click()
+  await page.getByRole('switch', { name: 'Low' }).click()
+  await expect(page).toHaveURL(/hide=cruise,training,low&q=sample/)
 
   await page.reload()
-  await expect(page.getByRole('button', { name: 'High', exact: true })).toHaveAttribute('aria-pressed', 'true')
-  await expect(page.getByText('Showing 0 of 25 events')).toBeVisible()
+  await expect(page.getByRole('switch', { name: 'Low' })).toHaveAttribute('aria-checked', 'false')
+  await expect(page.getByText('Showing 19 of 25 events · Training hidden')).toBeVisible()
 
   expect(problems).toEqual([])
 })
```

Run `npm run check`: green with **333 tests**. Commit: `Phase 5V: show/hide switches, day state and print helpers`.

### 2. The print look

**a. `src/theme/tokens.css`** (diff). The `page` token and the light print palette.
```diff
--- a/src/theme/tokens.css
+++ b/src/theme/tokens.css
@@ -4,6 +4,8 @@
  * Impact tints are gold mixed over ink at 20 / 45 / 75 / 100 %.
  */
 @theme {
+  /* The page background. Ink on screen, white in print (below); text on gold fills stays ink. */
+  --color-page: #0a0a0a;
   --color-ink: #0a0a0a;
   --color-panel: #141414;
   --color-line: #2a2a2a;
@@ -48,3 +50,29 @@
   --spacing-poster-band: 0.5cqw;
   --spacing-poster-heat: 0.12cqw;
 }
+
+/*
+ * Light, ink-saving palette for A4 and A3 prints (user, R5): white paper, dark
+ * text, gold shades for impact. Ink stays dark, because it is the text colour on
+ * gold, training and alert fills. Contrast on white: bone 17:1, gold 5.4:1,
+ * gold-soft 7.4:1, alert 4.4:1 (ink on alert 4.5:1). The A1 poster (Phase 7)
+ * keeps black and gold: it is made with screen media.
+ */
+@media print {
+  :root {
+    --color-page: #ffffff;
+    --color-panel: #ffffff;
+    --color-line: #d4d4d4;
+    --color-weekend: #f0f0f0;
+    --color-bone: #1a1a1a;
+    --color-gold: #8a6420;
+    --color-gold-soft: #6f5019;
+    --color-gold-deep: #6f5019;
+    --color-impact-low: #f2e8d2;
+    --color-impact-medium: #e6d2a8;
+    --color-impact-high: #d6b675;
+    --color-impact-peak: #c79a46;
+    --color-gap: #8a8a8a;
+    --color-alert: #cf4f2b;
+  }
+}
```

**b. `src/theme/print.css`** (full file, new)
```css
/*
 * Printing (Phase 5V). The light palette is in tokens.css. The @page rule (paper
 * and orientation per view) and --print-area-height come from pageCss() in
 * src/views/print.ts, which App.tsx renders as a <style>.
 */
@media print {
  /* Fills carry meaning (impact bars, heat strips, training ticks, clashes), so they print. */
  * {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* 75 % of the screen text size: every rem-based size shrinks with it, so a month or a week fits one page. */
  html {
    font-size: 12px;
  }

  /*
   * The poster is as wide as the page allows while its height still fits under
   * the print header (12 mm). A4 and A3 share the poster's shape, so it fills both.
   */
  .poster-frame {
    min-width: 0;
    width: min(100%, calc((var(--print-area-height) - 12mm) * 841 / 594));
    margin-inline: auto;
  }
}
```

**c. `src/index.css`** (full file). Imports `print.css`; the full-height rule becomes screen-only, so a print can run on to a second page instead of being cut.
```css
@import "tailwindcss";
@import "./theme/tokens.css";
@import "./theme/poster.css";
@import "./theme/print.css";

/* Screen only: a print runs on to more pages instead. */
@media screen {
  html,
  body,
  #root {
    height: 100%;
  }
}

body {
  @apply bg-page text-bone font-sans antialiased;
}
```

**d. `src/views/YearPoster.tsx`** (diff). On screen `bg-page` is the same black as `bg-ink`, so the snapshot doesn't change.
```diff
--- a/src/views/YearPoster.tsx
+++ b/src/views/YearPoster.tsx
@@ -41,7 +41,7 @@ interface YearPosterProps {
 export function YearPoster({ events, trainings, clashes, isSample, onOpenEvent }: YearPosterProps) {
   return (
     <div className="poster-frame">
-      <div data-testid="year-poster" className="poster flex flex-col bg-ink p-poster-pad">
+      <div data-testid="year-poster" className="poster flex flex-col bg-page p-poster-pad">
         <PosterHeader isSample={isSample} />
         <WeekdayRow />
         <div className="grid min-h-0 flex-1 grid-rows-[repeat(12,minmax(0,1fr))] gap-poster-gap">
```

**e. `src/components/poster/PosterHeader.tsx`** (diff)
```diff
--- a/src/components/poster/PosterHeader.tsx
+++ b/src/components/poster/PosterHeader.tsx
@@ -6,10 +6,11 @@ export function PosterHeader({ isSample }: PosterHeaderProps) {
   return (
     <header className="flex h-poster-header items-center justify-between">
       <div className="flex items-center gap-poster-pad">
+        {/* The logo is white on black. On a light print it sits on a black badge (ink stays black in print). */}
         <img
           src="/brand/hrc-dublin-logo.svg"
           alt="Hard Rock Cafe Dublin"
-          className="h-poster-logo w-auto"
+          className="h-poster-logo w-auto print:rounded-sm print:bg-ink print:p-poster-gap"
         />
         <div>
           <h1 className="font-display text-poster-title leading-none tracking-widest text-gold uppercase">
```

**f. `src/components/EventChip.tsx`** (diff). On paper a chip wraps instead of cutting its label.
```diff
--- a/src/components/EventChip.tsx
+++ b/src/components/EventChip.tsx
@@ -34,7 +34,7 @@ export function EventChip({ event, label, dayIso, onOpen }: EventChipProps) {
         type="button"
         title={description}
         onClick={() => onOpen(event.id)}
-        className={`block w-full cursor-grab truncate rounded-sm px-1 text-left text-xs focus-visible:outline-2 focus-visible:outline-gold ${look} ${isDragging ? 'opacity-50' : ''}`}
+        className={`block w-full cursor-grab truncate rounded-sm px-1 text-left text-xs print:whitespace-normal focus-visible:outline-2 focus-visible:outline-gold ${look} ${isDragging ? 'opacity-50' : ''}`}
       >
         <span aria-hidden="true">{label}</span>
         <span className="sr-only">{description}</span>
```

**g. `src/components/TrainingChip.tsx`** (diff)
```diff
--- a/src/components/TrainingChip.tsx
+++ b/src/components/TrainingChip.tsx
@@ -36,7 +36,7 @@ export function TrainingChip({ training, clash, label, onOpen }: TrainingChipPro
       type="button"
       title={description}
       onClick={() => onOpen(training.id)}
-      className={`block w-full min-w-0 cursor-grab truncate rounded-sm px-1 text-left text-xs text-ink focus-visible:outline-2 focus-visible:outline-gold ${clash ? 'bg-alert' : 'bg-training'} ${cancelled ? 'line-through opacity-60' : ''} ${isDragging ? 'opacity-50' : ''}`}
+      className={`block w-full min-w-0 cursor-grab truncate rounded-sm px-1 text-left text-xs text-ink print:whitespace-normal print:px-0.5 focus-visible:outline-2 focus-visible:outline-gold ${clash ? 'bg-alert' : 'bg-training'} ${cancelled ? 'line-through opacity-60' : ''} ${isDragging ? 'opacity-50' : ''}`}
     >
       <span aria-hidden="true">{visible}</span>
       <span className="sr-only">{description}</span>
```

**h. `src/components/DataWarnings.tsx`** (diff)
```diff
--- a/src/components/DataWarnings.tsx
+++ b/src/components/DataWarnings.tsx
@@ -11,7 +11,7 @@ export function DataWarnings({ errors }: DataWarningsProps) {
   }
   const count = `${errors.length} ${errors.length === 1 ? 'row' : 'rows'} skipped`
   return (
-    <div role="status" className="mb-4 border border-gold bg-panel p-3 text-bone">
+    <div role="status" className="mb-4 border border-gold bg-panel p-3 text-bone print:hidden">
       <p className="font-medium">{count}</p>
       <details className="mt-2">
         <summary className="cursor-pointer text-gold">Show details</summary>
```

**i. `src/components/EditBar.tsx`** (diff)
```diff
--- a/src/components/EditBar.tsx
+++ b/src/components/EditBar.tsx
@@ -18,7 +18,7 @@ interface EditBarProps {
 /** Add, the Future event chip, Undo and Redo, and the status line. */
 export function EditBar({ canUndo, canRedo, onUndo, onRedo, onAddEvent, onAddFuture, notice }: EditBarProps) {
   return (
-    <div className="mb-4 flex flex-col gap-2">
+    <div className="mb-4 flex flex-col gap-2 print:hidden">
       <div className="flex flex-wrap items-center gap-2">
         <button type="button" onClick={onAddEvent} className={BUTTON}>
           Add event
```

**j. `src/components/MonthNav.tsx`** (diff)
```diff
--- a/src/components/MonthNav.tsx
+++ b/src/components/MonthNav.tsx
@@ -8,7 +8,7 @@ interface MonthNavProps {
   onMonthChange: (month: number) => void
 }
 
-/** The month header shared by the Month and Training views: the title, Previous, Next and a month picker. */
+/** The month header shared by the Month and Training views: the title, Previous, Next and a month picker. Prints only the title. */
 export function MonthNav({ title, month, onMonthChange }: MonthNavProps) {
   return (
     <div className="flex flex-wrap items-center gap-3">
@@ -18,7 +18,7 @@ export function MonthNav({ title, month, onMonthChange }: MonthNavProps) {
         aria-label="Previous month"
         disabled={month === 0}
         onClick={() => onMonthChange(month - 1)}
-        className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold"
+        className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold print:hidden"
       >
         Previous
       </button>
@@ -27,7 +27,7 @@ export function MonthNav({ title, month, onMonthChange }: MonthNavProps) {
         aria-label="Next month"
         disabled={month === 11}
         onClick={() => onMonthChange(month + 1)}
-        className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold"
+        className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold print:hidden"
       >
         Next
       </button>
@@ -35,7 +35,7 @@ export function MonthNav({ title, month, onMonthChange }: MonthNavProps) {
         aria-label="Month"
         value={month}
         onChange={(event) => onMonthChange(Number(event.target.value))}
-        className="border border-line bg-panel px-2 py-1 text-sm text-bone focus-visible:outline-2 focus-visible:outline-gold"
+        className="border border-line bg-panel px-2 py-1 text-sm text-bone focus-visible:outline-2 focus-visible:outline-gold print:hidden"
       >
         {MONTH_NAMES.map((name, index) => (
           <option key={name} value={index}>
```

**k. `src/views/TrainingView.tsx`** (diff). The planner fits the page width in print, and the session list shows names.
```diff
--- a/src/views/TrainingView.tsx
+++ b/src/views/TrainingView.tsx
@@ -66,7 +66,7 @@ export function TrainingView({
     <section className="flex flex-col gap-4">
       <MonthNav title={`Training · ${monthName} 2027`} month={month} onMonthChange={onMonthChange} />
 
-      <div className="flex flex-wrap items-center gap-3">
+      <div className="flex flex-wrap items-center gap-3 print:hidden">
         <button
           type="button"
           onClick={() => onAddTraining(firstOfMonth(month), department ?? undefined)}
@@ -99,11 +99,11 @@ export function TrainingView({
       </div>
 
       <div className="overflow-x-auto">
-        <table className="border-separate border-spacing-0.5 text-sm">
+        <table className="border-separate border-spacing-0.5 text-sm print:w-full print:table-fixed print:border-collapse print:text-xs">
           <caption className="sr-only">{`Training planner, ${monthName} 2027`}</caption>
           <thead>
             <tr>
-              <th scope="col" />
+              <th scope="col" className="print:w-20" />
               {days.map((iso) => {
                 const weekday = isoDay(iso)
                 return (
@@ -111,7 +111,7 @@ export function TrainingView({
                     key={iso}
                     scope="col"
                     aria-label={formatDayLong(iso)}
-                    className={`min-w-12 px-1 font-normal ${weekday >= 6 ? 'bg-weekend' : ''}`}
+                    className={`min-w-12 px-1 font-normal print:min-w-0 print:px-0 ${weekday >= 6 ? 'bg-weekend' : ''}`}
                   >
                     <span className="block tabular-nums">{parseISO(iso).getDate()}</span>
                     <span aria-hidden="true" className="block text-xs text-bone/60">
@@ -130,7 +130,7 @@ export function TrainingView({
               {days.map((iso) => {
                 const impact = dayImpact(events, iso)
                 return (
-                  <td key={iso} className={`h-4 min-w-12 align-middle ${isoDay(iso) >= 6 ? 'bg-weekend' : ''}`}>
+                  <td key={iso} className={`h-4 min-w-12 align-middle print:min-w-0 ${isoDay(iso) >= 6 ? 'bg-weekend' : ''}`}>
                     {impact && (
                       <>
                         <div aria-hidden="true" className={`h-2 ${IMPACT_HEAT[impact]}`} />
@@ -180,7 +180,7 @@ export function TrainingView({
                   <th scope="col" className="py-1 font-normal">Mandatory</th>
                   <th scope="col" className="py-1 font-normal">Status</th>
                   <th scope="col" className="py-1 font-normal">Clash</th>
-                  <th scope="col" className="py-1 font-normal">
+                  <th scope="col" className="py-1 font-normal print:hidden">
                     <span className="sr-only">Actions</span>
                   </th>
                 </tr>
@@ -196,15 +196,21 @@ export function TrainingView({
                       <td className="py-1">{training.title}</td>
                       <td className="py-1">{training.department}</td>
                       <td className="py-1">{training.trainer}</td>
-                      <td className="py-1 tabular-nums">
-                        {training.capacity === undefined
-                          ? `${training.attendees.length}`
-                          : `${training.attendees.length} / ${training.capacity}`}
+                      <td className="py-1">
+                        <span className="tabular-nums">
+                          {training.capacity === undefined
+                            ? `${training.attendees.length}`
+                            : `${training.attendees.length} / ${training.capacity}`}
+                        </span>
+                        {/* Names only on paper, so staff find themselves on the wall copy (user, R5). */}
+                        {training.attendees.length > 0 && (
+                          <span className="hidden text-xs print:block">{training.attendees.join(', ')}</span>
+                        )}
                       </td>
                       <td className="py-1">{training.mandatory ? 'Yes' : ''}</td>
                       <td className="py-1">{TRAINING_STATUS_LABEL[training.status]}</td>
                       <td className="py-1 text-alert">{clash ? `${IMPACT_LABEL[clash]} day` : ''}</td>
-                      <td className="py-1">
+                      <td className="py-1 print:hidden">
                         <div className="flex flex-wrap gap-2">
                           <button
                             type="button"
@@ -256,7 +262,7 @@ function PlannerCell({ iso, department, trainings, clashes, onOpenTraining }: Pl
       ref={setNodeRef}
       data-day={iso}
       data-department={department}
-      className={`min-w-12 border border-line p-0.5 align-top ${weekend ? 'bg-weekend' : 'bg-panel'} ${isOver ? 'outline-2 -outline-offset-2 outline-gold' : ''}`}
+      className={`min-w-12 border border-line p-0.5 align-top print:min-w-0 print:p-0 ${weekend ? 'bg-weekend' : 'bg-panel'} ${isOver ? 'outline-2 -outline-offset-2 outline-gold' : ''}`}
     >
       <div className="flex flex-col gap-0.5">
         {sessions.map((training) => (
```

**l. `src/components/PrintControls.tsx`** (full file, new)
```tsx
import { PAPERS, pageLabel, type PageSetup, type Paper } from '../views/print'
import { BUTTON } from './formStyles'

interface PrintControlsProps {
  /** The paper the current view prints on. */
  setup: PageSetup
  /** Only the Year view lets you choose the paper (A4 or A3). */
  canChoosePaper: boolean
  onPaperChange: (paper: Paper) => void
  onPrint: () => void
}

/** The Print button and the paper it prints on. Never printed itself. */
export function PrintControls({ setup, canChoosePaper, onPaperChange, onPrint }: PrintControlsProps) {
  return (
    <div className="ml-auto flex items-center gap-2 print:hidden">
      {canChoosePaper ? (
        <select
          aria-label="Paper"
          value={setup.paper}
          onChange={(event) => onPaperChange(event.target.value as Paper)}
          className="border border-line bg-panel px-2 py-1 text-sm text-bone focus-visible:outline-2 focus-visible:outline-gold"
        >
          {PAPERS.map((paper) => (
            <option key={paper} value={paper}>
              {`${paper} landscape`}
            </option>
          ))}
        </select>
      ) : (
        <span id="print-paper" className="text-sm text-bone/70">
          {pageLabel(setup)}
        </span>
      )}
      <button
        type="button"
        aria-describedby={canChoosePaper ? undefined : 'print-paper'}
        onClick={onPrint}
        className={BUTTON}
      >
        Print
      </button>
    </div>
  )
}
```

**m. `src/components/PrintHeader.tsx`** (full file, new)
```tsx
interface PrintHeaderProps {
  /** The view and its dates, e.g. "June 2027". */
  title: string
  /** What is hidden and when it was printed. */
  scope: string
}

/**
 * Only on paper: the first lines of every print. It names the view and its
 * dates, what the switches hide, and the print date. Kept under 12 mm high,
 * the room print.css leaves above the poster.
 */
export function PrintHeader({ title, scope }: PrintHeaderProps) {
  return (
    <div className="mb-2 hidden border-b border-line pb-1 print:block">
      <p className="font-display text-base uppercase tracking-widest text-gold">{`HRC Dublin 2027 · ${title}`}</p>
      <p className="text-xs text-bone/70">{scope}</p>
    </div>
  )
}
```

`PrintControls` and `PrintHeader` are used from step 3 on.

Run `npm run check`: green with **333 tests**. Commit: `Phase 5V: light print style and print-only header`.

### 3. The Day view and App wiring

**a. `src/views/DayView.tsx`** (full file, new)
```tsx
import { useDroppable } from '@dnd-kit/core'
import { dayDropId, type DropData } from '../components/dragDrop'
import { IMPACT_FILL, IMPACT_HEAT } from '../components/poster/impactStyles'
import { YEAR_END, YEAR_START, addDaysIso, eventsOnDay, formatDayLong, isIsoDate, trainingsOnDay } from '../domain/calendar'
import { gapOn, type Gap } from '../domain/gaps'
import { CATEGORY_LABEL, IMPACT_LABEL, STATUS_LABEL, TRAINING_STATUS_LABEL } from '../domain/labels'
import { dayImpact, formatDateRange } from '../domain/poster'
import type { ClashLevel } from '../domain/training'
import type { CalendarEvent, Training } from '../domain/types'

const NAV_BUTTON =
  'border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold print:hidden'
const SECTION_HEADING = 'font-display text-lg uppercase tracking-widest text-gold'
const TITLE_BUTTON = 'text-left font-semibold text-bone hover:text-gold focus-visible:outline-2 focus-visible:outline-gold'

interface DayViewProps {
  /** YYYY-MM-DD inside 2027. */
  day: string
  /** The events the switches and the search let through. */
  events: CalendarEvent[]
  /** The sessions to show: none while Training is switched off. */
  trainings: Training[]
  /** True while Training is switched off: the Training section is left out. */
  trainingHidden: boolean
  gaps: Gap[]
  gapMinDays: number
  clashes: ReadonlyMap<string, ClashLevel>
  onDayChange: (iso: string) => void
  onOpenEvent: (id: string) => void
  onOpenTraining: (id: string) => void
}

/**
 * One day in full, for planning a shift: how busy it is, every event with its
 * details, and every training session with its attendees. Prints on A4 portrait.
 */
export function DayView({
  day,
  events,
  trainings,
  trainingHidden,
  gaps,
  gapMinDays,
  clashes,
  onDayChange,
  onOpenEvent,
  onOpenTraining,
}: DayViewProps) {
  const data: DropData = { iso: day }
  const { setNodeRef, isOver } = useDroppable({ id: dayDropId(day), data })
  const impact = dayImpact(events, day)
  const gap = gapOn(gaps, day)
  const dayEvents = eventsOnDay(events, day)
  const sessions = trainingsOnDay(trainings, day)

  return (
    <section
      ref={setNodeRef}
      data-day={day}
      className={`flex flex-col gap-5 ${isOver ? 'outline-2 outline-offset-4 outline-gold' : ''}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto font-display text-3xl uppercase tracking-widest text-gold">{`${formatDayLong(day)} 2027`}</h1>
        <button
          type="button"
          disabled={day <= YEAR_START}
          onClick={() => onDayChange(addDaysIso(day, -1))}
          className={NAV_BUTTON}
        >
          Previous day
        </button>
        <button
          type="button"
          disabled={day >= YEAR_END}
          onClick={() => onDayChange(addDaysIso(day, 1))}
          className={NAV_BUTTON}
        >
          Next day
        </button>
        <input
          type="date"
          aria-label="Day"
          min={YEAR_START}
          max={YEAR_END}
          value={day}
          onChange={(event) => {
            if (isIsoDate(event.target.value)) onDayChange(event.target.value)
          }}
          className="border border-line bg-panel px-2 py-1 text-sm text-bone scheme-dark focus-visible:outline-2 focus-visible:outline-gold print:hidden"
        />
      </div>

      <div className="flex flex-col gap-1 text-sm">
        <p className="flex items-center gap-2">
          {impact && <span aria-hidden="true" className={`inline-block h-3 w-8 ${IMPACT_HEAT[impact]}`} />}
          {impact ? `Busy level: ${IMPACT_LABEL[impact]}` : 'Busy level: no events'}
        </p>
        {gap && (
          <p className="text-bone/70">
            {`Opportunity: part of a ${gap.days}-day run (${formatDateRange(gap.start, gap.end)}) with no High or Peak event. Gaps of ${gapMinDays} or more days count.`}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <h2 className={SECTION_HEADING}>Events</h2>
        {dayEvents.length === 0 ? (
          <p className="text-sm text-bone/70">No events on this day.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {dayEvents.map((event) => (
              <li key={event.id} className="flex flex-col gap-1 border border-line bg-panel p-3 text-sm break-inside-avoid">
                <button type="button" aria-label={`Edit ${event.title}`} onClick={() => onOpenEvent(event.id)} className={TITLE_BUTTON}>
                  {event.title}
                </button>
                <p className="text-bone/70">
                  {[formatDateRange(event.start_date, event.end_date), event.venue, CATEGORY_LABEL[event.category]]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <p className="flex flex-wrap items-center gap-2">
                  <span className={`px-1 text-xs ${IMPACT_FILL[event.impact]}`}>{IMPACT_LABEL[event.impact]}</span>
                  <span className="text-xs text-bone/70">{STATUS_LABEL[event.status]}</span>
                  {event.expected_attendance !== undefined && (
                    <span className="text-xs text-bone/70">{`~${event.expected_attendance.toLocaleString('en-IE')} people`}</span>
                  )}
                </p>
                {event.notes && <p className="text-bone/80">{event.notes}</p>}
                {event.source_url && (
                  <a
                    href={event.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="self-start text-xs text-gold underline focus-visible:outline-2 focus-visible:outline-gold"
                  >
                    {event.source_url}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {!trainingHidden && (
        <div className="flex flex-col gap-2">
          <h2 className={SECTION_HEADING}>Training</h2>
          {sessions.length === 0 ? (
            <p className="text-sm text-bone/70">No training on this day.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {sessions.map((training) => {
                const clash = clashes.get(training.id)
                return (
                  <li
                    key={training.id}
                    className={`flex flex-col gap-1 border-l-4 bg-panel p-3 text-sm break-inside-avoid ${clash ? 'border-alert' : 'border-training'}`}
                  >
                    <button
                      type="button"
                      aria-label={`Edit ${training.title}`}
                      onClick={() => onOpenTraining(training.id)}
                      className={TITLE_BUTTON}
                    >
                      {training.title}
                    </button>
                    <p className="text-bone/70">
                      {[
                        `${training.start_time} to ${training.end_time}`,
                        training.department,
                        training.trainer,
                        training.location,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    <p className="text-xs text-bone/70">
                      {[TRAINING_STATUS_LABEL[training.status], training.mandatory ? 'Mandatory' : undefined]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {clash && (
                      <p className="text-alert">{`! ${IMPACT_LABEL[clash]} day: staff will be busy.`}</p>
                    )}
                    <p>
                      {`Attendees (${training.attendees.length}${training.capacity === undefined ? '' : ` of ${training.capacity}`}): `}
                      {training.attendees.length > 0 ? training.attendees.join(', ') : 'none yet'}
                    </p>
                    {training.notes && <p className="text-bone/80">{training.notes}</p>}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
```

**b. `src/views/DayView.test.tsx`** (full file, new)
```tsx
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { loadData } from '../data/loadData'
import { findGaps } from '../domain/gaps'
import { trainingClashes } from '../domain/training'
import { DayView } from './DayView'

const data = loadData('sample')
const CLASHES = trainingClashes(data.events, data.trainings)
const GAPS = findGaps(data.events, 5)

function renderDay(overrides: Partial<Parameters<typeof DayView>[0]> = {}) {
  const props = {
    day: '2027-06-12',
    events: data.events,
    trainings: data.trainings,
    trainingHidden: false,
    gaps: GAPS,
    gapMinDays: 5,
    clashes: CLASHES,
    onDayChange: vi.fn(),
    onOpenEvent: vi.fn(),
    onOpenTraining: vi.fn(),
    ...overrides,
  }
  render(<DayView {...props} />)
  return props
}

describe('DayView', () => {
  it('names the day and how busy it is', () => {
    renderDay()
    expect(screen.getByRole('heading', { level: 1, name: 'Saturday 12 June 2027' })).toBeInTheDocument()
    expect(screen.getByText('Busy level: Peak')).toBeInTheDocument()
  })

  it('shows each event with its details, and opens it for editing', () => {
    const props = renderDay()
    expect(screen.getByText('12 to 14 June · Sample Arena · Concert')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit Sample: Arena concert' }))
    expect(props.onOpenEvent).toHaveBeenCalledWith(expect.any(String))
  })

  it('shows each session with its clash and attendees, and opens it for editing', () => {
    const props = renderDay()
    expect(screen.getByText('09:00 to 10:00 · Management · Sample Trainer · Sample Office')).toBeInTheDocument()
    expect(screen.getByText('! Peak day: staff will be busy.')).toBeInTheDocument()
    expect(screen.getByText('Attendees (0 of 5): none yet')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit Sample: Management briefing' }))
    expect(props.onOpenTraining).toHaveBeenCalledWith(expect.any(String))
  })

  it('leaves the Training section out while Training is switched off', () => {
    renderDay({ trainings: [], trainingHidden: true })
    expect(screen.queryByRole('heading', { level: 2, name: 'Training' })).not.toBeInTheDocument()
  })

  it('says when a day is quiet, and that it is part of an opportunity', () => {
    renderDay({ day: '2027-06-02' })
    expect(screen.getByText('Busy level: no events')).toBeInTheDocument()
    expect(screen.getByText('No events on this day.')).toBeInTheDocument()
    expect(screen.getByText('No training on this day.')).toBeInTheDocument()
    expect(screen.getByText(/^Opportunity: part of a 83-day run \(21 March to 11 June\)/)).toBeInTheDocument()
  })

  it('moves to the previous and the next day, but not out of 2027', () => {
    const props = renderDay()
    fireEvent.click(screen.getByRole('button', { name: 'Previous day' }))
    expect(props.onDayChange).toHaveBeenCalledWith('2027-06-11')
    fireEvent.click(screen.getByRole('button', { name: 'Next day' }))
    expect(props.onDayChange).toHaveBeenCalledWith('2027-06-13')
  })

  it('has no previous day on 1 January', () => {
    renderDay({ day: '2027-01-01' })
    expect(screen.getByRole('button', { name: 'Previous day' })).toBeDisabled()
  })

  it('has no next day on 31 December', () => {
    renderDay({ day: '2027-12-31' })
    expect(screen.getByRole('button', { name: 'Next day' })).toBeDisabled()
  })

  it('jumps to a day picked in the date field', () => {
    const props = renderDay()
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: '2027-09-25' } })
    expect(props.onDayChange).toHaveBeenCalledWith('2027-09-25')
  })
})
```

**c. `src/views/WeekView.tsx`** (diff). Each day heading becomes a button that opens the Day view. A day column's background becomes `bg-page`.
```diff
--- a/src/views/WeekView.tsx
+++ b/src/views/WeekView.tsx
@@ -7,6 +7,7 @@ import {
   FIRST_WEEK,
   LAST_WEEK,
   eventsOnDay,
+  formatDayLong,
   formatDayShort,
   formatWeekTitle,
   isInYear,
@@ -29,12 +30,24 @@ interface WeekViewProps {
   /** Sessions on a High or Peak day, by id. */
   clashes: ReadonlyMap<string, ClashLevel>
   onWeekChange: (weekStart: string) => void
+  /** Opens the Day view on a day (its heading is a button). */
+  onOpenDay: (iso: string) => void
   onOpenEvent: (id: string) => void
   onOpenTraining: (id: string) => void
 }
 
 /** Seven day columns, each with its event cards and trainings. */
-export function WeekView({ weekStart, events, trainings, gaps, clashes, onWeekChange, onOpenEvent, onOpenTraining }: WeekViewProps) {
+export function WeekView({
+  weekStart,
+  events,
+  trainings,
+  gaps,
+  clashes,
+  onWeekChange,
+  onOpenDay,
+  onOpenEvent,
+  onOpenTraining,
+}: WeekViewProps) {
   return (
     <section className="flex flex-col gap-4">
       <div className="flex flex-wrap items-center gap-3">
@@ -45,7 +58,7 @@ export function WeekView({ weekStart, events, trainings, gaps, clashes, onWeekCh
           type="button"
           disabled={weekStart <= FIRST_WEEK}
           onClick={() => onWeekChange(shiftWeek(weekStart, -1))}
-          className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold"
+          className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold print:hidden"
         >
           Previous week
         </button>
@@ -53,7 +66,7 @@ export function WeekView({ weekStart, events, trainings, gaps, clashes, onWeekCh
           type="button"
           disabled={weekStart >= LAST_WEEK}
           onClick={() => onWeekChange(shiftWeek(weekStart, 1))}
-          className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold"
+          className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold print:hidden"
         >
           Next week
         </button>
@@ -75,6 +88,7 @@ export function WeekView({ weekStart, events, trainings, gaps, clashes, onWeekCh
               trainings={trainings}
               clashes={clashes}
               gap={gapOn(gaps, iso)}
+              onOpenDay={onOpenDay}
               onOpenEvent={onOpenEvent}
               onOpenTraining={onOpenTraining}
             />
@@ -115,12 +129,24 @@ interface WeekDayProps {
   trainings: Training[]
   clashes: ReadonlyMap<string, ClashLevel>
   gap: Gap | undefined
+  onOpenDay: (iso: string) => void
   onOpenEvent: (id: string) => void
   onOpenTraining: (id: string) => void
 }
 
-/** One day of 2027 as a column: a drop target with its event cards and trainings. */
-function WeekDay({ iso, headingId, weekend, events, trainings, clashes, gap, onOpenEvent, onOpenTraining }: WeekDayProps) {
+/** One day of 2027 as a column: a drop target with its event cards and trainings. Its heading opens the Day view. */
+function WeekDay({
+  iso,
+  headingId,
+  weekend,
+  events,
+  trainings,
+  clashes,
+  gap,
+  onOpenDay,
+  onOpenEvent,
+  onOpenTraining,
+}: WeekDayProps) {
   const data: DropData = { iso }
   const { setNodeRef, isOver } = useDroppable({ id: dayDropId(iso), data })
   const impact = dayImpact(events, iso)
@@ -132,12 +158,19 @@ function WeekDay({ iso, headingId, weekend, events, trainings, clashes, gap, onO
       ref={setNodeRef}
       data-day={iso}
       aria-labelledby={headingId}
-      className={`flex min-w-0 flex-col gap-2 border border-line p-2 ${weekend ? 'bg-weekend' : 'bg-ink'} ${isOver ? 'outline-2 -outline-offset-2 outline-gold' : ''}`}
+      className={`flex min-w-0 flex-col gap-2 border border-line p-2 ${weekend ? 'bg-weekend' : 'bg-page'} ${isOver ? 'outline-2 -outline-offset-2 outline-gold' : ''}`}
     >
       {impact && <div aria-hidden="true" className={`h-1 ${IMPACT_HEAT[impact]}`} />}
       <div className="flex items-center justify-between gap-1">
         <h2 id={headingId} className="font-display text-sm uppercase tracking-widest text-gold">
-          {formatDayShort(iso)}
+          <button
+            type="button"
+            title={`Open ${formatDayLong(iso)}`}
+            onClick={() => onOpenDay(iso)}
+            className="uppercase tracking-widest hover:underline focus-visible:outline-2 focus-visible:outline-gold"
+          >
+            {formatDayShort(iso)}
+          </button>
         </h2>
         {gap && <span className="border border-dashed border-gap px-1 text-xs text-bone/70">Opportunity</span>}
       </div>
```

**d. `src/views/WeekView.test.tsx`** (diff)
```diff
--- a/src/views/WeekView.test.tsx
+++ b/src/views/WeekView.test.tsx
@@ -24,6 +24,7 @@ function renderWeek(overrides: Partial<Parameters<typeof WeekView>[0]> = {}) {
     gaps: [],
     clashes: new Map<string, 'high' | 'peak'>(),
     onWeekChange: vi.fn(),
+    onOpenDay: vi.fn(),
     onOpenEvent: vi.fn(),
     onOpenTraining: vi.fn(),
     ...overrides,
@@ -38,6 +39,12 @@ describe('WeekView', () => {
     expect(screen.getByRole('heading', { level: 1, name: 'Week of 15 March 2027' })).toBeInTheDocument()
   })
 
+  it('opens the Day view from a day heading', () => {
+    const props = renderWeek()
+    fireEvent.click(screen.getByRole('button', { name: 'Wed 17 Mar' }))
+    expect(props.onOpenDay).toHaveBeenCalledWith('2027-03-17')
+  })
+
   it('shows an event card with its venue, TBC badge and source link', () => {
     renderWeek({
       events: [
```

**e. `src/components/AppBar.tsx`** (diff)
```diff
--- a/src/components/AppBar.tsx
+++ b/src/components/AppBar.tsx
@@ -1,15 +1,19 @@
+import type { ReactNode } from 'react'
 import type { View } from '../views/viewState'
 
 interface AppBarProps {
   view: View
   onViewChange: (view: View) => void
   isSample: boolean
+  /** Shown at the right end of the bar (the print controls). */
+  children?: ReactNode
 }
 
 const VIEW_BUTTONS: { view: View; label: string }[] = [
   { view: 'year', label: 'Year' },
   { view: 'month', label: 'Month' },
   { view: 'week', label: 'Week' },
+  { view: 'day', label: 'Day' },
   { view: 'training', label: 'Training' },
   { view: 'dashboard', label: 'Dashboard' },
 ]
@@ -18,9 +22,9 @@ const VIEW_BUTTONS: { view: View; label: string }[] = [
  * Top bar: the brand, the view switcher and the sample tag. The poster header
  * owns the page's only h1 and logo, so the brand here is a paragraph.
  */
-export function AppBar({ view, onViewChange, isSample }: AppBarProps) {
+export function AppBar({ view, onViewChange, isSample, children }: AppBarProps) {
   return (
-    <header className="mb-4 flex flex-wrap items-center gap-4">
+    <header className="mb-4 flex flex-wrap items-center gap-4 print:hidden">
       <p className="font-display text-xl uppercase tracking-widest text-gold">HRC Dublin 2027</p>
       <nav aria-label="Views">
         <ul className="flex flex-wrap gap-2">
@@ -46,6 +50,7 @@ export function AppBar({ view, onViewChange, isSample }: AppBarProps) {
       {isSample && (
         <span className="border border-gold px-2 py-0.5 text-xs uppercase tracking-widest text-gold">Sample data</span>
       )}
+      {children}
     </header>
   )
 }
```

**f. `src/App.tsx`** (diff, on top of step 1's)
```diff
--- a/src/App.tsx
+++ b/src/App.tsx
@@ -5,9 +5,11 @@ import { DataWarnings } from './components/DataWarnings'
 import { EditBar } from './components/EditBar'
 import { EventDrawer } from './components/EventDrawer'
 import { FilterBar } from './components/FilterBar'
+import { PrintControls } from './components/PrintControls'
+import { PrintHeader } from './components/PrintHeader'
 import { TrainingDrawer } from './components/TrainingDrawer'
 import { historyShortcut, isTextField } from './components/shortcuts'
-import { newId, nowIso } from './data/clock'
+import { newId, nowIso, todayIso } from './data/clock'
 import { dataSourceFromSearch, loadData } from './data/loadData'
 import { isInYear } from './domain/calendar'
 import { addEventChange, deleteEventChange, editEventChange, grabbedDay, moveEvent } from './domain/eventEdits'
@@ -27,14 +29,18 @@ import {
 } from './domain/trainingForm'
 import type { CalendarEvent, Department, Training } from './domain/types'
 import { Dashboard } from './views/Dashboard'
+import { DayView } from './views/DayView'
 import { MonthView } from './views/MonthView'
 import { TrainingView } from './views/TrainingView'
 import { WeekView } from './views/WeekView'
 import { YearPoster } from './views/YearPoster'
+import { isPrintable, pageCss, pageSetup, printScope, printTitle, type Paper } from './views/print'
 import {
+  changeDay,
   changeMonth,
   changeWeek,
   contextDate,
+  openDay,
   openWeek,
   parseViewState,
   serializeViewState,
@@ -58,6 +64,8 @@ function App() {
   const [drawer, setDrawer] = useState<DrawerState | null>(null)
   const [trainingDrawer, setTrainingDrawer] = useState<TrainingDrawerState | null>(null)
   const [notice, setNotice] = useState('')
+  // The Year prints on A4 or A3; every other view has one paper (src/views/print.ts).
+  const [yearPaper, setYearPaper] = useState<Paper>('A4')
 
   // The URL holds the screen, so a reload or a shared link opens the same view. replaceState keeps typing out of the
   // history. The hash is kept for links that use one.
@@ -186,10 +194,24 @@ function App() {
   const setView = (view: View) => setState((current) => switchView(current, view))
   const setFilters = (filters: EventFilters) => setState((current) => ({ ...current, filters }))
   const showWeek = (iso: string) => setState((current) => openWeek(current, iso))
+  const showDay = (iso: string) => setState((current) => openDay(current, iso))
+  const page = pageSetup(state.view, yearPaper)
 
   return (
-    <main className="min-h-dvh bg-ink p-4">
-      <AppBar view={state.view} onViewChange={setView} isSample={data.isSample} />
+    <main className="min-h-dvh bg-page p-4 print:min-h-0 print:p-0">
+      {/* The paper for the current view. A print is what the screen shows. */}
+      <style>{pageCss(page)}</style>
+      <AppBar view={state.view} onViewChange={setView} isSample={data.isSample}>
+        {isPrintable(state.view) && (
+          <PrintControls
+            setup={page}
+            canChoosePaper={state.view === 'year'}
+            onPaperChange={setYearPaper}
+            onPrint={() => window.print()}
+          />
+        )}
+      </AppBar>
+      <PrintHeader title={printTitle(state)} scope={printScope(state, todayIso())} />
       <DataWarnings errors={data.errors} />
       {/* The Training view always shows every session and is busy from every event, so it has no switches. */}
       {state.view !== 'training' && (
@@ -244,6 +266,21 @@ function App() {
             gaps={gaps}
             clashes={clashes}
             onWeekChange={(week) => setState((current) => changeWeek(current, week))}
+            onOpenDay={showDay}
+            onOpenEvent={openEvent}
+            onOpenTraining={openTraining}
+          />
+        )}
+        {state.view === 'day' && (
+          <DayView
+            day={state.day}
+            events={shown}
+            trainings={shownTrainings}
+            trainingHidden={state.filters.hideTraining}
+            gaps={gaps}
+            gapMinDays={state.gapMinDays}
+            clashes={clashes}
+            onDayChange={(day) => setState((current) => changeDay(current, day))}
             onOpenEvent={openEvent}
             onOpenTraining={openTraining}
           />
```

**g. `src/App.test.tsx`** (diff, on top of step 1's)
```diff
--- a/src/App.test.tsx
+++ b/src/App.test.tsx
@@ -1,5 +1,5 @@
 import { fireEvent, render, screen, within } from '@testing-library/react'
-import { beforeEach, describe, expect, it } from 'vitest'
+import { beforeEach, describe, expect, it, vi } from 'vitest'
 import App from './App'
 
 describe('App', () => {
@@ -178,4 +178,49 @@ describe('App switches, Day view and printing', () => {
     // The Training view has no switches: they don't change it.
     expect(screen.queryByRole('switch')).not.toBeInTheDocument()
   })
+
+  it('opens the Day view from a day heading in the Week view', () => {
+    window.history.replaceState(null, '', '/?sample&view=week&week=2027-06-07')
+    render(<App />)
+    fireEvent.click(screen.getByRole('button', { name: 'Sat 12 Jun' }))
+    expect(screen.getByRole('heading', { level: 1, name: 'Saturday 12 June 2027' })).toBeInTheDocument()
+    expect(window.location.search).toContain('view=day')
+    expect(window.location.search).toContain('day=2027-06-12')
+  })
+
+  it('adds an event on the day the Day view shows, from the edit bar', () => {
+    window.history.replaceState(null, '', '/?sample&view=day&day=2027-06-12')
+    render(<App />)
+    fireEvent.click(screen.getByRole('button', { name: 'Add event' }))
+    expect(screen.getByLabelText('Start date')).toHaveValue('2027-06-12')
+  })
+
+  it('prints with the browser, on the paper the view needs', () => {
+    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined)
+    render(<App />)
+    expect(screen.getByText('A4 landscape')).toBeInTheDocument()
+    fireEvent.click(screen.getByRole('button', { name: 'Print' }))
+    expect(print).toHaveBeenCalledOnce()
+    print.mockRestore()
+  })
+
+  it('lets the Year view print on A3', () => {
+    window.history.replaceState(null, '', '/?sample')
+    const { container } = render(<App />)
+    fireEvent.change(screen.getByRole('combobox', { name: 'Paper' }), { target: { value: 'A3' } })
+    expect(container.querySelector('style')?.textContent).toContain('size: A3 landscape')
+  })
+
+  it('has no Print button on the Dashboard', () => {
+    window.history.replaceState(null, '', '/?sample&view=dashboard')
+    render(<App />)
+    expect(screen.queryByRole('button', { name: 'Print' })).not.toBeInTheDocument()
+  })
+
+  it('writes a print header that names the view and what is hidden', () => {
+    window.history.replaceState(null, '', '/?sample&view=month&month=6&hide=cruise,training')
+    render(<App />)
+    expect(screen.getByText('HRC Dublin 2027 · June 2027')).toBeInTheDocument()
+    expect(screen.getByText(/^Hidden: Cruise, Training · Printed /)).toBeInTheDocument()
+  })
 })
```

Run `npm run check`: green with **349 tests**. Commit: `Phase 5V: Day view, Print button and print header`.

### 4. Print end-to-end tests and all checks

**`e2e/print.spec.ts`** (full file, new). It prints each view to PDF as Chrome's print dialog does (print media and the page's own `@page` size), then reads the page count and paper size from the PDF.
```ts
import { expect, test, type Page } from '@playwright/test'

/*
 * Prints each view to PDF as Chrome's print dialog would (print media, the page's
 * own @page size) and checks the paper and the page count. Phase 5V.
 */

function watchProblems(page: Page): string[] {
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  page.on('pageerror', (error) => problems.push(error.message))
  return problems
}

/** The printed PDF's page count and its first page's size in mm. */
async function printed(page: Page): Promise<{ pages: number; width: number; height: number }> {
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1')
  const pages = pdf.match(/\/Type\s*\/Page\b/g)?.length ?? 0
  const box = /\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/.exec(pdf)
  const mm = (points: string | undefined) => Math.round((Number(points) * 25.4) / 72)
  return { pages, width: mm(box?.[1]), height: mm(box?.[2]) }
}

const A4_LANDSCAPE = { pages: 1, width: 297, height: 210 }

test('the Year prints on one A4 landscape page, or one A3 page', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample')
  expect(await printed(page)).toEqual(A4_LANDSCAPE)
  await page.getByRole('combobox', { name: 'Paper' }).selectOption('A3')
  expect(await printed(page)).toEqual({ pages: 1, width: 420, height: 297 })
  expect(problems).toEqual([])
})

test('the Month, Week and Training views print on one A4 landscape page each', async ({ page }) => {
  const problems = watchProblems(page)
  for (const url of ['/?sample&view=month&month=6', '/?sample&view=week&week=2027-06-07', '/?sample&view=training&month=7']) {
    await page.goto(url)
    expect(await printed(page), url).toEqual(A4_LANDSCAPE)
  }
  expect(problems).toEqual([])
})

test('the Day view prints on A4 portrait', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=day&day=2027-06-12')
  expect(await printed(page)).toEqual({ pages: 1, width: 210, height: 297 })
  expect(problems).toEqual([])
})

test('a print shows the header and the view, without the controls', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=month&month=6&hide=cruise,training')
  await expect(page.getByText('HRC Dublin 2027 · June 2027')).toBeHidden()

  await page.emulateMedia({ media: 'print' })
  await expect(page.getByText('HRC Dublin 2027 · June 2027')).toBeVisible()
  await expect(page.getByText(/^Hidden: Cruise, Training · Printed /)).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'June 2027' })).toBeVisible()
  for (const name of ['Print', 'Next month', 'Undo']) {
    await expect(page.getByRole('button', { name })).toBeHidden()
  }
  await expect(page.getByRole('switch', { name: 'Concert' })).toBeHidden()
  expect(problems).toEqual([])
})

test('the Training print lists attendee names; the screen shows only the count', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=training&month=7')
  await page.getByRole('button', { name: 'Edit Sample: Rock Shop till training, Tuesday 6 July' }).click()
  await page.getByRole('textbox', { name: 'Attendees' }).fill('Sample Person A\nSample Person B')
  await page.getByRole('button', { name: 'Save' }).click()
  const row = page.getByRole('row', { name: /Sample: Rock Shop till training/ })
  await expect(row.getByText('2 / 6')).toBeVisible()
  await expect(row.getByText('Sample Person A, Sample Person B')).toBeHidden()

  await page.emulateMedia({ media: 'print' })
  await expect(row.getByText('Sample Person A, Sample Person B')).toBeVisible()
  await expect(row.getByRole('button', { name: /^Duplicate/ })).toBeHidden()
  expect(await printed(page)).toEqual(A4_LANDSCAPE)
  expect(problems).toEqual([])
})
```

Run, all green:
```bash
npm run check                                                     # 349 tests
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:e2e       # 26 passed, poster snapshot unchanged
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npx playwright test e2e/print.spec.ts e2e/views.spec.ts --repeat-each=5 --trace off   # 55 passed
TZ=America/Los_Angeles npx vitest run
TZ=Pacific/Auckland npx vitest run
grep -rn "#[0-9a-fA-F]\{3,6\}" src --include=*.tsx      # must print nothing
grep -rnE "new Date\(['\"\`]" src                       # must print nothing
grep -rn "new Date()" src --exclude=clock.ts            # must print nothing
grep -rn "randomUUID" src --exclude=clock.ts            # must print nothing
```
- Playwright reuses a server already running on port 4173. If one is running from an older build, stop it first, or the e2e tests run against old code.
- **Never** update the poster snapshot here. If `poster.spec.ts` fails, a `bg-page` or `print:` change leaked onto the screen; find it and fix it.

Commit: `Phase 5V: print end-to-end tests`.

### 5. Screenshots and prints for the user
Run `npm run build`, then start `npm run preview` in the background. Write a short Playwright script (don't commit it) that saves into `screenshots/phase-5v/` (gitignored):
- Screenshots, viewport 1600×1200, deviceScaleFactor 2:
  - `switches.png`: `/?sample&view=month&month=6&hide=cruise,training`, full page.
  - `day-view.png`: `/?sample&view=day&day=2027-06-12`, full page.
- Prints, each made with `await page.pdf({ path, preferCSSPageSize: true })`:
  - `year-a4.pdf`: `/?sample`.
  - `year-a3.pdf`: `/?sample`, after choosing `A3` in the `Paper` select.
  - `month-a4.pdf`: `/?sample&view=month&month=6&hide=cruise`.
  - `week-a4.pdf`: `/?sample&view=week&week=2027-06-07`.
  - `day-a4.pdf`: `/?sample&view=day&day=2027-06-12`.
  - `training-a4.pdf`: `/?sample&view=training&month=6`.
- Turn each PDF's first page into a PNG the user can see in chat:
  ```bash
  for f in screenshots/phase-5v/*.pdf; do pdftoppm -png -r 100 -singlefile "$f" "${f%.pdf}"; done
  ```
  If `pdftoppm` is missing, send the PDFs alone.

Look at every PNG yourself before sending. Each print is one page, has the header, and shows no buttons.

Send the two screenshots, the six print PNGs and the six PDFs. Ask the user about:
- the switch labels and the "Show all" button;
- the light print style, and whether the gold shades are distinct enough on their printer;
- the print header wording;
- whether attendee names on the Training print are fine for a staff-room wall.

### 6. Finish
Tick Phase 5V in `docs/ROADMAP.md`, commit `Phase 5V: show/hide switches, Day view and printing`, push, and check CI:
- If only the poster snapshot fails in CI, and the diff is anti-aliasing on text edges, you may raise `maxDiffPixelRatio` to at most `0.03` and say so.
- Never skip a test or delete the baseline.

## Done when (all must be true)
- [ ] Step 0 sync done, and the baseline was green with 305 tests
- [ ] `npm run check` passes with 349 tests and 0 lint warnings
- [ ] `npm run test:e2e` passes (26 tests) with the poster snapshot **unchanged**, and the print and views specs pass 5 repeats in a row
- [ ] Unit tests pass under `TZ=America/Los_Angeles` and `TZ=Pacific/Auckland`
- [ ] The four greps print nothing
- [ ] No new dependencies, and no files changed outside the table above
- [ ] Each view prints on one page of its paper, in the light style, with the print header and without controls
- [ ] CI is green on the pushed commit
- [ ] Screenshots, print PNGs and PDFs sent to the user

## Report (end of chat)
1. What was done: a short bullet list.
2. The last 15 lines of `npm run check`, and the e2e summary line.
3. What you sent, and the user's feedback.
4. **Questions for Opus:**
   - any deviation and why;
   - any `maxDiffPixelRatio` change;
   - anything that printed badly (a cut label, a second page, a colour too faint).
5. Tick the box in `docs/ROADMAP.md`, commit and push.
6. Final line. Put **your own branch name** where it says `<your branch>`:
   **"Next: switch to Opus 5.5 / xhigh, open a new chat, paste: `Review Phase 5V per docs/ROADMAP.md (R5V), run /code-review, then write docs/handoffs/phase-6.md. If src/views/DayView.tsx is missing, first run: git fetch origin <your branch> && git merge --ff-only FETCH_HEAD`"**
