# Phase 4: Views, filters, gap finder + poster labels

**Model:** Haiku 5.5, effort high
**Opening line to paste in a new chat:** `Read docs/handoffs/phase-4.md and execute it exactly. If that file is missing, first run: git fetch origin ccr-e77dea1a-hwa8kp && git merge --ff-only FETCH_HEAD`

## Goal
A top bar switches between the **Year** poster, a **Month** view, a **Week** view and a **Dashboard**. A filter bar (category, impact, status, search) narrows every view. A **gap finder** marks "opportunity" stretches with no High or Peak event, for our own events. The view and filters live in the URL, so a reload or a shared link opens the same screen. The poster gets the three design changes the user accepted after R2: Oswald labels, run-on labels and taller lanes.

Everything stays read-only. No clicking on events, no editing.

## Read first
- `CLAUDE.md`: all rules. Rule 5 (tokens only) and rule 1 (stay in scope) matter most here.
- `docs/ROADMAP.md`: "Decisions already made" (the **Poster design** and **Opportunity gap** rows) and the R2 and R3 notes.
- `src/domain/poster.ts` and `poster.test.ts`: the lane layout you extend, and the helpers you reuse (`dayImpact`, `formatDateRange`, `eventLabel`, `eventDescription`, `isoDateOf`).
- `src/components/poster/EventBar.tsx`, `impactStyles.ts`, `src/theme/poster.css`, `src/theme/tokens.css`.
- `src/data/loadData.ts`, `src/App.tsx`, `e2e/poster.spec.ts`, `e2e/smoke.spec.ts`.

## Scope (do exactly this)
1. Poster: bar labels in Oswald, run-on labels, taller lanes. Update the visual snapshot once.
2. Pure, tested domain modules: labels, calendar helpers, filters, gaps, dashboard stats.
3. View state in the URL: pure parse / serialize / switch functions, tested.
4. Components: `AppBar` (view switcher), `FilterBar`, `EventChip`.
5. Views: `MonthView`, `WeekView`, `Dashboard`.
6. `App.tsx` wires it together.
7. Unit, component and e2e tests; screenshots to the user.

## Out of scope (do NOT do)
- Clicking or hovering events for details, the edit drawer, drag and drop, undo, adding placeholders (Phase 5).
- The Training view, training filters, clash warnings, the planner (Phase 5T). Views only **show** trainings.
- Print CSS, PDF, QR, the stronger weekend tone (Phase 7).
- Supabase (Phase 6) and any Netlify command.
- A "today" marker or anything else that reads the clock. Defaults are fixed (January 2027, the first week of 2027).
- Opportunity marks **on the poster**. Over half of 2027 is a 5+ day quiet stretch today, so marking it would grey out half the poster. Gaps appear in the Month and Week views and on the Dashboard only.
- Any new dependency: no router, no chart or icon library, no UI kit, no date picker.
- Changes to `data/`, `src/domain/schemas.ts`, `src/data/loadData.ts`, the sample files, `public/brand/`, `.claude/skills/`, `netlify.toml` or the CI workflow.

If something seems needed but is listed here, stop and write it under **Questions for Opus**.

## Files to create / change
- `src/domain/poster.ts` + `poster.test.ts`: `labelEndColumn` on `Bar`
- `src/components/poster/EventBar.tsx`: Oswald, run-on label
- `src/components/poster/impactStyles.ts`: add `IMPACT_BORDER`
- `src/theme/poster.css`: taller lanes, `.poster-runon`
- `e2e/poster.spec.ts-snapshots/year-poster-chromium-linux.png`: regenerated
- `src/domain/labels.ts` (new)
- `src/domain/calendar.ts` + `calendar.test.ts` (new)
- `src/domain/filters.ts` + `filters.test.ts` (new)
- `src/domain/gaps.ts` + `gaps.test.ts` (new)
- `src/domain/dashboard.ts` + `dashboard.test.ts` (new)
- `src/views/viewState.ts` + `viewState.test.ts` (new)
- `src/components/AppBar.tsx`, `src/components/FilterBar.tsx` + `FilterBar.test.tsx`, `src/components/EventChip.tsx` (new)
- `src/views/MonthView.tsx`, `WeekView.tsx`, `Dashboard.tsx`, each with a `.test.tsx` (new)
- `src/App.tsx` + `src/App.test.tsx` (new test)
- `e2e/views.spec.ts` (new)
- `docs/ROADMAP.md`: tick Phase 4

## Shared rules for all code
- Dates are `YYYY-MM-DD` strings. Parse them only with date-fns `parseISO` and format back with `format(date, 'yyyy-MM-dd')`. **Never** `new Date('2027-…')` (that is UTC) and never `new Date()` for "now".
- ISO date strings compare correctly with `<` and `>`; use that for ranges.
- Colours only through token classes (`bg-panel`, `text-gold`, `border-line`, `bg-impact-high`, `bg-training`, `border-gap` …). Opacity modifiers (`text-bone/70`) are fine. Inline `style` holds numbers only (grid positions, widths in %), never colours.
- Non-poster views use Tailwind's default sizes (`text-sm`, `p-2`, `gap-2` …). Headings: `font-display uppercase tracking-widest text-gold`. Buttons and inputs get `focus-visible:outline-2 focus-visible:outline-gold`.
- Use `CalendarEvent`, never `Event`. Keep components presentational: logic lives in `src/domain/` and `src/views/viewState.ts`, with tests.
- A `.tsx` file exports components only (the react-refresh lint rule). Constants such as `MONTH_CELL_MAX_EVENTS` stay unexported in the file, or go in `src/domain/`.
- `onOpenWeek(iso)` always receives the day that was clicked, not its Monday. `openWeek` in `viewState.ts` snaps it to the Monday.

## Steps

### 0. Sync and install
```bash
git fetch origin ccr-e77dea1a-hwa8kp && git merge --ff-only FETCH_HEAD
```
"Already up to date" is fine. If the merge is refused, run `git log --oneline -1 -- docs/handoffs/phase-4.md`. If that prints a commit, your branch already holds this work (the pull request was squash-merged into `main`), so carry on. If it prints nothing, stop and ask the user. Then run `npm ci` and `npm run check`; it must be green before you change anything.

After **each** of steps 1 to 6: run `npm run check`, commit with the message given, and push to your session branch.

### 1. Poster labels and lanes
**a. Run-on in `src/domain/poster.ts`.**
- Add `export const LABEL_RUN_ON_MAX = 3`.
- Add to `Bar`:
  ```ts
  /** Last column the label may use. Past endColumn it runs on into free cells of the same lane. */
  labelEndColumn: number
  ```
- In `layoutMonth`, after every bar is placed (occupancy is final) and before returning, set `labelEndColumn` for each bar:
  - if `continuesAfter` is true: `labelEndColumn = endColumn`;
  - otherwise start at `endColumn` and step right while all of these hold: the next column is at most `monthOffset(month) + daysInMonth(month)`, it is free in the bar's lane, and fewer than `LABEL_RUN_ON_MAX` columns have been added.

**b. Tests in `poster.test.ts`** (exact values; March 2027 has offset 0, April offset 3, December offset 2):
- A lone one-day event on `2027-03-10` → column 10, `labelEndColumn` 13.
- A lone one-day event on `2027-03-30` → `labelEndColumn` 31 (month end).
- Two one-day events, same impact, on `2027-03-10` and `2027-03-12` → both in lane 0; `labelEndColumn` 11 and 15.
- An event `2027-03-30` to `2027-04-02`: the March bar has `labelEndColumn` 31 (it continues); the April bar (columns 4 to 5) has 8.
- In the existing test "splits a long event around a full day …", add `labelEndColumn: 11` to the first piece and `labelEndColumn: 29` to the second.

Existing tests use `toMatchObject`, so they still pass. Don't loosen any matcher.

**c. `src/theme/poster.css`.**
- Lanes share the month row's spare height (about 0.4 cqw today):
  ```css
  .poster-month-rows {
    grid-template-rows:
      var(--spacing-poster-daynum)
      repeat(3, minmax(var(--spacing-poster-lane), 1fr))
      var(--spacing-poster-band);
  }
  ```
  Keep the comment that 3 must match `MAX_LANES`.
- The run-on copy of a label is drawn by CSS, so the DOM holds each label's text once (tests find it with `getByText`):
  ```css
  .poster-runon::before {
    content: attr(data-label);
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  ```

**d. `EventBar.tsx`.** The `<li>` now spans the label range; the fill still covers only the event's own days. Build it exactly like this (class lists shortened where they don't change):
```tsx
const label = eventLabel(event)
const isPlaceholder = event.status === 'placeholder'
const runsOn = labelEndColumn > endColumn
const fillWidth = ((endColumn - startColumn + 1) / (labelEndColumn - startColumn + 1)) * 100
const look = isPlaceholder
  ? 'border border-dotted border-gold'
  : `${IMPACT_FILL[event.impact]} border ${event.status === 'tbc' ? 'border-dashed border-current' : 'border-transparent'}`
const text = 'font-display text-poster-chip leading-none whitespace-nowrap'

<li aria-hidden={isFirstSegment ? undefined : true}
    className="pointer-events-auto relative min-w-0"
    style={{ gridColumn: `${startColumn + 1} / ${labelEndColumn + 2}`, gridRow: laneRow(lane) }}>
  {/* 1. Run-on copy, under the fill (real events only). Bone text reads on the dark cells. */}
  {runsOn && !isPlaceholder && (
    <span aria-hidden="true" title={description} data-label={label}
      className={`poster-runon absolute inset-0 flex items-center border border-transparent px-poster-gap text-bone ${text}`} />
  )}
  {/* 2. The fill: own days only. Its label is clipped at the fill edge when it runs on, truncated otherwise. */}
  <div aria-hidden="true" title={description}
    className={`absolute inset-y-0 left-0 flex items-center overflow-hidden px-poster-gap ${edges} ${look}`}
    style={{ width: `${fillWidth}%` }}>
    {!isPlaceholder && <span className={`${text} ${runsOn ? '' : 'min-w-0 flex-1 truncate'}`}>{label}</span>}
  </div>
  {/* 3. Placeholder label: one copy over the whole range, on top of the dotted box. */}
  {isPlaceholder && (
    <span aria-hidden="true" title={description}
      className={`absolute inset-0 flex items-center px-poster-gap italic text-gold-soft ${text} truncate`}>{label}</span>
  )}
  {isFirstSegment && <span className="sr-only">{description}</span>}
</li>
```
`edges` is unchanged (square edge where the bar continues). The transparent 1 px border on both the run-on copy and the fill keeps the two copies of the text exactly aligned. Keep the impact text colours (`IMPACT_FILL`) as they are.

**e. Snapshot.** The poster now looks different on purpose. Regenerate the baseline once:
```bash
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npx playwright test e2e/poster.spec.ts --update-snapshots
```
Open the new PNG and check by eye: labels in Oswald, short bars' labels running on into empty days, no label drawn over another bar, and no text cut off at the top or bottom of a lane. Then run the full e2e suite.

Commit: `Phase 4: poster labels and lanes`.

### 2. Domain modules
**`src/domain/labels.ts`**: display names.
```ts
export const CATEGORY_LABEL: Record<EventCategory, string> // concert 'Concert', sport 'Sport', festival 'Festival',
  // holiday 'Holiday', conference 'Conference', cruise 'Cruise', tourism_peak 'Tourism peak',
  // hrc_promo 'HRC promo', private_event 'Private event'
export const IMPACT_LABEL: Record<Impact, string>       // 'Low' 'Medium' 'High' 'Peak'
export const STATUS_LABEL: Record<EventStatus, string>  // 'Confirmed' 'TBC' 'Placeholder'
```

**`src/domain/calendar.ts`** (date-fns only):
```ts
export const YEAR_START = '2027-01-01'
export const YEAR_END = '2027-12-31'
export const FIRST_WEEK = '2026-12-28'  // Monday of the week holding 1 Jan 2027
export const LAST_WEEK = '2027-12-27'   // Monday of the week holding 31 Dec 2027
export function addDaysIso(iso: string, days: number): string
export function mondayOf(iso: string): string              // startOfISOWeek
export function clampWeek(monday: string): string          // into FIRST_WEEK..LAST_WEEK
export function shiftWeek(monday: string, weeks: number): string  // clampWeek(addDaysIso(monday, 7 * weeks))
export function weekDays(monday: string): string[]         // 7 dates, Monday first
export function monthWeeks(month: number): string[]        // Mondays of every week touching the month (0-based month)
export function isInYear(iso: string): boolean
export function weekTouchesMonth(monday: string, month: number): boolean
/** Events covering the day: real events first (placeholders last), then impact high→low, start date, title. */
export function eventsOnDay(events: readonly CalendarEvent[], iso: string): CalendarEvent[]
/** Trainings on the day, cancelled left out, sorted by start time then title. */
export function trainingsOnDay(trainings: readonly Training[], iso: string): Training[]
export function formatDayShort(iso: string): string        // 'EEE d MMM'    → 'Wed 17 Mar'
export function formatDayLong(iso: string): string         // 'EEEE d MMMM'  → 'Wednesday 17 March'
export function formatWeekTitle(monday: string): string    // 'Week of 28 December 2026'
```
Tests (exact):
- `mondayOf`: `2027-01-01` → `2026-12-28`; `2027-03-17` → `2027-03-15`; `2027-03-21` (a Sunday) → `2027-03-15`; `2027-12-31` → `2027-12-27`.
- `monthWeeks(1)` → `['2027-02-01','2027-02-08','2027-02-15','2027-02-22']`; `monthWeeks(7)` → `['2027-07-26','2027-08-02','2027-08-09','2027-08-16','2027-08-23','2027-08-30']`; `monthWeeks(0)` has 5 entries starting `2026-12-28`.
- `weekDays('2027-03-22')` ends `2027-03-28` and `weekDays('2027-10-25')` ends `2027-10-31` (both cross a clock change).
- `shiftWeek(FIRST_WEEK, -1)` → `FIRST_WEEK`; `shiftWeek('2027-12-20', 1)` → `LAST_WEEK`; `shiftWeek(LAST_WEEK, 1)` → `LAST_WEEK`.
- `isInYear('2026-12-31')` false, `isInYear('2027-12-31')` true.
- `weekTouchesMonth('2027-03-29', 3)` true (April); `weekTouchesMonth('2027-03-22', 3)` false.
- `eventsOnDay` order: a placeholder (peak), a low event and a high event on one day → high, low, placeholder.
- The three formatters with the values above.

**`src/domain/filters.ts`**:
```ts
export interface EventFilters {
  categories: EventCategory[]  // empty = every category
  impacts: Impact[]            // empty = every impact
  statuses: EventStatus[]      // empty = every status
  query: string                // '' = no text filter
}
export const NO_FILTERS: EventFilters
export function isFiltering(filters: EventFilters): boolean
export function matchesFilters(event: CalendarEvent, filters: EventFilters): boolean
export function filterEvents(events: readonly CalendarEvent[], filters: EventFilters): CalendarEvent[]
/** Adds or removes a value and returns the list in `order` (e.g. EVENT_CATEGORIES), so URLs stay stable. */
export function toggleValue<T extends string>(list: readonly T[], value: T, order: readonly T[]): T[]
```
- Groups combine with AND; values inside a group with OR.
- The query is trimmed; it matches `title`, `short_title` or `venue`, case-insensitive and accent-insensitive. Normalise both sides with `s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()`.
- `filterEvents` keeps the input order.

Tests: `NO_FILTERS` keeps everything; one category; two impacts; category AND status; `'gais'` matches venue "Bord Gáis Energy Theatre"; `'ire v'` matches short title "IRE v ENG"; `'   '` filters nothing; `toggleValue(['sport'], 'concert', EVENT_CATEGORIES)` → `['concert','sport']` and toggling `'sport'` off again → `['concert']`; `isFiltering(NO_FILTERS)` false, `isFiltering({ ...NO_FILTERS, query: 'x' })` true.

**`src/domain/gaps.ts`**: the gap finder. An **opportunity gap** is a maximal run of 2027 days with no High or Peak event, at least `minDays` long. Placeholders never count as demand (`dayImpact` already skips them).
```ts
export const GAP_MIN_DAY_OPTIONS = [3, 5, 7] as const
export const DEFAULT_GAP_MIN_DAYS = 5
export interface Gap {
  start: string
  end: string
  days: number
  /** Fridays in the gap whose Saturday is in the gap too. */
  weekends: number
  /** Our own entries already in the gap: hrc_promo, private_event or placeholder rows, in date order. */
  planned: CalendarEvent[]
}
export function isBusyDay(events: readonly CalendarEvent[], iso: string): boolean  // dayImpact is high or peak
export function findGaps(events: readonly CalendarEvent[], minDays: number = DEFAULT_GAP_MIN_DAYS): Gap[]
export function gapOn(gaps: readonly Gap[], iso: string): Gap | undefined
/** Fridays of 2027 where Friday and Saturday are both quiet. 31 Dec is left out (its Saturday is in 2028). */
export function quietWeekends(events: readonly CalendarEvent[]): string[]
```
Tests (exact; use a `makeEvent` helper like the one in `poster.test.ts`):
- `findGaps([])` → one gap `2027-01-01`..`2027-12-31`, `days` 365, `weekends` 52, `planned` `[]`.
- One **high** event on `2027-03-10` → two gaps: `2027-01-01`..`2027-03-09` (68 days, 10 weekends) and `2027-03-11`..`2027-12-31` (296 days, 42 weekends).
- One **medium** event on `2027-03-10` → still one 365-day gap.
- One **peak placeholder** on `2027-03-10` → one 365-day gap whose `planned` holds it.
- High events on `2027-03-10` and `2027-03-14`: with `minDays` 3 the result includes `2027-03-11`..`2027-03-13` (3 days, 1 weekend); with 5 it does not.
- `quietWeekends([])` has 52 entries, first `2027-01-01`, last `2027-12-24`. With a high event on `2027-01-02` the first is `2027-01-08`.

The gap finder always runs on **all** events, never the filtered list: filtering out Sport must not invent quiet days.

**`src/domain/dashboard.ts`**:
```ts
export interface BusyDay { date: string; impact: Impact; events: CalendarEvent[] }
export interface DashboardStats {
  total: number
  byStatus: Record<EventStatus, number>
  byCategory: { category: EventCategory; count: number }[]  // all 9, in EVENT_CATEGORIES order
  dayCounts: Record<Impact, number>                        // 2027 days whose dayImpact is each level
  months: { month: number; high: number; peak: number }[]  // 12 entries, 0-based month
  busiestDays: BusyDay[]
}
export function dashboardStats(events: readonly CalendarEvent[], busiestCount = 10): DashboardStats
```
- `busiestDays`: days with at least one non-placeholder event, ranked by `dayImpact` (high to low), then the number of non-placeholder events that day (more first), then date (earlier first). `events` is `eventsOnDay` without placeholders.
- Tests: a peak event `2027-03-13`..`2027-03-17` plus a high event on `2027-03-17` → `dayCounts` `{ peak: 5, high: 0, medium: 0, low: 0 }` and `months[2]` `{ month: 2, high: 0, peak: 5 }`. Peak A and high B on `2027-06-26` plus high C on `2027-06-25`, `busiestCount` 2 → `[{ date: '2027-06-26', impact: 'peak', events: [A, B] }, { date: '2027-06-25', impact: 'high', events: [C] }]`. `byStatus` and `byCategory` counts on a small mixed list, zeros included. `dashboardStats([])` has `total` 0 and `busiestDays` `[]`.

Commit: `Phase 4: calendar, filter, gap and dashboard logic`.

### 3. View state in the URL (`src/views/viewState.ts`)
```ts
export const VIEWS = ['year', 'month', 'week', 'dashboard'] as const
export type View = (typeof VIEWS)[number]
export interface ViewState {
  view: View
  month: number        // 0-based
  week: string         // a Monday, FIRST_WEEK..LAST_WEEK
  filters: EventFilters
  gapMinDays: number   // one of GAP_MIN_DAY_OPTIONS
}
export const DEFAULT_VIEW_STATE: ViewState  // year, 0, FIRST_WEEK, NO_FILTERS, DEFAULT_GAP_MIN_DAYS
export function parseViewState(search: string): ViewState
export function serializeViewState(state: ViewState, isSample: boolean): string  // no leading '?'
/** Changes view and keeps month and week in step (rules below). */
export function switchView(state: ViewState, view: View): ViewState
/** Week view on the week holding `iso`. */
export function openWeek(state: ViewState, iso: string): ViewState
```
URL parameters, in this order; each is left out when it has its default value:

| Param | Value | Parse rule |
|---|---|---|
| `sample` | bare key, no `=` | only written when `isSample`; `loadData` already reads it |
| `view` | `month`, `week`, `dashboard` | unknown → `year` |
| `month` | `1`..`12` (1-based in the URL) | anything else → January |
| `week` | `YYYY-MM-DD` | a real date: snapped with `mondayOf`, then `clampWeek`; invalid → `FIRST_WEEK` |
| `cat`, `impact`, `status` | comma lists, e.g. `cat=concert,sport` | unknown values dropped, duplicates removed, enum order |
| `q` | `encodeURIComponent(query)` | decoded by `URLSearchParams` |
| `gap` | `3` or `7` | anything else → 5 |

Build the string by hand (`parts.join('&')`) so `sample` stays bare and commas stay unencoded.

`switchView` rules:
- To `week`: if `state.week` doesn't touch `state.month`, set `week` to `mondayOf` the 1st of that month.
- To `month`: set `month` to the month of `week + 3 days` (its Thursday), clamped into 2027.
- To `year` or `dashboard`: only `view` changes.

Tests (exact):
- `parseViewState('')` equals `DEFAULT_VIEW_STATE`.
- `'?view=month&month=3'` → view `month`, month 2.
- `'?view=week&week=2027-03-17'` → week `2027-03-15`.
- `'?week=2026-12-01'` → `FIRST_WEEK`; `'?week=2028-01-05'` → `LAST_WEEK`; `'?week=2027-02-30'` → `FIRST_WEEK`.
- `'?cat=sport,bogus,concert,sport&impact=peak,high'` → categories `['concert','sport']`, impacts `['high','peak']`.
- `'?view=nope&month=13&gap=4'` equals `DEFAULT_VIEW_STATE`.
- `serializeViewState(DEFAULT_VIEW_STATE, false)` → `''`; with `true` → `'sample'`.
- Month view, March, sample → `'sample&view=month&month=3'`.
- Query `Bord Gáis` → contains `'q=Bord%20G%C3%A1is'`.
- A state with every field set survives `parseViewState('?' + serializeViewState(state, false))` unchanged.
- `switchView({ ...DEFAULT_VIEW_STATE, month: 2 }, 'week').week` → `'2027-03-01'`.
- `switchView({ ...DEFAULT_VIEW_STATE, month: 2, week: '2027-03-15' }, 'week').week` → `'2027-03-15'`.
- `switchView({ ...DEFAULT_VIEW_STATE, week: '2027-03-29' }, 'month').month` → 3.
- `switchView(DEFAULT_VIEW_STATE, 'month').month` → 0.
- `openWeek(DEFAULT_VIEW_STATE, '2027-06-26')` → view `week`, week `'2027-06-21'`.

Commit: `Phase 4: view state in the URL`.

### 4. Components
**`IMPACT_BORDER`**: add to `src/components/poster/impactStyles.ts`:
```ts
export const IMPACT_BORDER: Record<Impact, string> = {
  low: 'border-impact-low', medium: 'border-impact-medium', high: 'border-impact-high', peak: 'border-impact-peak',
}
```

**`AppBar`** (`{ view, onViewChange, isSample }`):
- `<header className="mb-4 flex flex-wrap items-center gap-4">`.
- Brand text "HRC Dublin 2027" in a `<p>` (display font, gold). **No `<h1>` and no logo here**: the poster header owns both, and `e2e/smoke.spec.ts` needs exactly one of each.
- `<nav aria-label="Views">` with a `<ul>` of four `<button type="button">`: Year, Month, Week, Dashboard. The current one has `aria-current="page"` and `bg-gold text-ink`; the others `border border-line text-bone/80 hover:text-gold`.
- When `isSample`: a small outlined tag reading `Sample data` (not the poster badge's text).

**`FilterBar`** (`{ filters, onChange, shownCount, totalCount }`), under the AppBar in every view:
- Three groups, each a `<fieldset>` with a `<legend>` (Category, Impact, Status) holding toggle chips: `<button type="button" aria-pressed>`. Order: `EVENT_CATEGORIES`, `IMPACTS`, `EVENT_STATUSES`; labels from `labels.ts`. On: `border-gold bg-gold/15 text-gold`; off: `border-line text-bone/70`. Toggling uses `toggleValue`.
- `<input type="search" aria-label="Search events" placeholder="Search title or venue">`.
- A `Clear filters` button, disabled when `!isFiltering(filters)`; it calls `onChange(NO_FILTERS)`.
- `<p aria-live="polite">Showing {shownCount} of {totalCount} events</p>`.
- Test: clicking "Sport" calls `onChange` with `categories: ['sport']`; "Clear filters" is disabled with `NO_FILTERS`; the text "Showing 3 of 25 events".

**`EventChip`** (`{ event, label }`), used by the Month view: an `<li>` with `IMPACT_FILL[event.impact]`, `text-xs`, `truncate`, `rounded-sm`, `px-1`; TBC adds `border border-dashed border-current`; a placeholder gets `border border-dotted border-gold italic text-gold-soft` and no fill. The visible label is `aria-hidden` with `title={eventDescription(event)}`, followed by a `sr-only` `eventDescription(event)`, the same pattern as the poster.

Commit: `Phase 4: app bar, filter bar and event chip`.

### 5. Views
**`MonthView`** (`{ month, events, trainings, gaps, gapMinDays, onMonthChange, onOpenWeek }`):
- Header: `<h1>` "March 2027"; buttons "Previous" and "Next" with `aria-label` "Previous month" / "Next month", disabled in January / December; `<select aria-label="Month">` of the 12 months.
- Under it, the weekday names Mon to Sun, then an `<ol aria-label="Days, March 2027" className="grid grid-cols-7 …">` with one `<li>` per cell of `monthWeeks(month)`. Cells outside the month are empty and `aria-hidden`.
- A day cell (`bg-panel`, or `bg-weekend` on Sat/Sun, `border border-line`, `min-h-28`):
  - a heat strip along the top in `IMPACT_HEAT[dayImpact]` when there is one;
  - the day number as a button with `aria-label` `Open the week of {formatDayLong(iso)}`, calling `onOpenWeek(iso)`;
  - when `gapOn(gaps, iso)`: a tag `Opportunity` (`text-xs border border-dashed border-gap text-bone/70`);
  - `<ul aria-label="Events">` of the first `MONTH_CELL_MAX_EVENTS = 4` of `eventsOnDay`, each an `EventChip` labelled `event.title` (plus ` · TBC` when TBC); then `+{n} more` when there are more;
  - the day's trainings (`trainingsOnDay`) as `bg-training text-ink text-xs` lines: `10:00 Allergen refresher`.
- Under the grid, one legend line: `Opportunity: part of a run of {gapMinDays} or more days with no High or Peak event. Room for our own events.`
- Tests: heading "March 2027"; five events on `2027-03-10` show four chips and `+1 more`; "Previous month" disabled at month 0 and "Next month" at month 11; clicking `Open the week of Wednesday 17 March` calls `onOpenWeek('2027-03-17')`; a gap `2027-03-01`..`2027-03-07` gives seven `Opportunity` tags.

**`WeekView`** (`{ weekStart, events, trainings, gaps, onWeekChange }`):
- Header: `<h1>` `formatWeekTitle(weekStart)`; buttons "Previous week" / "Next week" (disabled at `FIRST_WEEK` / `LAST_WEEK`) calling `onWeekChange(shiftWeek(weekStart, ±1))`.
- `grid grid-cols-7 gap-2`: one `<section aria-labelledby>` per day of `weekDays(weekStart)` with an `<h2>` `formatDayShort(iso)`, the heat strip and the `Opportunity` tag as in the Month view.
- Days outside 2027 show only the muted text `Outside 2027`.
- Every event of the day (no limit) as a card: `bg-panel p-2 border-l-4 {IMPACT_BORDER}`; the full title (`text-sm font-semibold`); `{venue} · {CATEGORY_LABEL}` in `text-xs text-bone/70`; an impact badge (`IMPACT_FILL`, text from `IMPACT_LABEL`); a `TBC` badge (dashed border) or `Placeholder` badge (dotted gold border) when relevant; `~13,000 people` when `expected_attendance` is set (`toLocaleString('en-IE')`); and, when `source_url` is set, a link `Source` with `target="_blank" rel="noopener noreferrer"` and a `sr-only` "(opens in a new tab)". Don't show `notes`.
- Then the day's trainings: `10:00 to 11:30 · Allergen refresher · FOH`.
- Tests: heading `Week of 15 March 2027`; a card shows title, venue line, `TBC` badge and the `Source` link's `href`; at `FIRST_WEEK` the four December days say `Outside 2027` and "Previous week" is disabled; a training shows its time range.

**`Dashboard`** (`{ events, isFiltering, gaps, gapMinDays, quietWeekends, onGapMinDaysChange, onOpenWeek }`). `events` are the **filtered** events; `gaps` and `quietWeekends` come from **all** events.
- `<h1>Dashboard</h1>`; when `isFiltering`: `Stats use the current filters. Opportunities always use every event.`
- Four tiles (`bg-panel border border-line p-4`; number in `font-display text-4xl text-gold tabular-nums`):
  - **Events**: `total`; sub-line `{confirmed} confirmed · {tbc} TBC`.
  - **Peak days**: `dayCounts.peak`.
  - **High days**: `dayCounts.high`.
  - **Opportunities**: `gaps.length`; sub-line `{sum of days} quiet days in runs of {gapMinDays}+`.
- `<h2>Busy days by month</h2>`: a `<table>` with Month, High, Peak and a bar cell. The bar is a `h-3 w-full bg-line` track holding two inline segments, `bg-impact-peak` then `bg-impact-high`, with widths `peak / 31 * 100 %` and `high / 31 * 100 %`. The numbers in the table carry the meaning; the bar cell is `aria-hidden`.
- `<h2>Busiest days</h2>`: `<ol>` of `busiestDays`: `formatDayShort(date)`, an impact badge, the first three titles joined with `, ` and `+{n} more`, and an `Open week` button (`onOpenWeek(date)`).
- Every `Open week` button has the visible text `Open week` and `aria-label` `Open the week of {formatDayLong(date)}`, so each has a unique name.
- `<h2>Opportunities</h2>`: a `<select aria-label="Minimum quiet days">` with 3, 5 and 7 calling `onGapMinDaysChange`; then a `<ul>` of gaps: `formatDateRange(start, end)` · `{days} days` · `{weekends} quiet weekend` (`weekends` when not 1), plus `Planned: {titles}` when `planned` isn't empty, and an `Open week` button (`onOpenWeek(start)`).
- `<h2>Quiet weekends</h2>`: Friday–Saturday pairs with no High or Peak event, e.g. `Fri 8 Jan – Sat 9 Jan`, each with an `Open week` button.
- `<h2>Events by category</h2>`: a two-column table of `byCategory`.
- Tests: the tile numbers for a small known list; the filtering note shows only when `isFiltering`; a gap renders `11 to 13 March · 3 days · 1 quiet weekend`; choosing 7 calls `onGapMinDaysChange(7)`; the button `Open the week of Thursday 11 March` calls `onOpenWeek('2027-03-11')`.

Commit: `Phase 4: month, week and dashboard views`.

### 6. `App.tsx`
- Keep `data` exactly as now (`useMemo` over `loadData(dataSourceFromSearch(…))`).
- `const [state, setState] = useState(() => parseViewState(window.location.search))`.
- On every state change, `window.history.replaceState(null, '', window.location.pathname + (s ? '?' + s : ''))` where `s = serializeViewState(state, data.isSample)`. Use `replaceState` only, so typing in the search box doesn't flood the history.
- `useMemo`: `shown = filterEvents(data.events, state.filters)`; `gaps = findGaps(data.events, state.gapMinDays)`; `weekends = quietWeekends(data.events)`.
- Render inside `<main className="min-h-dvh bg-ink p-4">`: `AppBar`, `DataWarnings`, `FilterBar` (`shownCount` = `shown.length`, `totalCount` = `data.events.length`), then the current view: the `YearPoster` (with `shown`), `MonthView`, `WeekView` or `Dashboard`. View buttons go through `switchView`; every `onOpenWeek` goes through `openWeek`. The other callbacks set one field: `onMonthChange` → `month`, `onWeekChange` → `week`, `onGapMinDaysChange` → `gapMinDays`, `FilterBar`'s `onChange` → `filters`.
- `src/App.test.tsx`: in `beforeEach`, call `window.history.replaceState(null, '', '/?sample')` so the counts use the fixed sample file. Test that:
  - the poster shows by default;
  - clicking "Month" shows the `<h1>` "January 2027" and `window.location.search` becomes `?sample&view=month`;
  - clicking "Dashboard" shows the `<h1>` "Dashboard";
  - typing `cruise` in the search box changes the "Showing … of 25 events" text.

Commit: `Phase 4: wire the views into the app`.

### 7. End-to-end tests and checks
`e2e/views.spec.ts` (collect `console` errors and `pageerror`s in every test and assert none):
- `/?sample`: click "Month" → `<h1>` "January 2027" and the URL contains `view=month`; click "Next month" → "February 2027".
- `/?sample&view=month&month=6` opens on "June 2027" (reload-safe).
- Click "Week" → an `<h1>` starting `Week of`; click "Dashboard" → `<h1>` "Dashboard" and an `<h2>` "Opportunities".
- On `/?sample`, click the "Cruise" chip → the "Showing … of 25 events" text changes, and the poster is still visible.

No new visual snapshots: only the poster has one.

Run, all green:
```bash
npm run check
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:e2e
TZ=America/Los_Angeles npx vitest run
TZ=Pacific/Auckland npx vitest run
grep -rn "#[0-9a-fA-F]\{3,6\}" src --include=*.tsx   # must print nothing
grep -rnE "new Date\(['\"\`]" src                    # must print nothing
grep -rn "new Date()" src                            # must print nothing
```

### 8. Screenshots for the user
With `npm run preview` running, a short Playwright script (deviceScaleFactor 2, **live** data) saves into `screenshots/phase-4/` (gitignored):
- `poster-full.png`: viewport 1920×1400, the `year-poster` element at `/`.
- `poster-detail.png`: a clip of the June and July rows, to show the run-on labels.
- `month.png`: `/?view=month&month=6`, viewport 1600×1200, full page.
- `week.png`: `/?view=week&week=2027-06-21`, viewport 1600×1200, full page.
- `dashboard.png`: `/?view=dashboard`, viewport 1600×1200, full page.

Send all five with the file-sending tool. Ask for feedback on the label font and run-on, the Month and Week layouts, and what the Dashboard should show first.

### 9. Finish
Tick Phase 4 in `docs/ROADMAP.md`, commit `Phase 4: views, filters, gap finder`, push. Then check CI:
```bash
gh api "repos/kaiquehonorato/hrc-dublin-2027-calendar/commits/$(git rev-parse HEAD)/check-runs" --jq '.check_runs[] | "\(.status) \(.conclusion)"'
```
Re-check every minute or two until `completed`. If **only** the poster snapshot fails in CI, download the `playwright-report` artifact and look at the diff: anti-aliasing on text edges only → you may raise `maxDiffPixelRatio` to at most `0.03` and say so; real layout differences → fix the cause. Never skip the test or delete the baseline.

## Done when (all must be true)
- [ ] Step 0 sync done; `npm run check` passes with 0 lint warnings
- [ ] `npm run test:e2e` passes: smoke unchanged, poster spec with the regenerated snapshot, `views.spec.ts`
- [ ] Unit tests pass under `TZ=America/Los_Angeles` and `TZ=Pacific/Auckland`
- [ ] Every exact-value test listed in steps 1 to 3 exists and passes
- [ ] The three greps in step 7 print nothing
- [ ] No new dependencies (`git diff <phase start> -- package.json` shows no change)
- [ ] No files changed outside the list above
- [ ] The view and filters survive a reload (covered by `views.spec.ts`)
- [ ] CI is green on the pushed commit
- [ ] Five screenshots sent to the user

## Report (end of chat)
1. What was done: a short bullet list.
2. The last 15 lines of `npm run check`, and the e2e summary line.
3. Screenshots sent (file names), and the user's feedback if any.
4. **Questions for Opus**: anything skipped or uncertain, any deviation from this handoff and why, any change to `maxDiffPixelRatio`, and anything on the poster that looks wrong with the run-on labels.
5. Tick the box in `docs/ROADMAP.md`, commit and push.
6. Final line:
   **"Next: switch to Opus 5.5 / xhigh, open a new chat, paste: `Review Phase 4 per docs/ROADMAP.md (R4), run /code-review, then write docs/handoffs/phase-5.md and docs/handoffs/phase-5T.md.`"**
