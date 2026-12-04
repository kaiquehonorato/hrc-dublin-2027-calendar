# Phase 5: Drag and drop, edit drawer, future events, undo

**Model:** Haiku 5.5, effort high
**Opening line to paste in a new chat:** `Read docs/handoffs/phase-5.md and execute it exactly. If that file is missing, first run: git fetch origin ccr-f8fbc550-plqsmu && git merge --ff-only FETCH_HEAD`

## Goal
The team can change the calendar by hand:
- **Drag** an event to another day on the Year poster, in the Month view or in the Week view.
- **Click** an event to open an edit drawer. It has every field, uses the same zod check as the data files, and can **delete** the event.
- **Add** an outside event, or a dotted **"Future event"** placeholder for our own plans. You can drag the Future event chip onto a day, click it, or use "Add future event" next to a gap on the Dashboard.
- **Undo and redo** every change with buttons, Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z.

Edits live only in the browser tab; Phase 6 saves them to Supabase. The page warns before a reload throws edits away.

## How to use this handoff
R4 built this phase once and verified it end to end: typecheck, lint, 242 unit tests, e2e runs repeated 12 times, both test time zones, and an unchanged poster snapshot. **Every code block below is that verified code.**
- **Copy each block exactly**, comments included. Don't reformat, rename, reorder or "improve" anything.
- A block marked **full file** replaces the whole file, or creates it if it is new.
- A block marked **diff** shows changes in place: lines with `-` go, lines with `+` come in, and unmarked lines are context that must already be there. Apply diffs by editing; don't paste the `+`/`-` signs.
- If a check fails, first compare your file with the block line by line. Most failures are copy slips.

## Read first
- `CLAUDE.md`: all rules. Rules 1 (scope), 2 (green check), 5 (tokens only) and 7 (zod at every boundary) matter most here.
- `docs/ROADMAP.md`: "Decisions already made" and the R4 log.
- `src/App.tsx`, `src/views/*.tsx`, `src/components/EventChip.tsx`, `src/components/poster/EventBar.tsx` and `MonthRow.tsx`: the code you change.
- `src/domain/schemas.ts`, `calendar.ts`, `poster.ts` (`eventDescription`, `eventLabel`, `formatDateRange`) and `src/views/viewState.ts`.

## Scope (do exactly this)
1. Pure, tested domain code:
   - the edit history (undo and redo of whole-row changes, soft delete);
   - event edits (move, add, edit, delete);
   - the event form (text draft ↔ `CalendarEvent` through `EventSchema`);
   - two calendar helpers, and `contextDate` in `viewState.ts`.
2. Schema:
   - `private_event` may be confirmed without a source (an R4 decision);
   - blank required text gets the message "Required".
3. The `alert` colour token.
4. The drawer (native `<dialog>`), the event form and the edit bar.
5. Drag and drop with `@dnd-kit/core` 6.3.1 in the Year, Month and Week views.
6. App wiring, unit, component and e2e tests, and screenshots.

## Out of scope (do NOT do)
- **Trainings:** no editing, dragging or clash warnings (that is Phase 5T). Trainings show exactly as before.
- **Saving** anywhere: no localStorage, Supabase or files (Phase 6).
- A `start_time` field for events (R4 decision: times stay in `notes`).
- Keyboard drag (`KeyboardSensor`). Keyboard users change dates in the drawer.
- Show/hide toggles, a Day view and printing (Phase 5V), and the A1 print (Phase 7).
- Any dependency except `@dnd-kit/core`: no `@dnd-kit/sortable`, no `@dnd-kit/modifiers`, no form or dialog library.
- Code splitting for the "chunk larger than 500 kB" build warning (Phase 8). The warning is expected.
- Changes to `data/`, `src/data/loadData.ts`, `public/brand/`, `.claude/`, `netlify.toml`, the CI workflow or the poster snapshot PNG. **The poster must look exactly as before**, so `e2e/poster.spec.ts` must pass without regenerating its snapshot.

If something seems needed but is listed here, stop and write it under **Questions for Opus**.

## Why the code looks like this (R4 decisions)
- **Click or drag.** A mouse drag starts after 6 px and a touch drag after a 250 ms press. A plain click still opens the drawer, and a swipe still scrolls.
- **Drop day.** `pointerWithin` makes the day under the pointer the drop day.
- **Grabbed day.**
  - Month chips and Week cards carry their own day (`fromIso`).
  - A poster bar spans several days, so `CalendarDnd` reads the day under the pointer when the drag starts (`elementsFromPoint` + `data-day`).
  - `grabbedDay` keeps that day inside the event, so a run-on label counts as the last day.
  - Every day of the event moves by the same amount. A 3-day event dropped by its middle day lands with its middle day on the drop day.
- **Refused moves.** A move out of 2027 is refused with a notice. Dropping on the grabbed day does nothing.
- **History.**
  - It stores whole rows (before and after), at most 50 steps.
  - Delete is a soft delete (`deleted_at`), and the views only see live rows.
  - Phase 6 writes the same before/after pairs to Supabase and the audit log.
- **The drawer** is a native `<dialog>` opened with `showModal()`:
  - focus stays inside it, the page behind is inert, and Esc closes it;
  - focus goes to Title when it opens, and back to the opener when it closes.
- **Shortcuts.** Ctrl/Cmd+Z do nothing while the drawer is open or in a text field, where the browser's own text undo wins.
- **Announcements.** dnd-kit's own announcements read out internal ids, so they are silenced. The edit bar's polite status line says what happened instead.
- **One clock.** `src/data/clock.ts` is the only file that reads the clock or makes ids.
- **Defaults for new rows.**
  - A Future event starts as HRC promo, Medium, Placeholder.
  - A new outside event starts as Concert, Medium, TBC, because Confirmed needs a source URL.
- **`private_event` needs no source**, like `hrc_promo`: the team takes these bookings itself, so there is nothing to cite. CLAUDE.md rule 3 is updated to match.
- **The `alert` token** (`#ef6c4a`) marks form errors now, and training clashes in 5T. Its contrast is 6.07:1 on panel and 6.52:1 on ink.

## Files to create / change
| Step | File | |
|---|---|---|
| 1 | `src/domain/calendar.ts`, `calendar.test.ts` | `isIsoDate`, `firstOfMonth` |
| 1 | `src/views/viewState.ts`, `viewState.test.ts` | use them; `contextDate` |
| 1 | `src/domain/schemas.ts`, `schemas.test.ts` | `private_event`, "Required" |
| 1 | `CLAUDE.md` | rule 3, clock line |
| 1 | `src/data/clock.ts` | new |
| 1 | `src/domain/history.ts`, `eventEdits.ts`, `eventForm.ts` + a `.test.ts` each | new |
| 2 | `src/theme/tokens.css`, `src/test/setup.ts` | `alert` token, `<dialog>` polyfill |
| 2 | `src/components/formStyles.ts`, `FormField.tsx`, `Drawer.tsx`, `EventDrawer.tsx`, `EventDrawer.test.tsx` | new |
| 3 | `package.json`, `package-lock.json` | `@dnd-kit/core` |
| 3 | `src/components/dragDrop.ts`, `shortcuts.ts`, `shortcuts.test.ts`, `CalendarDnd.tsx`, `EditBar.tsx` | new |
| 4 | `src/components/EventChip.tsx`, `poster/EventBar.tsx`, `poster/MonthRow.tsx` | draggable, clickable |
| 4 | `src/views/YearPoster.tsx`, `MonthView.tsx`, `WeekView.tsx`, `Dashboard.tsx` + their tests | drop targets, `onOpenEvent` |
| 4 | `src/App.tsx`, `src/App.test.tsx` | wiring |
| 5 | `e2e/editing.spec.ts` | new |
| 7 | `docs/ROADMAP.md` | tick Phase 5 |

## Shared rules for all code
- Dates are `YYYY-MM-DD` strings, parsed only with date-fns `parseISO`. Never `new Date('2027-…')`.
- **Only `src/data/clock.ts`** may call `new Date()` or `crypto.randomUUID()`. Domain code takes "now" and ids as arguments.
- Colours only through token classes. No hex values in `.tsx` files.
- A `.tsx` file exports components only (the react-refresh lint rule). Shared constants live in `.ts` files (`formStyles.ts`, `dragDrop.ts`).
- Use `CalendarEvent`, never `Event`.

## Steps

### 0. Sync and install
```bash
git fetch origin ccr-f8fbc550-plqsmu && git merge --ff-only FETCH_HEAD
```
"Already up to date" is fine. If the merge is refused, run `git log --oneline -1 -- docs/handoffs/phase-5.md`. If that prints a commit, your branch already holds this work, so carry on. If it prints nothing, stop and ask the user.

Then run `npm ci` and `npm run check`. It must be green (188 tests) before you change anything.

After **each** of steps 1 to 5: run `npm run check`, commit with the message given, and push to your session branch.

### 1. Domain: history, event edits, the event form

**a. `src/domain/calendar.ts`** (diff). `isIsoDate` moves here from `viewState.ts`, so the form can use it too.
```diff
--- a/src/domain/calendar.ts
+++ b/src/domain/calendar.ts
@@ -1,4 +1,4 @@
-import { addDays, endOfMonth, format, parseISO, startOfISOWeek } from 'date-fns'
+import { addDays, endOfMonth, format, isValid, parseISO, startOfISOWeek } from 'date-fns'
 import { compareImpactDesc } from './impact'
 import type { CalendarEvent, Training } from './types'
 
@@ -62,6 +62,18 @@ export function yearDays(): string[] {
   return days
 }
 
+/** A real YYYY-MM-DD date (2027-02-30 is not). */
+export function isIsoDate(value: string): boolean {
+  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
+  const date = parseISO(value)
+  return isValid(date) && format(date, DAY_FORMAT) === value
+}
+
+/** YYYY-MM-DD of the 1st of a 0-based month of 2027. */
+export function firstOfMonth(month: number): string {
+  return format(new Date(YEAR, month, 1), DAY_FORMAT)
+}
+
 export function isInYear(iso: string): boolean {
   return iso >= YEAR_START && iso <= YEAR_END
 }
```

**b. `src/domain/calendar.test.ts`** (diff)
```diff
--- a/src/domain/calendar.test.ts
+++ b/src/domain/calendar.test.ts
@@ -4,10 +4,12 @@ import {
   LAST_WEEK,
   clampWeek,
   eventsOnDay,
+  firstOfMonth,
   formatDayLong,
   formatDayShort,
   formatWeekTitle,
   isInYear,
+  isIsoDate,
   mondayOf,
   monthWeeks,
   shiftWeek,
@@ -109,6 +111,18 @@ describe('year and month checks', () => {
     expect(isInYear('2027-12-31')).toBe(true)
   })
 
+  it('knows real YYYY-MM-DD dates', () => {
+    expect(isIsoDate('2027-02-28')).toBe(true)
+    expect(isIsoDate('2027-02-30')).toBe(false)
+    expect(isIsoDate('2027-2-3')).toBe(false)
+    expect(isIsoDate('')).toBe(false)
+  })
+
+  it('gives the 1st of a month', () => {
+    expect(firstOfMonth(0)).toBe('2027-01-01')
+    expect(firstOfMonth(11)).toBe('2027-12-01')
+  })
+
   it('knows which weeks touch a month', () => {
     expect(weekTouchesMonth('2027-03-29', 3)).toBe(true)
     expect(weekTouchesMonth('2027-03-22', 3)).toBe(false)
```

**c. `src/views/viewState.ts`** (diff). It uses the two helpers and adds `contextDate`: the day a form opened from the edit bar starts on.
```diff
--- a/src/views/viewState.ts
+++ b/src/views/viewState.ts
@@ -1,5 +1,15 @@
-import { format, isValid, parseISO } from 'date-fns'
-import { FIRST_WEEK, YEAR_END, YEAR_START, addDaysIso, clampWeek, mondayOf, weekTouchesMonth } from '../domain/calendar'
+import { parseISO } from 'date-fns'
+import {
+  FIRST_WEEK,
+  YEAR_END,
+  YEAR_START,
+  addDaysIso,
+  clampWeek,
+  firstOfMonth,
+  isIsoDate,
+  mondayOf,
+  weekTouchesMonth,
+} from '../domain/calendar'
 import { DEFAULT_GAP_MIN_DAYS, GAP_MIN_DAY_OPTIONS } from '../domain/gaps'
 import { NO_FILTERS, type EventFilters } from '../domain/filters'
 import { EVENT_CATEGORIES, EVENT_STATUSES, IMPACTS } from '../domain/schemas'
@@ -31,15 +41,6 @@ export const DEFAULT_VIEW_STATE: ViewState = {
   gapMinDays: DEFAULT_GAP_MIN_DAYS,
 }
 
-const DAY_FORMAT = 'yyyy-MM-dd'
-
-/** A real YYYY-MM-DD date (2027-02-30 is not). */
-function isRealIsoDate(value: string): boolean {
-  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
-  const date = parseISO(value)
-  return isValid(date) && format(date, DAY_FORMAT) === value
-}
-
 /** Keeps the listed values that are known, in enum order, with no duplicates. */
 function knownValues<T extends string>(raw: string | null, known: readonly T[]): T[] {
   if (!raw) return []
@@ -57,7 +58,7 @@ function parseMonth(raw: string | null): number {
 }
 
 function parseWeek(raw: string | null): string {
-  if (raw === null || !isRealIsoDate(raw)) return FIRST_WEEK
+  if (raw === null || !isIsoDate(raw)) return FIRST_WEEK
   return clampWeek(mondayOf(raw))
 }
 
@@ -113,8 +114,7 @@ function monthOfWeek(monday: string): number {
  */
 export function changeMonth(state: ViewState, month: number): ViewState {
   if (weekTouchesMonth(state.week, month)) return { ...state, month }
-  const firstOfMonth = `2027-${String(month + 1).padStart(2, '0')}-01`
-  return { ...state, month, week: mondayOf(firstOfMonth) }
+  return { ...state, month, week: mondayOf(firstOfMonth(month)) }
 }
 
 /**
@@ -141,3 +141,13 @@ export function switchView(state: ViewState, view: View): ViewState {
 export function openWeek(state: ViewState, iso: string): ViewState {
   return { ...changeWeek(state, iso), view: 'week' }
 }
+
+/**
+ * The day a new event starts on when it is added from the edit bar: the week's
+ * Monday in the Week view (1 January for the first week), otherwise the 1st of
+ * the current month.
+ */
+export function contextDate(state: ViewState): string {
+  if (state.view === 'week') return state.week < YEAR_START ? YEAR_START : state.week
+  return firstOfMonth(state.month)
+}
```

**d. `src/views/viewState.test.ts`** (diff)
```diff
--- a/src/views/viewState.test.ts
+++ b/src/views/viewState.test.ts
@@ -6,6 +6,7 @@ import {
   DEFAULT_VIEW_STATE,
   changeMonth,
   changeWeek,
+  contextDate,
   openWeek,
   parseViewState,
   serializeViewState,
@@ -154,3 +155,15 @@ describe('openWeek', () => {
     expect(openWeek(DEFAULT_VIEW_STATE, '2027-06-26')).toMatchObject({ view: 'week', week: '2027-06-21', month: 5 })
   })
 })
+
+describe('contextDate', () => {
+  it('is the 1st of the month outside the Week view', () => {
+    expect(contextDate(DEFAULT_VIEW_STATE)).toBe('2027-01-01')
+    expect(contextDate({ ...DEFAULT_VIEW_STATE, month: 5 })).toBe('2027-06-01')
+  })
+
+  it('is the Monday in the Week view, and 1 January for the first week', () => {
+    expect(contextDate({ ...DEFAULT_VIEW_STATE, view: 'week', week: '2027-03-15', month: 2 })).toBe('2027-03-15')
+    expect(contextDate({ ...DEFAULT_VIEW_STATE, view: 'week' })).toBe('2027-01-01')
+  })
+})
```

**e. `src/domain/schemas.ts`** (diff)
```diff
--- a/src/domain/schemas.ts
+++ b/src/domain/schemas.ts
@@ -19,8 +19,8 @@ export const EVENT_CATEGORIES = [
   'hrc_promo',
   'private_event',
 ] as const
-/** Categories that may be confirmed without a source URL: only our own promos. */
-export const CATEGORIES_WITHOUT_SOURCE = ['hrc_promo'] as const
+/** Categories that may be confirmed without a source URL: our own promos and private bookings. */
+export const CATEGORIES_WITHOUT_SOURCE = ['hrc_promo', 'private_event'] as const
 export const DEPARTMENTS = ['FOH', 'BOH', 'Bar', 'Rock Shop', 'Management', 'All'] as const
 export const TRAINING_STATUSES = ['planned', 'confirmed', 'done', 'cancelled'] as const
 
@@ -56,7 +56,7 @@ const IsoTimestampSchema = z.iso.datetime({ offset: true })
 const SourceUrlSchema = z.url({ protocol: /^https?$/ })
 
 /** Required free text: surrounding whitespace is trimmed, and blank is rejected. */
-const RequiredTextSchema = z.string().trim().min(1)
+const RequiredTextSchema = z.string().trim().min(1, 'Required')
 
 /**
  * Longest short_title. A one-day bar on the poster fits about 6 characters,
```

**f. `src/domain/schemas.test.ts`** (diff)
```diff
--- a/src/domain/schemas.test.ts
+++ b/src/domain/schemas.test.ts
@@ -89,6 +89,17 @@ describe('EventSchema', () => {
     expect(result.success).toBe(true)
   })
 
+  it('accepts a confirmed private event without a source_url', () => {
+    const result = EventSchema.safeParse(
+      baseEvent({ category: 'private_event', title: 'Sample: Booking', source_url: undefined }),
+    )
+    expect(result.success).toBe(true)
+  })
+
+  it('says "Required" for a blank title', () => {
+    expect(EventSchema.safeParse(baseEvent({ title: ' ' })).error?.issues[0]?.message).toBe('Required')
+  })
+
   it('accepts a placeholder without a source', () => {
     const result = EventSchema.safeParse(baseEvent({ status: 'placeholder', source_url: undefined }))
     expect(result.success).toBe(true)
```

**g. `CLAUDE.md`**: two text edits.

In rule 3, replace this sentence:
```text
The only exception is our own `hrc_promo` events, which the team confirms itself (the schema enforces this).
```
with:
```text
The only exceptions are our own `hrc_promo` events and `private_event` bookings, which the team confirms itself (the schema enforces this).
```
In "Domain cheat-sheet", add this line right after the line that starts with `- The event type is`:
```text
- Only `src/data/clock.ts` reads the clock (`new Date()`) or makes ids (`crypto.randomUUID()`). Everything else takes them as arguments.
```

**h. `src/data/clock.ts`** (full file)
```ts
/*
 * The only place that reads the clock or makes ids. Domain code takes these
 * values as arguments, so it stays pure and testable.
 */

/** Now, as an ISO timestamp with offset (for deleted_at). */
export function nowIso(): string {
  return new Date().toISOString()
}

/** A new row id (a v4 UUID, as the schemas require). */
export function newId(): string {
  return crypto.randomUUID()
}
```

**i. `src/domain/history.ts`** (full file)
```ts
import type { CalendarEvent, Training } from './types'

/** Undo steps kept. Older steps are dropped. */
export const HISTORY_LIMIT = 50

/**
 * One edit to one row, as the whole row before and after. `before` is null when
 * the row was created. Undo puts `before` back (null removes the row); redo puts
 * `after` back. Deleting is a soft delete: `after` has deleted_at set.
 * Phase 6 writes the same pairs to Supabase and the audit log.
 */
export type Change =
  | { entity: 'event'; label: string; before: CalendarEvent | null; after: CalendarEvent }
  | { entity: 'training'; label: string; before: Training | null; after: Training }

export interface EditorState {
  /** Every row, soft-deleted ones too. Views use liveRows(). */
  events: CalendarEvent[]
  trainings: Training[]
  /** Oldest first: the last entry is the next undo. */
  past: Change[]
  /** The first entry is the next redo. */
  future: Change[]
}

export type EditorAction = { type: 'commit'; change: Change } | { type: 'undo' } | { type: 'redo' }

export function initEditor(events: CalendarEvent[], trainings: Training[]): EditorState {
  return { events, trainings, past: [], future: [] }
}

/** Replaces the row with the same id (keeping its place), appends a new one, or removes it when `row` is null. */
function putRow<T extends { id: string }>(rows: readonly T[], id: string, row: T | null): T[] {
  if (row === null) return rows.filter((item) => item.id !== id)
  const index = rows.findIndex((item) => item.id === id)
  if (index === -1) return [...rows, row]
  return rows.map((item, position) => (position === index ? row : item))
}

/** Writes one side of a change into the rows. */
function apply(state: EditorState, change: Change, side: 'before' | 'after'): EditorState {
  if (change.entity === 'event') {
    return { ...state, events: putRow(state.events, change.after.id, change[side]) }
  }
  return { ...state, trainings: putRow(state.trainings, change.after.id, change[side]) }
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'commit': {
      const next = apply(state, action.change, 'after')
      return { ...next, past: [...state.past, action.change].slice(-HISTORY_LIMIT), future: [] }
    }
    case 'undo': {
      const change = state.past.at(-1)
      if (!change) return state
      const next = apply(state, change, 'before')
      return { ...next, past: state.past.slice(0, -1), future: [change, ...state.future] }
    }
    case 'redo': {
      const [change, ...rest] = state.future
      if (!change) return state
      const next = apply(state, change, 'after')
      return { ...next, past: [...state.past, change], future: rest }
    }
  }
}

/** The rows that are not soft-deleted, in order. */
export function liveRows<T extends { deleted_at?: string | null }>(rows: readonly T[]): T[] {
  return rows.filter((row) => !row.deleted_at)
}
```

**j. `src/domain/history.test.ts`** (full file)
```ts
import { describe, expect, it } from 'vitest'
import { HISTORY_LIMIT, editorReducer, initEditor, liveRows, type Change } from './history'
import type { CalendarEvent } from './types'

function makeEvent(overrides: Partial<CalendarEvent> & { id: string }): CalendarEvent {
  return {
    title: 'Sample: Show',
    start_date: '2027-03-10',
    end_date: '2027-03-12',
    category: 'concert',
    impact: 'medium',
    status: 'confirmed',
    source_url: 'https://example.com/sample',
    ...overrides,
  }
}

const A = makeEvent({ id: 'a' })
const B = makeEvent({ id: 'b', title: 'Sample: Other' })
const MOVED_A = { ...A, start_date: '2027-03-11', end_date: '2027-03-13' }

function change(label: string, before: CalendarEvent | null, after: CalendarEvent): Change {
  return { entity: 'event', label, before, after }
}

describe('editorReducer', () => {
  it('commits a change in place and clears the redo list', () => {
    const state = editorReducer(initEditor([A, B], []), { type: 'commit', change: change('Moved', A, MOVED_A) })
    expect(state.events).toEqual([MOVED_A, B])
    expect(state.past).toHaveLength(1)
    expect(state.future).toEqual([])
  })

  it('appends a new row and removes it again on undo', () => {
    let state = editorReducer(initEditor([A], []), { type: 'commit', change: change('Added', null, B) })
    expect(state.events.map((event) => event.id)).toEqual(['a', 'b'])
    state = editorReducer(state, { type: 'undo' })
    expect(state.events).toEqual([A])
    expect(state.future).toHaveLength(1)
  })

  it('undoes and redoes in order', () => {
    let state = initEditor([A], [])
    state = editorReducer(state, { type: 'commit', change: change('Moved', A, MOVED_A) })
    state = editorReducer(state, { type: 'commit', change: change('Added', null, B) })
    state = editorReducer(state, { type: 'undo' })
    state = editorReducer(state, { type: 'undo' })
    expect(state.events).toEqual([A])
    state = editorReducer(state, { type: 'redo' })
    expect(state.events).toEqual([MOVED_A])
    expect(state.past.map((step) => step.label)).toEqual(['Moved'])
    expect(state.future.map((step) => step.label)).toEqual(['Added'])
  })

  it('returns the same state when there is nothing to undo or redo', () => {
    const state = initEditor([A], [])
    expect(editorReducer(state, { type: 'undo' })).toBe(state)
    expect(editorReducer(state, { type: 'redo' })).toBe(state)
  })

  it('drops redo steps after a new commit', () => {
    let state = editorReducer(initEditor([A], []), { type: 'commit', change: change('Moved', A, MOVED_A) })
    state = editorReducer(state, { type: 'undo' })
    state = editorReducer(state, { type: 'commit', change: change('Added', null, B) })
    expect(state.future).toEqual([])
  })

  it(`keeps only the last ${HISTORY_LIMIT} steps`, () => {
    let state = initEditor([A], [])
    for (let step = 0; step < 60; step++) {
      state = editorReducer(state, { type: 'commit', change: change(String(step), A, A) })
    }
    expect(state.past).toHaveLength(50)
    expect(state.past[0]?.label).toBe('10')
  })

  it('edits trainings through the same steps', () => {
    const training = {
      id: 't',
      title: 'Sample: Briefing',
      department: 'FOH' as const,
      trainer: 'Sample Trainer',
      date: '2027-03-08',
      start_time: '10:00',
      end_time: '11:00',
      attendees: [],
      mandatory: false,
      status: 'planned' as const,
    }
    const moved = { ...training, date: '2027-03-09' }
    let state = initEditor([A], [training])
    state = editorReducer(state, { type: 'commit', change: { entity: 'training', label: 'Moved', before: training, after: moved } })
    expect(state.trainings).toEqual([moved])
    expect(state.events).toEqual([A])
    state = editorReducer(state, { type: 'undo' })
    expect(state.trainings).toEqual([training])
  })
})

describe('liveRows', () => {
  it('leaves out soft-deleted rows and keeps the order', () => {
    const deleted = { ...B, deleted_at: '2027-01-01T10:00:00.000Z' }
    const C = makeEvent({ id: 'c' })
    expect(liveRows([A, deleted, C])).toEqual([A, C])
  })
})
```

**k. `src/domain/eventEdits.ts`** (full file)
```ts
import { differenceInCalendarDays, parseISO } from 'date-fns'
import { addDaysIso, isInYear } from './calendar'
import type { Change } from './history'
import { formatDateRange } from './poster'
import type { CalendarEvent } from './types'

/* Edits to events, as Changes for the history. Pure: the caller passes ids and timestamps. */

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return differenceInCalendarDays(parseISO(to), parseISO(from))
}

/** The event moved by `days`, same length. Undefined when it would leave 2027. */
export function shiftEvent(event: CalendarEvent, days: number): CalendarEvent | undefined {
  const start_date = addDaysIso(event.start_date, days)
  const end_date = addDaysIso(event.end_date, days)
  if (!isInYear(start_date) || !isInYear(end_date)) return undefined
  return { ...event, start_date, end_date }
}

/**
 * The day of the event the user grabbed, kept inside the event's own days: a
 * run-on label counts as the last day, and an unknown point as the first day.
 */
export function grabbedDay(event: CalendarEvent, iso: string | undefined): string {
  if (iso === undefined || iso < event.start_date) return event.start_date
  if (iso > event.end_date) return event.end_date
  return iso
}

export type MoveResult = { ok: true; change: Change } | { ok: false; reason: 'same-day' | 'outside-2027' }

/** Drops the event's `fromIso` day on `toIso`: every day moves by the same amount. */
export function moveEvent(event: CalendarEvent, fromIso: string, toIso: string): MoveResult {
  const days = daysBetween(fromIso, toIso)
  if (days === 0) return { ok: false, reason: 'same-day' }
  const moved = shiftEvent(event, days)
  if (!moved) return { ok: false, reason: 'outside-2027' }
  const label = `Moved ${event.title} to ${formatDateRange(moved.start_date, moved.end_date)}`
  return { ok: true, change: { entity: 'event', label, before: event, after: moved } }
}

export function addEventChange(event: CalendarEvent): Change {
  return { entity: 'event', label: `Added ${event.title}`, before: null, after: event }
}

export function editEventChange(before: CalendarEvent, after: CalendarEvent): Change {
  return { entity: 'event', label: `Edited ${after.title}`, before, after }
}

/** Soft delete: the row stays, with deleted_at set, so undo can bring it back. */
export function deleteEventChange(event: CalendarEvent, at: string): Change {
  return { entity: 'event', label: `Deleted ${event.title}`, before: event, after: { ...event, deleted_at: at } }
}
```

**l. `src/domain/eventEdits.test.ts`** (full file)
```ts
import { describe, expect, it } from 'vitest'
import {
  addEventChange,
  daysBetween,
  deleteEventChange,
  editEventChange,
  grabbedDay,
  moveEvent,
  shiftEvent,
} from './eventEdits'
import type { CalendarEvent } from './types'

function makeEvent(overrides: Partial<CalendarEvent> & { id: string }): CalendarEvent {
  return {
    title: 'Sample: Show',
    start_date: '2027-03-10',
    end_date: '2027-03-12',
    category: 'concert',
    impact: 'medium',
    status: 'confirmed',
    source_url: 'https://example.com/sample',
    ...overrides,
  }
}

const SHOW = makeEvent({ id: 'a' })
const NEW_YEARS_EVE = makeEvent({ id: 'b', start_date: '2027-12-30', end_date: '2027-12-31' })

describe('daysBetween', () => {
  it('counts calendar days, negative when going back', () => {
    expect(daysBetween('2027-03-10', '2027-03-12')).toBe(2)
    expect(daysBetween('2027-03-12', '2027-03-10')).toBe(-2)
  })

  it('is not thrown off by the clock changes', () => {
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2)
    expect(daysBetween('2027-10-30', '2027-11-01')).toBe(2)
  })
})

describe('shiftEvent', () => {
  it('moves both dates and keeps the length', () => {
    expect(shiftEvent(SHOW, 3)).toEqual({ ...SHOW, start_date: '2027-03-13', end_date: '2027-03-15' })
  })

  it('refuses to leave 2027', () => {
    expect(shiftEvent(SHOW, -70)).toBeUndefined()
    expect(shiftEvent(NEW_YEARS_EVE, 1)).toBeUndefined()
  })
})

describe('grabbedDay', () => {
  it('keeps a day inside the event', () => {
    expect(grabbedDay(SHOW, '2027-03-11')).toBe('2027-03-11')
  })

  it('clamps a run-on label to the last day, and an unknown point to the first', () => {
    expect(grabbedDay(SHOW, '2027-03-14')).toBe('2027-03-12')
    expect(grabbedDay(SHOW, '2027-03-01')).toBe('2027-03-10')
    expect(grabbedDay(SHOW, undefined)).toBe('2027-03-10')
  })
})

describe('moveEvent', () => {
  it('moves every day by the distance from the grabbed day to the drop day', () => {
    expect(moveEvent(SHOW, '2027-03-11', '2027-03-20')).toEqual({
      ok: true,
      change: {
        entity: 'event',
        label: 'Moved Sample: Show to 19 to 21 March',
        before: SHOW,
        after: { ...SHOW, start_date: '2027-03-19', end_date: '2027-03-21' },
      },
    })
  })

  it('does nothing when dropped on the grabbed day', () => {
    expect(moveEvent(SHOW, '2027-03-11', '2027-03-11')).toEqual({ ok: false, reason: 'same-day' })
  })

  it('refuses a move out of 2027', () => {
    expect(moveEvent(NEW_YEARS_EVE, '2027-12-30', '2027-12-31')).toEqual({ ok: false, reason: 'outside-2027' })
  })
})

describe('changes', () => {
  it('labels add, edit and delete', () => {
    const renamed = { ...SHOW, title: 'Sample: Gig' }
    expect(addEventChange(SHOW)).toEqual({ entity: 'event', label: 'Added Sample: Show', before: null, after: SHOW })
    expect(editEventChange(SHOW, renamed)).toEqual({ entity: 'event', label: 'Edited Sample: Gig', before: SHOW, after: renamed })
  })

  it('deletes softly, with the timestamp it is given', () => {
    expect(deleteEventChange(SHOW, '2027-01-01T10:00:00.000Z')).toEqual({
      entity: 'event',
      label: 'Deleted Sample: Show',
      before: SHOW,
      after: { ...SHOW, deleted_at: '2027-01-01T10:00:00.000Z' },
    })
  })
})
```

**m. `src/domain/eventForm.ts`** (full file)
```ts
import { addDaysIso, isIsoDate } from './calendar'
import { daysBetween } from './eventEdits'
import { EventSchema } from './schemas'
import type { CalendarEvent, EventCategory, EventStatus, Impact } from './types'

/*
 * The edit drawer's form. Inputs hold text, so the draft is text plus the enum
 * fields. eventFromDraft turns it back into a CalendarEvent through EventSchema,
 * the same zod check every data file goes through (CLAUDE.md rule 7).
 */

export interface EventDraft {
  title: string
  short_title: string
  start_date: string
  end_date: string
  category: EventCategory
  venue: string
  impact: Impact
  status: EventStatus
  expected_attendance: string
  source_url: string
  notes: string
}

export type DraftField = keyof EventDraft
/** The first error message per field. */
export type DraftErrors = Partial<Record<DraftField, string>>
export type DraftResult = { ok: true; event: CalendarEvent } | { ok: false; errors: DraftErrors }

/** 'future' is a placeholder slot for our own plans; 'event' is an outside event, TBC until it has a source. */
export type NewEventKind = 'event' | 'future'

export function draftFromEvent(event: CalendarEvent): EventDraft {
  return {
    title: event.title,
    short_title: event.short_title ?? '',
    start_date: event.start_date,
    end_date: event.end_date,
    category: event.category,
    venue: event.venue ?? '',
    impact: event.impact,
    status: event.status,
    expected_attendance: event.expected_attendance === undefined ? '' : String(event.expected_attendance),
    source_url: event.source_url ?? '',
    notes: event.notes ?? '',
  }
}

/** A blank form on one day. */
export function newEventDraft(date: string, kind: NewEventKind): EventDraft {
  return {
    title: '',
    short_title: '',
    start_date: date,
    end_date: date,
    category: kind === 'future' ? 'hrc_promo' : 'concert',
    venue: '',
    impact: 'medium',
    status: kind === 'future' ? 'placeholder' : 'tbc',
    expected_attendance: '',
    source_url: '',
    notes: '',
  }
}

/** Sets the start date and moves the end date with it, so the event keeps its length. */
export function setDraftStart(draft: EventDraft, start: string): EventDraft {
  if (!isIsoDate(start) || !isIsoDate(draft.start_date) || !isIsoDate(draft.end_date)) {
    return { ...draft, start_date: start }
  }
  const length = Math.max(0, daysBetween(draft.start_date, draft.end_date))
  return { ...draft, start_date: start, end_date: addDaysIso(start, length) }
}

/** Blank text becomes "not set". */
function optionalText(value: string): string | undefined {
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

/**
 * Builds the event from the form and validates it. `base` holds what the form
 * doesn't show: the id, and for an existing event its other fields (created_by …).
 */
export function eventFromDraft(draft: EventDraft, base: { id: string } & Partial<CalendarEvent>): DraftResult {
  const attendance = draft.expected_attendance.trim()
  const candidate = {
    ...base,
    title: draft.title,
    short_title: optionalText(draft.short_title),
    start_date: draft.start_date,
    end_date: draft.end_date,
    category: draft.category,
    venue: optionalText(draft.venue),
    impact: draft.impact,
    status: draft.status,
    expected_attendance: attendance === '' ? undefined : Number(attendance),
    source_url: optionalText(draft.source_url),
    notes: optionalText(draft.notes),
  }
  const result = EventSchema.safeParse(candidate)
  if (result.success) return { ok: true, event: result.data }

  const errors: DraftErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (typeof field === 'string' && field in draft) {
      errors[field as DraftField] ??= issue.message
    }
  }
  // Plainer words for the two zod messages people meet most in the form.
  if (errors.expected_attendance) errors.expected_attendance = 'Enter a whole number, 0 or more'
  if (errors.source_url === 'Invalid URL') errors.source_url = 'Enter a full link that starts with https://'
  return { ok: false, errors }
}
```

**n. `src/domain/eventForm.test.ts`** (full file)
```ts
import { describe, expect, it } from 'vitest'
import { draftFromEvent, eventFromDraft, newEventDraft, setDraftStart, type DraftResult } from './eventForm'
import type { CalendarEvent } from './types'

const SHOW: CalendarEvent = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Sample: Show',
  start_date: '2027-03-10',
  end_date: '2027-03-12',
  category: 'concert',
  impact: 'medium',
  status: 'confirmed',
  source_url: 'https://example.com/sample',
}

const DRAFT = draftFromEvent(SHOW)

function errorsOf(result: DraftResult) {
  return result.ok ? {} : result.errors
}

describe('draftFromEvent and eventFromDraft', () => {
  it('round-trips an event with every field set', () => {
    const full: CalendarEvent = {
      ...SHOW,
      short_title: 'Show',
      venue: 'Sample Hall',
      expected_attendance: 1200,
      notes: 'Doors 19:00',
      created_by: 'Sample Person',
    }
    expect(eventFromDraft(draftFromEvent(full), full)).toEqual({ ok: true, event: full })
  })

  it('trims text, turns blanks into "not set" and keeps fields the form does not show', () => {
    const result = eventFromDraft(
      { ...DRAFT, expected_attendance: ' 1200 ', short_title: ' ', venue: '' },
      { id: SHOW.id, created_by: 'Sample Person' },
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.event.expected_attendance).toBe(1200)
    expect(result.event.short_title).toBeUndefined()
    expect(result.event.venue).toBeUndefined()
    expect(result.event.created_by).toBe('Sample Person')
  })
})

describe('eventFromDraft errors', () => {
  it('asks for a title', () => {
    expect(errorsOf(eventFromDraft({ ...DRAFT, title: '  ' }, SHOW))).toEqual({ title: 'Required' })
  })

  it('puts an end before the start on the end date', () => {
    expect(errorsOf(eventFromDraft({ ...DRAFT, end_date: '2027-03-09' }, SHOW))).toEqual({
      end_date: 'end_date must be on or after start_date',
    })
  })

  it('asks for a source on a confirmed outside event, not on a private event', () => {
    expect(errorsOf(eventFromDraft({ ...DRAFT, source_url: '' }, SHOW))).toEqual({
      source_url: 'Confirmed concert events need a source_url',
    })
    expect(eventFromDraft({ ...DRAFT, source_url: '', category: 'private_event' }, SHOW).ok).toBe(true)
  })

  it('uses plain words for a bad number and a bad link', () => {
    expect(errorsOf(eventFromDraft({ ...DRAFT, expected_attendance: 'abc' }, SHOW))).toEqual({
      expected_attendance: 'Enter a whole number, 0 or more',
    })
    expect(errorsOf(eventFromDraft({ ...DRAFT, expected_attendance: '12.5' }, SHOW))).toEqual({
      expected_attendance: 'Enter a whole number, 0 or more',
    })
    expect(errorsOf(eventFromDraft({ ...DRAFT, source_url: 'nope' }, SHOW))).toEqual({
      source_url: 'Enter a full link that starts with https://',
    })
  })
})

describe('newEventDraft', () => {
  it('starts a future event as an HRC promo placeholder', () => {
    expect(newEventDraft('2027-03-10', 'future')).toEqual({
      ...DRAFT,
      title: '',
      start_date: '2027-03-10',
      end_date: '2027-03-10',
      category: 'hrc_promo',
      impact: 'medium',
      status: 'placeholder',
      source_url: '',
    })
  })

  it('starts an outside event as a TBC concert', () => {
    expect(newEventDraft('2027-03-10', 'event')).toMatchObject({ category: 'concert', status: 'tbc', impact: 'medium' })
  })
})

describe('setDraftStart', () => {
  it('moves the end date with the start', () => {
    expect(setDraftStart(DRAFT, '2027-03-15')).toMatchObject({ start_date: '2027-03-15', end_date: '2027-03-17' })
  })

  it('only sets the start while the date is not complete', () => {
    expect(setDraftStart(DRAFT, '')).toMatchObject({ start_date: '', end_date: '2027-03-12' })
  })
})
```

Check: `npm run check` → **223 tests** pass. Commit: `Phase 5: edit history, event edits and the event form`.

### 2. The drawer and the event form

**a. `src/theme/tokens.css`** (diff)
```diff
--- a/src/theme/tokens.css
+++ b/src/theme/tokens.css
@@ -22,6 +22,8 @@
   --color-training: #8fb3c9;
   --color-gap: #5a5a5a;
   --color-weekend: #1c1c1c;
+  /* Form errors (Phase 5) and training clashes (Phase 5T). 6.1:1 on panel, 6.5:1 under ink text. */
+  --color-alert: #ef6c4a;
 
   --font-sans: 'Inter Variable', ui-sans-serif, system-ui, sans-serif;
   --font-display: 'Oswald Variable', 'Arial Narrow', sans-serif;
```

**b. `src/test/setup.ts`** (diff). jsdom has no `showModal()`.
```diff
--- a/src/test/setup.ts
+++ b/src/test/setup.ts
@@ -1,2 +1,13 @@
 // Registers the jest-dom matchers (toBeInTheDocument, toHaveTextContent, ...) for every test file.
 import '@testing-library/jest-dom/vitest'
+
+// jsdom has <dialog> but not showModal() / close(). Setting `open` is enough for the tests.
+const dialogPrototype = HTMLDialogElement.prototype as Partial<HTMLDialogElement>
+if (!dialogPrototype.showModal) {
+  dialogPrototype.showModal = function showModal(this: HTMLDialogElement) {
+    this.open = true
+  }
+  dialogPrototype.close = function close(this: HTMLDialogElement) {
+    this.open = false
+  }
+}
```

**c. `src/components/formStyles.ts`** (full file)
```ts
/* Class lists shared by the drawers' form controls. Token colours only. */

export const INPUT =
  'w-full border border-line bg-ink px-2 py-1 text-sm text-bone scheme-dark aria-[invalid=true]:border-alert focus-visible:outline-2 focus-visible:outline-gold'

export const BUTTON =
  'border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold'

export const PRIMARY_BUTTON =
  'bg-gold px-3 py-1 font-display text-sm uppercase tracking-widest text-ink focus-visible:outline-2 focus-visible:outline-gold'

export const DANGER_BUTTON =
  'border border-alert px-3 py-1 text-sm text-alert hover:bg-alert hover:text-ink focus-visible:outline-2 focus-visible:outline-gold'
```

**d. `src/components/FormField.tsx`** (full file)
```tsx
import type { ReactNode } from 'react'

interface FormFieldProps {
  /** The control's id. The hint and error get `${id}-hint` and `${id}-error`. */
  id: string
  label: string
  hint?: string
  error?: string
  children: ReactNode
}

/** A label, one control, an optional hint and an optional error message. */
export function FormField({ id, label, hint, error, children }: FormFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs uppercase tracking-widest text-bone/70">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-bone/60">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs text-alert">
          {error}
        </p>
      )}
    </div>
  )
}
```

**e. `src/components/Drawer.tsx`** (full file)
```tsx
import { useEffect, useRef, useState, type ReactNode } from 'react'

interface DrawerProps {
  /** Visible heading; also the dialog's name. */
  heading: string
  onClose: () => void
  children: ReactNode
}

/**
 * A modal side panel on the native <dialog>: the rest of the page is inert while
 * it is open, Tab stays inside, Esc closes it. Mount it to open it, unmount it to
 * close it. Focus goes to the first field, and back to what opened it afterwards.
 */
export function Drawer({ heading, onClose, children }: DrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  // What had focus before the drawer opened. Read once, on the first render.
  const [opener] = useState(() => document.activeElement)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    dialog?.querySelector<HTMLElement>('input, select, textarea')?.focus()
    return () => {
      // The dialog has left the page by now; give focus back to what opened it.
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [opener])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="drawer-heading"
      onCancel={(event) => {
        // Esc: let React close it, so there is one way out.
        event.preventDefault()
        onClose()
      }}
      className="my-0 mr-0 ml-auto h-dvh max-h-none w-full max-w-md overflow-y-auto border-l border-line bg-panel p-4 text-bone backdrop:bg-ink/70"
    >
      <h2 id="drawer-heading" className="mb-4 font-display text-xl uppercase tracking-widest text-gold">
        {heading}
      </h2>
      {children}
    </dialog>
  )
}
```

**f. `src/components/EventDrawer.tsx`** (full file)
```tsx
import { useState, type FormEvent } from 'react'
import { YEAR_END, YEAR_START } from '../domain/calendar'
import {
  eventFromDraft,
  setDraftStart,
  type DraftErrors,
  type DraftField,
  type EventDraft,
} from '../domain/eventForm'
import { CATEGORY_LABEL, IMPACT_LABEL, STATUS_LABEL } from '../domain/labels'
import { EVENT_CATEGORIES, EVENT_STATUSES, IMPACTS, SHORT_TITLE_MAX } from '../domain/schemas'
import type { CalendarEvent } from '../domain/types'
import { Drawer } from './Drawer'
import { FormField } from './FormField'
import { BUTTON, DANGER_BUTTON, INPUT, PRIMARY_BUTTON } from './formStyles'

/** Field labels, also used in the error summary. */
const LABELS: Record<DraftField, string> = {
  title: 'Title',
  short_title: 'Short title',
  start_date: 'Start date',
  end_date: 'End date',
  category: 'Category',
  venue: 'Venue',
  impact: 'Impact',
  status: 'Status',
  expected_attendance: 'Expected attendance',
  source_url: 'Source URL',
  notes: 'Notes',
}

interface EventDrawerProps {
  heading: string
  initial: EventDraft
  /** The id and, for an existing event, its fields the form doesn't show. */
  base: { id: string } & Partial<CalendarEvent>
  onSave: (event: CalendarEvent) => void
  /** Only for an existing event. */
  onDelete?: () => void
  onClose: () => void
}

/** Add or edit one event. Save validates with EventSchema; errors show next to their fields. */
export function EventDrawer({ heading, initial, base, onSave, onDelete, onClose }: EventDrawerProps) {
  const [draft, setDraft] = useState(initial)
  const [errors, setErrors] = useState<DraftErrors>({})

  const set = <K extends DraftField>(field: K, value: EventDraft[K]) =>
    setDraft((current) => ({ ...current, [field]: value }))

  /** id, aria-invalid and aria-describedby for one control. */
  const control = (field: DraftField, hint = false) => {
    const id = `event-${field}`
    const described = [hint ? `${id}-hint` : '', errors[field] ? `${id}-error` : ''].filter(Boolean).join(' ')
    return { id, 'aria-invalid': errors[field] ? true : undefined, 'aria-describedby': described || undefined }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const result = eventFromDraft(draft, base)
    if (result.ok) onSave(result.event)
    else setErrors(result.errors)
  }

  const errorFields = Object.keys(errors) as DraftField[]

  return (
    <Drawer heading={heading} onClose={onClose}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        {errorFields.length > 0 && (
          <p role="alert" className="border border-alert p-2 text-sm text-alert">
            {`Check ${errorFields.map((field) => LABELS[field]).join(', ')}.`}
          </p>
        )}
        <FormField id="event-title" label={LABELS.title} error={errors.title}>
          <input {...control('title')} value={draft.title} onChange={(e) => set('title', e.target.value)} className={INPUT} />
        </FormField>
        <FormField
          id="event-short_title"
          label={LABELS.short_title}
          hint={`Shown on short poster bars. Up to ${SHORT_TITLE_MAX} characters.`}
          error={errors.short_title}
        >
          <input
            {...control('short_title', true)}
            maxLength={SHORT_TITLE_MAX}
            value={draft.short_title}
            onChange={(e) => set('short_title', e.target.value)}
            className={INPUT}
          />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField id="event-start_date" label={LABELS.start_date} error={errors.start_date}>
            <input
              {...control('start_date')}
              type="date"
              min={YEAR_START}
              max={YEAR_END}
              value={draft.start_date}
              onChange={(e) => setDraft((current) => setDraftStart(current, e.target.value))}
              className={INPUT}
            />
          </FormField>
          <FormField id="event-end_date" label={LABELS.end_date} error={errors.end_date}>
            <input
              {...control('end_date')}
              type="date"
              min={YEAR_START}
              max={YEAR_END}
              value={draft.end_date}
              onChange={(e) => set('end_date', e.target.value)}
              className={INPUT}
            />
          </FormField>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <FormField id="event-category" label={LABELS.category} error={errors.category}>
            <select
              {...control('category')}
              value={draft.category}
              onChange={(e) => set('category', e.target.value as EventDraft['category'])}
              className={INPUT}
            >
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_LABEL[category]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="event-impact" label={LABELS.impact} error={errors.impact}>
            <select
              {...control('impact')}
              value={draft.impact}
              onChange={(e) => set('impact', e.target.value as EventDraft['impact'])}
              className={INPUT}
            >
              {IMPACTS.map((impact) => (
                <option key={impact} value={impact}>
                  {IMPACT_LABEL[impact]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="event-status" label={LABELS.status} error={errors.status}>
            <select
              {...control('status')}
              value={draft.status}
              onChange={(e) => set('status', e.target.value as EventDraft['status'])}
              className={INPUT}
            >
              {EVENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABEL[status]}
                </option>
              ))}
            </select>
          </FormField>
        </div>
        <FormField id="event-venue" label={LABELS.venue} error={errors.venue}>
          <input {...control('venue')} value={draft.venue} onChange={(e) => set('venue', e.target.value)} className={INPUT} />
        </FormField>
        <FormField id="event-expected_attendance" label={LABELS.expected_attendance} error={errors.expected_attendance}>
          <input
            {...control('expected_attendance')}
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={draft.expected_attendance}
            onChange={(e) => set('expected_attendance', e.target.value)}
            className={INPUT}
          />
        </FormField>
        <FormField
          id="event-source_url"
          label={LABELS.source_url}
          hint="Needed when the status is Confirmed, except for HRC promo and Private event."
          error={errors.source_url}
        >
          <input
            {...control('source_url', true)}
            type="url"
            value={draft.source_url}
            onChange={(e) => set('source_url', e.target.value)}
            className={INPUT}
          />
        </FormField>
        <FormField id="event-notes" label={LABELS.notes} error={errors.notes}>
          <textarea
            {...control('notes')}
            rows={3}
            value={draft.notes}
            onChange={(e) => set('notes', e.target.value)}
            className={INPUT}
          />
        </FormField>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="submit" className={PRIMARY_BUTTON}>
            Save
          </button>
          <button type="button" onClick={onClose} className={BUTTON}>
            Cancel
          </button>
          {onDelete && (
            <button type="button" onClick={onDelete} className={`ml-auto ${DANGER_BUTTON}`}>
              Delete
            </button>
          )}
        </div>
      </form>
    </Drawer>
  )
}
```

**g. `src/components/EventDrawer.test.tsx`** (full file)
```tsx
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { draftFromEvent, newEventDraft } from '../domain/eventForm'
import type { CalendarEvent } from '../domain/types'
import { EventDrawer } from './EventDrawer'

const SHOW: CalendarEvent = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  title: 'Sample: Show',
  start_date: '2027-03-10',
  end_date: '2027-03-12',
  category: 'concert',
  impact: 'medium',
  status: 'tbc',
}

function renderDrawer(overrides: Partial<Parameters<typeof EventDrawer>[0]> = {}) {
  const props = {
    heading: 'Edit event',
    initial: draftFromEvent(SHOW),
    base: SHOW,
    onSave: vi.fn(),
    onDelete: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  }
  render(<EventDrawer {...props} />)
  return props
}

describe('EventDrawer', () => {
  it('opens as a dialog named by its heading, with the title field focused', () => {
    renderDrawer()
    expect(screen.getByRole('dialog', { name: 'Edit event' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveFocus()
  })

  it('saves the changed event', () => {
    const props = renderDrawer()
    fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), { target: { value: 'Sample: Gig' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(props.onSave).toHaveBeenCalledWith({ ...SHOW, title: 'Sample: Gig' })
  })

  it('keeps the length when the start date changes', () => {
    renderDrawer()
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2027-03-20' } })
    expect(screen.getByLabelText('End date')).toHaveValue('2027-03-22')
  })

  it('shows the errors and does not save an invalid form', () => {
    const props = renderDrawer({ initial: newEventDraft('2027-03-10', 'future'), base: { id: SHOW.id } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(props.onSave).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Check Title.')
    const title = screen.getByRole('textbox', { name: 'Title' })
    expect(title).toHaveAttribute('aria-invalid', 'true')
    expect(title).toHaveAccessibleDescription('Required')
  })

  it('closes with Cancel and with Esc', () => {
    const props = renderDrawer()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(props.onClose).toHaveBeenCalledTimes(1)
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(props.onClose).toHaveBeenCalledTimes(2)
  })

  it('offers Delete only for an existing event', () => {
    const props = renderDrawer()
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(props.onDelete).toHaveBeenCalledTimes(1)
  })

  it('has no Delete button for a new event', () => {
    renderDrawer({ heading: 'New event', onDelete: undefined })
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
  })
})
```

Check: `npm run check` → **230 tests**. Commit: `Phase 5: edit drawer`.

### 3. Drag-and-drop building blocks

**a. Install exactly this version** (the only new dependency):
```bash
npm install @dnd-kit/core@6.3.1
```
`package.json` gains `"@dnd-kit/core": "^6.3.1"`, and `package-lock.json` changes with it. Commit both.

**b. `src/components/dragDrop.ts`** (full file)
```ts
import type { Announcements } from '@dnd-kit/core'

/*
 * Shared drag-and-drop types and helpers. Every draggable puts a DragData in
 * useDraggable's `data`; every drop target puts a DropData in useDroppable's `data`.
 */

/** What is being dragged. `fromIso` is the day the chip stands for (Month and Week views); poster bars leave it out. */
export type DragData = { kind: 'event'; eventId: string; fromIso?: string } | { kind: 'future' }

/** A day you can drop on. */
export interface DropData {
  iso: string
}

/** Drop target id of a day. Only one view is on screen, so it is unique. */
export function dayDropId(iso: string): string {
  return `day:${iso}`
}

/** The pointer position of a mouse or touch event. */
export function pointOf(event: Event | null): { x: number; y: number } | undefined {
  if (event === null) return undefined
  if ('touches' in event) {
    const touch = (event as TouchEvent).touches[0] ?? (event as TouchEvent).changedTouches[0]
    return touch ? { x: touch.clientX, y: touch.clientY } : undefined
  }
  if ('clientX' in event) {
    const mouse = event as MouseEvent
    return { x: mouse.clientX, y: mouse.clientY }
  }
  return undefined
}

/**
 * The date under a point: the `data-day` of the first element there that has one
 * (poster day cells, Month view cells, Week view columns). On the poster the bar
 * sits on top of the day cell, and elementsFromPoint returns both.
 */
export function dayAtPoint(point: { x: number; y: number }): string | undefined {
  for (const element of document.elementsFromPoint(point.x, point.y)) {
    if (element instanceof HTMLElement && element.dataset.day) return element.dataset.day
  }
  return undefined
}

/** dnd-kit's own announcements read out internal ids; the edit bar's status line says what happened instead. */
export const SILENT_ANNOUNCEMENTS: Announcements = {
  onDragStart: () => undefined,
  onDragOver: () => undefined,
  onDragEnd: () => undefined,
  onDragCancel: () => undefined,
}
```

**c. `src/components/shortcuts.ts`** (full file)
```ts
/* Undo and redo keys. Pure, so they can be tested without a browser. */

export interface KeyPress {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  altKey: boolean
}

/**
 * Ctrl or Cmd + Z undoes; Ctrl or Cmd + Shift + Z, or Ctrl + Y, redoes. Inside a
 * text field the browser's own undo wins, so nothing is returned there.
 */
export function historyShortcut(press: KeyPress, inTextField: boolean): 'undo' | 'redo' | undefined {
  if (inTextField || press.altKey || !(press.ctrlKey || press.metaKey)) return undefined
  const key = press.key.toLowerCase()
  if (key === 'z') return press.shiftKey ? 'redo' : 'undo'
  if (key === 'y' && !press.shiftKey) return 'redo'
  return undefined
}

/** True for inputs, text areas, selects and editable content. */
export function isTextField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}
```

**d. `src/components/shortcuts.test.ts`** (full file)
```ts
import { describe, expect, it } from 'vitest'
import { historyShortcut, isTextField, type KeyPress } from './shortcuts'

function press(key: string, modifiers: Partial<KeyPress> = {}): KeyPress {
  return { key, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...modifiers }
}

describe('historyShortcut', () => {
  it('undoes with Ctrl+Z or Cmd+Z', () => {
    expect(historyShortcut(press('z', { ctrlKey: true }), false)).toBe('undo')
    expect(historyShortcut(press('z', { metaKey: true }), false)).toBe('undo')
  })

  it('redoes with Ctrl+Shift+Z, Cmd+Shift+Z or Ctrl+Y', () => {
    expect(historyShortcut(press('Z', { ctrlKey: true, shiftKey: true }), false)).toBe('redo')
    expect(historyShortcut(press('Z', { metaKey: true, shiftKey: true }), false)).toBe('redo')
    expect(historyShortcut(press('y', { ctrlKey: true }), false)).toBe('redo')
  })

  it('ignores plain keys, Alt combinations and text fields', () => {
    expect(historyShortcut(press('z'), false)).toBeUndefined()
    expect(historyShortcut(press('z', { ctrlKey: true, altKey: true }), false)).toBeUndefined()
    expect(historyShortcut(press('z', { ctrlKey: true }), true)).toBeUndefined()
  })
})

describe('isTextField', () => {
  it('knows inputs, text areas and selects', () => {
    expect(isTextField(document.createElement('input'))).toBe(true)
    expect(isTextField(document.createElement('textarea'))).toBe(true)
    expect(isTextField(document.createElement('select'))).toBe(true)
    expect(isTextField(document.createElement('button'))).toBe(false)
    expect(isTextField(null)).toBe(false)
  })
})
```

**e. `src/components/CalendarDnd.tsx`** (full file)
```tsx
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { useRef, useState, type ReactNode } from 'react'
import { eventLabel } from '../domain/poster'
import type { CalendarEvent } from '../domain/types'
import { SILENT_ANNOUNCEMENTS, dayAtPoint, pointOf, type DragData, type DropData } from './dragDrop'
import { IMPACT_FILL } from './poster/impactStyles'

interface CalendarDndProps {
  /** Live events, to find the dragged one. */
  events: CalendarEvent[]
  /** `fromIso` is the day the user grabbed (undefined if unknown); `toIso` the day it was dropped on. */
  onMoveEvent: (event: CalendarEvent, fromIso: string | undefined, toIso: string) => void
  /** The "Future event" chip was dropped on a day. */
  onDropFuture: (iso: string) => void
  children: ReactNode
}

/**
 * Drag and drop for every view. Mouse drags start after 6 px, so a click still
 * opens the drawer; touch drags start after a 250 ms press, so a swipe still
 * scrolls. There is no keyboard drag: keyboard users change dates in the drawer.
 */
export function CalendarDnd({ events, onMoveEvent, onDropFuture, children }: CalendarDndProps) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
  )
  const [active, setActive] = useState<DragData | null>(null)
  // The day under the pointer when the drag started (poster bars span several days).
  const grabbedIso = useRef<string | undefined>(undefined)

  const handleDragStart = ({ active: item, activatorEvent }: DragStartEvent) => {
    setActive((item.data.current as DragData | undefined) ?? null)
    const point = pointOf(activatorEvent)
    grabbedIso.current = point ? dayAtPoint(point) : undefined
  }

  const handleDragEnd = ({ active: item, over }: DragEndEvent) => {
    setActive(null)
    const data = item.data.current as DragData | undefined
    const drop = over?.data.current as DropData | undefined
    if (!data || !drop) return
    if (data.kind === 'future') {
      onDropFuture(drop.iso)
      return
    }
    const event = events.find((candidate) => candidate.id === data.eventId)
    if (event) onMoveEvent(event, data.fromIso ?? grabbedIso.current, drop.iso)
  }

  const dragged = active?.kind === 'event' ? events.find((event) => event.id === active.eventId) : undefined

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      accessibility={{ announcements: SILENT_ANNOUNCEMENTS }}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActive(null)}
    >
      {children}
      <DragOverlay dropAnimation={null}>
        {dragged && (
          <div className={`w-max max-w-64 truncate rounded-sm px-1 text-xs ${IMPACT_FILL[dragged.impact]}`}>
            {eventLabel(dragged)}
          </div>
        )}
        {active?.kind === 'future' && (
          <div className="w-max rounded-sm border border-dotted border-gold bg-ink px-1 text-xs italic text-gold-soft">
            Future event
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
```

**f. `src/components/EditBar.tsx`** (full file)
```tsx
import { useDraggable } from '@dnd-kit/core'
import type { DragData } from './dragDrop'
import { BUTTON } from './formStyles'

interface EditBarProps {
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  /** Opens a blank form for an outside event. */
  onAddEvent: () => void
  /** Opens a blank placeholder form (a click on the Future event chip). */
  onAddFuture: () => void
  /** The last thing that happened, read out politely. */
  notice: string
}

/** Add, the Future event chip, Undo and Redo, and the status line. */
export function EditBar({ canUndo, canRedo, onUndo, onRedo, onAddEvent, onAddFuture, notice }: EditBarProps) {
  return (
    <div className="mb-4 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onAddEvent} className={BUTTON}>
          Add event
        </button>
        <FutureChip onAdd={onAddFuture} />
        <button type="button" aria-keyshortcuts="Control+Z" disabled={!canUndo} onClick={onUndo} className={BUTTON}>
          Undo
        </button>
        <button
          type="button"
          aria-keyshortcuts="Control+Shift+Z"
          disabled={!canRedo}
          onClick={onRedo}
          className={BUTTON}
        >
          Redo
        </button>
        <p aria-live="polite" className="text-sm text-gold">
          {notice}
        </p>
      </div>
      <p className="text-xs text-bone/60">
        Drag events to move them. Edits stay in this browser tab until the shared database arrives; reloading the
        page discards them.
      </p>
    </div>
  )
}

/** Drag it onto a day to plan a placeholder there, or click it to plan one from a form. */
function FutureChip({ onAdd }: { onAdd: () => void }) {
  const data: DragData = { kind: 'future' }
  const { setNodeRef, listeners } = useDraggable({ id: 'future', data })
  return (
    <button
      ref={setNodeRef}
      {...listeners}
      type="button"
      aria-label="Add future event"
      title="Drag onto a day, or click"
      onClick={onAdd}
      className="cursor-grab border border-dotted border-gold px-3 py-1 text-sm italic text-gold-soft focus-visible:outline-2 focus-visible:outline-gold"
    >
      Future event
    </button>
  )
}
```

Check: `npm run check` → **234 tests**. Commit: `Phase 5: drag-and-drop building blocks`.

### 4. Drag, edit and add in every view

The views gain an `onOpenEvent` prop, so they and `App.tsx` change together in this step.

**a. `src/components/EventChip.tsx`** (full file)
```tsx
import { useDraggable } from '@dnd-kit/core'
import { eventDescription } from '../domain/poster'
import type { CalendarEvent } from '../domain/types'
import type { DragData } from './dragDrop'
import { IMPACT_FILL } from './poster/impactStyles'

interface EventChipProps {
  event: CalendarEvent
  label: string
  /** The day cell the chip sits in: the grabbed day when it is dragged. */
  dayIso: string
  onOpen: (id: string) => void
}

/**
 * One event in a month cell: a button that opens the drawer and can be dragged to
 * another day. The visible label is hidden from screen readers; the full
 * description is the button's name.
 */
export function EventChip({ event, label, dayIso, onOpen }: EventChipProps) {
  const description = eventDescription(event)
  const data: DragData = { kind: 'event', eventId: event.id, fromIso: dayIso }
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: `chip:${event.id}:${dayIso}`, data })
  const look =
    event.status === 'placeholder'
      ? 'border border-dotted border-gold italic text-gold-soft'
      : `${IMPACT_FILL[event.impact]} ${event.status === 'tbc' ? 'border border-dashed border-current' : ''}`

  return (
    <li className="min-w-0">
      <button
        ref={setNodeRef}
        {...listeners}
        type="button"
        title={description}
        onClick={() => onOpen(event.id)}
        className={`block w-full cursor-grab truncate rounded-sm px-1 text-left text-xs focus-visible:outline-2 focus-visible:outline-gold ${look} ${isDragging ? 'opacity-50' : ''}`}
      >
        <span aria-hidden="true">{label}</span>
        <span className="sr-only">{description}</span>
      </button>
    </li>
  )
}
```

**b. `src/components/poster/EventBar.tsx`** (full file). The bar's look is unchanged. A transparent button on top opens the drawer and starts a drag; it now carries the tooltip and the screen-reader text.
```tsx
import { useDraggable } from '@dnd-kit/core'
import { eventDescription, eventLabel, laneRow, type Bar } from '../../domain/poster'
import type { DragData } from '../dragDrop'
import { IMPACT_FILL } from './impactStyles'

interface EventBarProps {
  bar: Bar
  /** 0-based month of the row, to keep the drag id unique. */
  month: number
  onOpenEvent: (id: string) => void
}

/**
 * One event bar as a list item, placed on the month grid. An event split into
 * several bars is described to screen readers once, on its first bar; the
 * other bars are hidden from them.
 *
 * The label may run on past the event's own days (labelEndColumn). The gold fill
 * still covers only those days; the label copy under it runs on into free cells.
 */
export function EventBar({ bar, month, onOpenEvent }: EventBarProps) {
  const { event, startColumn, endColumn, labelEndColumn, lane, continuesBefore, continuesAfter, isFirstSegment } = bar
  // No fromIso: the grabbed day comes from the pointer (CalendarDnd), since a bar spans several days.
  const data: DragData = { kind: 'event', eventId: event.id }
  const { setNodeRef, listeners } = useDraggable({ id: `bar:${event.id}:${month}:${startColumn}`, data })
  const description = eventDescription(event)
  const label = eventLabel(event)
  const isPlaceholder = event.status === 'placeholder'
  const runsOn = labelEndColumn > endColumn
  const fillWidth = ((endColumn - startColumn + 1) / (labelEndColumn - startColumn + 1)) * 100

  // A bar that continues into another month or another piece has a square edge on that side.
  const edges = `${continuesBefore ? '' : 'rounded-l-sm'} ${continuesAfter ? '' : 'rounded-r-sm'}`
  const look = isPlaceholder
    ? 'border border-dotted border-gold'
    : `${IMPACT_FILL[event.impact]} border ${event.status === 'tbc' ? 'border-dashed border-current' : 'border-transparent'}`
  const text = 'font-display text-poster-chip leading-none whitespace-nowrap'

  return (
    <li
      aria-hidden={isFirstSegment ? undefined : true}
      className="pointer-events-auto relative min-w-0"
      style={{ gridColumn: `${startColumn + 1} / ${labelEndColumn + 2}`, gridRow: laneRow(lane) }}
    >
      {/* 1. Run-on copy, under the fill (real events only). Bone text reads on the dark cells. */}
      {runsOn && !isPlaceholder && (
        <span
          aria-hidden="true"
          data-label={label}
          className={`poster-runon absolute inset-0 flex items-center border border-transparent px-poster-gap text-bone ${text}`}
        />
      )}
      {/* 2. The fill: own days only. Its label is clipped at the fill edge when it runs on, truncated otherwise. */}
      <div
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 flex items-center overflow-hidden px-poster-gap ${edges} ${look}`}
        style={{ width: `${fillWidth}%` }}
      >
        {!isPlaceholder && <span className={`${text} ${runsOn ? '' : 'min-w-0 flex-1 truncate'}`}>{label}</span>}
      </div>
      {/* 3. Placeholder label: one copy over the whole range, on top of the dotted box. */}
      {isPlaceholder && (
        <span
          aria-hidden="true"
          className={`absolute inset-0 flex items-center px-poster-gap italic text-gold-soft ${text}`}
        >
          {/* text-overflow needs a block box, so the ellipsis sits on an inner span. */}
          <span className="min-w-0 flex-1 truncate">{label}</span>
        </span>
      )}
      {/* 4. On top: the button that opens the drawer and starts a drag. It carries the tooltip and the screen-reader text. */}
      <button
        ref={setNodeRef}
        {...listeners}
        type="button"
        tabIndex={isFirstSegment ? undefined : -1}
        title={description}
        onClick={() => onOpenEvent(event.id)}
        className="absolute inset-0 cursor-grab rounded-sm focus-visible:outline-2 focus-visible:outline-gold"
      >
        {isFirstSegment && <span className="sr-only">{description}</span>}
      </button>
    </li>
  )
}
```

**c. `src/components/poster/MonthRow.tsx`** (full file). The day cells become drop targets with identical markup.
```tsx
import { useDroppable } from '@dnd-kit/core'
import { format } from 'date-fns'
import {
  POSTER_YEAR,
  daysInMonth,
  dayImpact,
  eventDescription,
  isWeekendColumn,
  isoDateOf,
  layoutMonth,
  monthOffset,
} from '../../domain/poster'
import type { CalendarEvent, Impact, Training } from '../../domain/types'
import { dayDropId, type DropData } from '../dragDrop'
import { EventBar } from './EventBar'
import { TrainingBand } from './TrainingBand'
import { IMPACT_HEAT } from './impactStyles'

interface MonthRowProps {
  month: number
  events: CalendarEvent[]
  trainings: Training[]
  onOpenEvent: (id: string) => void
}

/**
 * One month as a grid: day cells underneath, event bars and the training band on top.
 * Rows: day numbers, three event lanes, training band.
 */
export function MonthRow({ month, events, trainings, onOpenEvent }: MonthRowProps) {
  const monthStart = new Date(POSTER_YEAR, month, 1)
  const monthName = format(monthStart, 'MMMM')
  const shortName = format(monthStart, 'MMM').toUpperCase()
  const headingId = `month-${month}`
  const offset = monthOffset(month)
  const layout = layoutMonth(events, month)

  const dayCells = Array.from({ length: daysInMonth(month) }, (_, index) => {
    const day = index + 1
    return (
      <PosterDayCell
        key={day}
        iso={isoDateOf(month, day)}
        day={day}
        column={offset + day}
        impact={dayImpact(events, isoDateOf(month, day))}
        hidden={layout.hiddenByDay.get(day) ?? 0}
      />
    )
  })

  return (
    <section
      aria-labelledby={headingId}
      className="poster-columns poster-month-rows relative grid min-h-0"
    >
      <h2 id={headingId} className="col-start-1 row-span-full flex items-center pl-poster-gap font-display text-poster-month text-gold">
        <span aria-hidden="true">{shortName}</span>
        <span className="sr-only">{`${monthName} ${POSTER_YEAR}`}</span>
      </h2>
      {dayCells}
      <ul
        aria-label={`Events, ${monthName} ${POSTER_YEAR}`}
        className="poster-columns poster-month-rows pointer-events-none absolute inset-0 grid"
      >
        {layout.bars.map((bar) => (
          <EventBar key={`${bar.event.id}-${bar.startColumn}`} bar={bar} month={month} onOpenEvent={onOpenEvent} />
        ))}
        {/* Events with no room on the poster: shown as +N, and still listed for screen readers. */}
        {layout.hiddenEvents.map((event) => (
          <li key={event.id} className="sr-only">
            {`${eventDescription(event)}, not shown: day full`}
          </li>
        ))}
      </ul>
      <TrainingBand month={month} trainings={trainings} />
    </section>
  )
}

interface PosterDayCellProps {
  iso: string
  day: number
  column: number
  impact: Impact | undefined
  /** Events hidden on this day (the +N mark). */
  hidden: number
}

/** One day under the bars: a drop target. It looks exactly as before Phase 5 until something is dragged over it. */
function PosterDayCell({ iso, day, column, impact, hidden }: PosterDayCellProps) {
  const data: DropData = { iso }
  const { setNodeRef, isOver } = useDroppable({ id: dayDropId(iso), data })
  return (
    <div
      ref={setNodeRef}
      data-day={iso}
      aria-hidden="true"
      style={{ gridColumn: column + 1, gridRow: '1 / -1' }}
      className={`relative border border-line ${isWeekendColumn(column) ? 'bg-weekend' : 'bg-panel'} ${isOver ? 'outline-2 -outline-offset-2 outline-gold' : ''}`}
    >
      {impact && <div className={`absolute inset-x-0 top-0 h-poster-heat ${IMPACT_HEAT[impact]}`} />}
      <span className="absolute top-0 left-0 flex h-poster-daynum items-center px-poster-gap text-poster-small text-bone/70 tabular-nums">
        {day}
      </span>
      {hidden > 0 && (
        <span className="absolute top-0 right-0 flex h-poster-daynum items-center px-poster-gap text-poster-small text-gold tabular-nums">
          {`+${hidden}`}
        </span>
      )}
    </div>
  )
}
```

**d. `src/views/YearPoster.tsx`** (diff)
```diff
--- a/src/views/YearPoster.tsx
+++ b/src/views/YearPoster.tsx
@@ -31,10 +31,11 @@ interface YearPosterProps {
   events: CalendarEvent[]
   trainings: Training[]
   isSample: boolean
+  onOpenEvent: (id: string) => void
 }
 
 /** The static 2027 year poster: 12 month rows aligned by weekday. */
-export function YearPoster({ events, trainings, isSample }: YearPosterProps) {
+export function YearPoster({ events, trainings, isSample, onOpenEvent }: YearPosterProps) {
   return (
     <div className="poster-frame">
       <div data-testid="year-poster" className="poster flex flex-col bg-ink p-poster-pad">
@@ -42,7 +43,7 @@ export function YearPoster({ events, trainings, isSample }: YearPosterProps) {
         <WeekdayRow />
         <div className="grid min-h-0 flex-1 grid-rows-[repeat(12,minmax(0,1fr))] gap-poster-gap">
           {MONTHS.map((month) => (
-            <MonthRow key={month} month={month} events={events} trainings={trainings} />
+            <MonthRow key={month} month={month} events={events} trainings={trainings} onOpenEvent={onOpenEvent} />
           ))}
         </div>
         <Legend isSample={isSample} />
```

**e. `src/views/YearPoster.test.tsx`** (diff)
```diff
--- a/src/views/YearPoster.test.tsx
+++ b/src/views/YearPoster.test.tsx
@@ -1,5 +1,5 @@
-import { render, screen } from '@testing-library/react'
-import { describe, expect, it } from 'vitest'
+import { fireEvent, render, screen } from '@testing-library/react'
+import { describe, expect, it, vi } from 'vitest'
 import { loadData } from '../data/loadData'
 import { YearPoster } from './YearPoster'
 
@@ -22,26 +22,33 @@ const data = loadData('sample')
 
 describe('YearPoster', () => {
   it('renders 12 month regions named "January 2027" to "December 2027"', () => {
-    render(<YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} />)
+    render(<YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} onOpenEvent={vi.fn()} />)
     for (const name of MONTH_NAMES) {
       expect(screen.getByRole('region', { name: `${name} 2027` })).toBeInTheDocument()
     }
   })
 
   it('shows a known sample bar by its description', () => {
-    render(<YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} />)
+    render(<YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} onOpenEvent={vi.fn()} />)
     expect(
       screen.getByText('Sample: Arena concert, 12 to 14 June, peak impact, TBC'),
     ).toBeInTheDocument()
   })
 
+  it('opens an event when its bar is clicked', () => {
+    const onOpenEvent = vi.fn()
+    render(<YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} onOpenEvent={onOpenEvent} />)
+    fireEvent.click(screen.getByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' }))
+    expect(onOpenEvent).toHaveBeenCalledWith('1902b5b9-c4f4-4b21-b75f-4fe74299bbd1')
+  })
+
   it('shows the +2 overflow count on the crowded day', () => {
-    render(<YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} />)
+    render(<YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} onOpenEvent={vi.fn()} />)
     expect(screen.getByText('+2')).toBeInTheDocument()
   })
 
   it('still lists events hidden by overflow for screen readers', () => {
-    render(<YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} />)
+    render(<YearPoster events={data.events} trainings={data.trainings} isSample={data.isSample} onOpenEvent={vi.fn()} />)
     const september = screen.getByRole('list', { name: 'Events, September 2027' })
     expect(september).toHaveTextContent(
       'Sample: Trade show, 25 September, medium impact, TBC, not shown: day full',
@@ -49,18 +56,18 @@ describe('YearPoster', () => {
   })
 
   it('renders all 12 months with no events and no trainings', () => {
-    render(<YearPoster events={[]} trainings={[]} isSample={false} />)
+    render(<YearPoster events={[]} trainings={[]} isSample={false} onOpenEvent={vi.fn()} />)
     expect(screen.getAllByRole('region')).toHaveLength(12)
     expect(screen.queryAllByRole('listitem')).toHaveLength(0)
   })
 
   it('shows the sample badge when the data is sample data', () => {
-    render(<YearPoster events={data.events} trainings={data.trainings} isSample />)
+    render(<YearPoster events={data.events} trainings={data.trainings} isSample onOpenEvent={vi.fn()} />)
     expect(screen.getByText('SAMPLE DATA · not real events')).toBeInTheDocument()
   })
 
   it('hides the sample badge when the data is not sample data', () => {
-    render(<YearPoster events={data.events} trainings={data.trainings} isSample={false} />)
+    render(<YearPoster events={data.events} trainings={data.trainings} isSample={false} onOpenEvent={vi.fn()} />)
     expect(screen.queryByText('SAMPLE DATA · not real events')).not.toBeInTheDocument()
   })
 })
```

**f. `src/views/MonthView.tsx`** (full file)
```tsx
import { useDroppable } from '@dnd-kit/core'
import { parseISO } from 'date-fns'
import { EventChip } from '../components/EventChip'
import { dayDropId, type DropData } from '../components/dragDrop'
import { IMPACT_HEAT } from '../components/poster/impactStyles'
import { eventsOnDay, formatDayLong, isInYear, monthWeeks, trainingsOnDay, weekDays } from '../domain/calendar'
import { gapOn, type Gap } from '../domain/gaps'
import { MONTH_NAMES, WEEKDAY_SHORT } from '../domain/labels'
import { dayImpact } from '../domain/poster'
import type { CalendarEvent, Training } from '../domain/types'

/** Events shown in a day cell before the "+n more" line. */
const MONTH_CELL_MAX_EVENTS = 4

interface MonthViewProps {
  /** 0-based month of 2027. */
  month: number
  events: CalendarEvent[]
  trainings: Training[]
  gaps: Gap[]
  gapMinDays: number
  onMonthChange: (month: number) => void
  onOpenWeek: (iso: string) => void
  onOpenEvent: (id: string) => void
}

/** A month as a grid of weeks, with event chips, trainings and opportunity tags. */
export function MonthView({
  month,
  events,
  trainings,
  gaps,
  gapMinDays,
  onMonthChange,
  onOpenWeek,
  onOpenEvent,
}: MonthViewProps) {
  const title = `${MONTH_NAMES[month]} 2027`
  const cells = monthWeeks(month).flatMap((monday) => weekDays(monday))

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto font-display text-3xl uppercase tracking-widest text-gold">{title}</h1>
        <button
          type="button"
          aria-label="Previous month"
          disabled={month === 0}
          onClick={() => onMonthChange(month - 1)}
          className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold"
        >
          Previous
        </button>
        <button
          type="button"
          aria-label="Next month"
          disabled={month === 11}
          onClick={() => onMonthChange(month + 1)}
          className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold"
        >
          Next
        </button>
        <select
          aria-label="Month"
          value={month}
          onChange={(event) => onMonthChange(Number(event.target.value))}
          className="border border-line bg-panel px-2 py-1 text-sm text-bone focus-visible:outline-2 focus-visible:outline-gold"
        >
          {MONTH_NAMES.map((name, index) => (
            <option key={name} value={index}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <ul className="grid grid-cols-7 gap-1 text-xs uppercase tracking-widest text-bone/60">
        {WEEKDAY_SHORT.map((name) => (
          <li key={name} className="px-1">
            {name}
          </li>
        ))}
      </ul>

      <ol aria-label={`Days, ${title}`} className="grid grid-cols-7 gap-1">
        {cells.map((iso) => {
          const inMonth = isInYear(iso) && parseISO(iso).getMonth() === month
          if (!inMonth) return <li key={iso} aria-hidden="true" />

          return (
            <MonthDayCell
              key={iso}
              iso={iso}
              events={events}
              trainings={trainings}
              gap={gapOn(gaps, iso)}
              onOpenWeek={onOpenWeek}
              onOpenEvent={onOpenEvent}
            />
          )
        })}
      </ol>

      <p className="text-sm text-bone/70">
        {`Opportunity: part of a run of ${gapMinDays} or more days with no High or Peak event. Room for our own events.`}
      </p>
    </section>
  )
}

interface MonthDayCellProps {
  iso: string
  events: CalendarEvent[]
  trainings: Training[]
  gap: Gap | undefined
  onOpenWeek: (iso: string) => void
  onOpenEvent: (id: string) => void
}

/** One day of the month: a drop target holding the heat strip, the day button, chips and trainings. */
function MonthDayCell({ iso, events, trainings, gap, onOpenWeek, onOpenEvent }: MonthDayCellProps) {
  const data: DropData = { iso }
  const { setNodeRef, isOver } = useDroppable({ id: dayDropId(iso), data })
  const impact = dayImpact(events, iso)
  const dayEvents = eventsOnDay(events, iso)
  const dayTrainings = trainingsOnDay(trainings, iso)
  const date = parseISO(iso)
  const weekend = date.getDay() === 0 || date.getDay() === 6
  const dayNumber = date.getDate()

  return (
    <li
    ref={setNodeRef}
    data-day={iso}
    className={`flex min-h-28 flex-col gap-1 border border-line p-1 ${weekend ? 'bg-weekend' : 'bg-panel'} ${isOver ? 'outline-2 -outline-offset-2 outline-gold' : ''}`}
  >
      {impact && <div aria-hidden="true" className={`h-1 ${IMPACT_HEAT[impact]}`} />}
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          aria-label={`Open week of ${formatDayLong(iso)}`}
          onClick={() => onOpenWeek(iso)}
          className="px-1 text-sm tabular-nums text-bone hover:text-gold focus-visible:outline-2 focus-visible:outline-gold"
        >
          {dayNumber}
        </button>
        {gap && (
          <span className="border border-dashed border-gap px-1 text-xs text-bone/70">Opportunity</span>
        )}
      </div>
      {dayEvents.length > 0 && (
        <ul aria-label="Events" className="flex flex-col gap-0.5">
          {dayEvents.slice(0, MONTH_CELL_MAX_EVENTS).map((event) => (
            <EventChip
              key={event.id}
              event={event}
              label={event.status === 'tbc' ? `${event.title} · TBC` : event.title}
              dayIso={iso}
              onOpen={onOpenEvent}
            />
          ))}
        </ul>
      )}
      {dayEvents.length > MONTH_CELL_MAX_EVENTS && (
        <p className="text-xs text-bone/70">{`+${dayEvents.length - MONTH_CELL_MAX_EVENTS} more`}</p>
      )}
      {dayTrainings.length > 0 && (
        <ul aria-label="Trainings" className="flex flex-col gap-0.5">
          {dayTrainings.map((training) => (
            <li key={training.id} className="truncate bg-training px-1 text-xs text-ink">
              {`${training.start_time} ${training.title}`}
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}
```

**g. `src/views/MonthView.test.tsx`** (diff)
```diff
--- a/src/views/MonthView.test.tsx
+++ b/src/views/MonthView.test.tsx
@@ -26,6 +26,7 @@ function renderMonth(overrides: Partial<Parameters<typeof MonthView>[0]> = {}) {
     gapMinDays: 5,
     onMonthChange: vi.fn(),
     onOpenWeek: vi.fn(),
+    onOpenEvent: vi.fn(),
     ...overrides,
   }
   render(<MonthView {...props} />)
@@ -58,6 +59,7 @@ describe('MonthView', () => {
         gapMinDays={5}
         onMonthChange={vi.fn()}
         onOpenWeek={vi.fn()}
+        onOpenEvent={vi.fn()}
       />,
     )
     expect(screen.getByRole('button', { name: 'Previous month' })).toBeDisabled()
@@ -71,6 +73,7 @@ describe('MonthView', () => {
         gapMinDays={5}
         onMonthChange={vi.fn()}
         onOpenWeek={vi.fn()}
+        onOpenEvent={vi.fn()}
       />,
     )
     expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled()
@@ -82,6 +85,12 @@ describe('MonthView', () => {
     expect(props.onOpenWeek).toHaveBeenCalledWith('2027-03-17')
   })
 
+  it('opens an event from its chip', () => {
+    const props = renderMonth({ events: [makeEvent({ id: 'a', title: 'Sample: Gig' })] })
+    fireEvent.click(screen.getByRole('button', { name: 'Sample: Gig, 10 March, medium impact, confirmed' }))
+    expect(props.onOpenEvent).toHaveBeenCalledWith('a')
+  })
+
   it('marks each day of a seven-day gap as an opportunity', () => {
     const gap: Gap = { start: '2027-03-01', end: '2027-03-07', days: 7, weekends: 1, planned: [] }
     renderMonth({ gaps: [gap] })
```

**h. `src/views/WeekView.tsx`** (full file)
```tsx
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { parseISO } from 'date-fns'
import { dayDropId, type DragData, type DropData } from '../components/dragDrop'
import { IMPACT_BORDER, IMPACT_FILL, IMPACT_HEAT } from '../components/poster/impactStyles'
import {
  FIRST_WEEK,
  LAST_WEEK,
  eventsOnDay,
  formatDayShort,
  formatWeekTitle,
  isInYear,
  shiftWeek,
  trainingsOnDay,
  weekDays,
} from '../domain/calendar'
import { gapOn, type Gap } from '../domain/gaps'
import { CATEGORY_LABEL, IMPACT_LABEL } from '../domain/labels'
import { dayImpact } from '../domain/poster'
import type { CalendarEvent, Training } from '../domain/types'

interface WeekViewProps {
  /** A Monday, FIRST_WEEK..LAST_WEEK. */
  weekStart: string
  events: CalendarEvent[]
  trainings: Training[]
  gaps: Gap[]
  onWeekChange: (weekStart: string) => void
  onOpenEvent: (id: string) => void
}

/** Seven day columns, each with its event cards and trainings. */
export function WeekView({ weekStart, events, trainings, gaps, onWeekChange, onOpenEvent }: WeekViewProps) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto font-display text-3xl uppercase tracking-widest text-gold">
          {formatWeekTitle(weekStart)}
        </h1>
        <button
          type="button"
          disabled={weekStart <= FIRST_WEEK}
          onClick={() => onWeekChange(shiftWeek(weekStart, -1))}
          className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold"
        >
          Previous week
        </button>
        <button
          type="button"
          disabled={weekStart >= LAST_WEEK}
          onClick={() => onWeekChange(shiftWeek(weekStart, 1))}
          className="border border-line px-3 py-1 text-sm text-bone/80 enabled:hover:text-gold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-gold"
        >
          Next week
        </button>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {weekDays(weekStart).map((iso) => {
          const headingId = `week-day-${iso}`
          const weekend = [0, 6].includes(parseISO(iso).getDay())
          if (!isInYear(iso)) {
            return (
              <section key={iso} aria-labelledby={headingId} className="flex flex-col gap-2 border border-line bg-panel p-2">
                <h2 id={headingId} className="font-display text-sm uppercase tracking-widest text-bone/50">
                  {formatDayShort(iso)}
                </h2>
                <p className="text-sm text-bone/50">Outside 2027</p>
              </section>
            )
          }

          return (
            <WeekDay
              key={iso}
              iso={iso}
              headingId={headingId}
              weekend={weekend}
              events={events}
              trainings={trainings}
              gap={gapOn(gaps, iso)}
              onOpenEvent={onOpenEvent}
            />
          )
        })}
      </div>
    </section>
  )
}

interface WeekDayProps {
  iso: string
  headingId: string
  weekend: boolean
  events: CalendarEvent[]
  trainings: Training[]
  gap: Gap | undefined
  onOpenEvent: (id: string) => void
}

/** One day of 2027 as a column: a drop target with its event cards and trainings. */
function WeekDay({ iso, headingId, weekend, events, trainings, gap, onOpenEvent }: WeekDayProps) {
  const data: DropData = { iso }
  const { setNodeRef, isOver } = useDroppable({ id: dayDropId(iso), data })
  const impact = dayImpact(events, iso)
  const dayEvents = eventsOnDay(events, iso)
  const dayTrainings = trainingsOnDay(trainings, iso)

  return (
    <section
      ref={setNodeRef}
      data-day={iso}
      aria-labelledby={headingId}
      className={`flex min-w-0 flex-col gap-2 border border-line p-2 ${weekend ? 'bg-weekend' : 'bg-ink'} ${isOver ? 'outline-2 -outline-offset-2 outline-gold' : ''}`}
    >
      {impact && <div aria-hidden="true" className={`h-1 ${IMPACT_HEAT[impact]}`} />}
      <div className="flex items-center justify-between gap-1">
        <h2 id={headingId} className="font-display text-sm uppercase tracking-widest text-gold">
          {formatDayShort(iso)}
        </h2>
        {gap && <span className="border border-dashed border-gap px-1 text-xs text-bone/70">Opportunity</span>}
      </div>

      {dayEvents.map((event) => (
        <EventCard key={event.id} event={event} dayIso={iso} onOpen={onOpenEvent} />
      ))}

      {dayTrainings.map((training) => (
        <p key={training.id} className="bg-training px-2 py-1 text-xs text-ink">
          {`${training.start_time} to ${training.end_time} · ${training.title} · ${training.department}`}
        </p>
      ))}
    </section>
  )
}

/** One event as a card: title, venue, category, impact, status, attendance and source. */
function EventCard({ event, dayIso, onOpen }: { event: CalendarEvent; dayIso: string; onOpen: (id: string) => void }) {
  const data: DragData = { kind: 'event', eventId: event.id, fromIso: dayIso }
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: `card:${event.id}:${dayIso}`, data })
  const venueLine = event.venue ? `${event.venue} · ${CATEGORY_LABEL[event.category]}` : CATEGORY_LABEL[event.category]
  const statusBadge =
    event.status === 'tbc' ? (
      <span className="border border-dashed border-current px-1 text-xs">TBC</span>
    ) : event.status === 'placeholder' ? (
      <span className="border border-dotted border-gold px-1 text-xs italic text-gold-soft">Placeholder</span>
    ) : null

  return (
    <article
      ref={setNodeRef}
      {...listeners}
      className={`cursor-grab border-l-4 bg-panel p-2 ${IMPACT_BORDER[event.impact]} ${isDragging ? 'opacity-50' : ''}`}
    >
      <h3 className="text-sm font-semibold text-bone">
        <button
          type="button"
          aria-label={`Edit ${event.title}`}
          onClick={() => onOpen(event.id)}
          className="text-left hover:text-gold focus-visible:outline-2 focus-visible:outline-gold"
        >
          {event.title}
        </button>
      </h3>
      <p className="text-xs text-bone/70">{venueLine}</p>
      <div className="mt-1 flex flex-wrap items-center gap-1">
        <span className={`px-1 text-xs ${IMPACT_FILL[event.impact]}`}>{IMPACT_LABEL[event.impact]}</span>
        {statusBadge}
      </div>
      {event.expected_attendance !== undefined && (
        <p className="mt-1 text-xs text-bone/70">{`~${event.expected_attendance.toLocaleString('en-IE')} people`}</p>
      )}
      {event.source_url && (
        <a
          href={event.source_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-block text-xs text-gold underline focus-visible:outline-2 focus-visible:outline-gold"
        >
          Source
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </article>
  )
}
```

**i. `src/views/WeekView.test.tsx`** (diff)
```diff
--- a/src/views/WeekView.test.tsx
+++ b/src/views/WeekView.test.tsx
@@ -1,4 +1,4 @@
-import { render, screen } from '@testing-library/react'
+import { fireEvent, render, screen } from '@testing-library/react'
 import { describe, expect, it, vi } from 'vitest'
 import type { CalendarEvent, Training } from '../domain/types'
 import { WeekView } from './WeekView'
@@ -23,6 +23,7 @@ function renderWeek(overrides: Partial<Parameters<typeof WeekView>[0]> = {}) {
     trainings: [] as Training[],
     gaps: [],
     onWeekChange: vi.fn(),
+    onOpenEvent: vi.fn(),
     ...overrides,
   }
   render(<WeekView {...props} />)
@@ -57,6 +58,12 @@ describe('WeekView', () => {
     expect(link).toHaveAttribute('rel', 'noopener noreferrer')
   })
 
+  it('opens an event from the button in its card heading', () => {
+    const props = renderWeek({ events: [makeEvent({ id: 'a', title: 'Sample: Match' })] })
+    fireEvent.click(screen.getByRole('button', { name: 'Edit Sample: Match' }))
+    expect(props.onOpenEvent).toHaveBeenCalledWith('a')
+  })
+
   it('marks the days outside 2027 and disables Previous week at the first week', () => {
     renderWeek({ weekStart: '2026-12-28' })
     expect(screen.getAllByText('Outside 2027')).toHaveLength(4)
```

**j. `src/views/Dashboard.tsx`** (diff)
```diff
--- a/src/views/Dashboard.tsx
+++ b/src/views/Dashboard.tsx
@@ -22,6 +22,8 @@ interface DashboardProps {
   quietWeekends: string[]
   onGapMinDaysChange: (days: number) => void
   onOpenWeek: (iso: string) => void
+  /** Opens a placeholder form on the day. */
+  onAddFuture: (iso: string) => void
 }
 
 const SECTION_HEADING = 'font-display text-lg uppercase tracking-widest text-gold'
@@ -41,6 +43,7 @@ export function Dashboard({
   quietWeekends,
   onGapMinDaysChange,
   onOpenWeek,
+  onAddFuture,
 }: DashboardProps) {
   const stats = useMemo(() => dashboardStats(events), [events])
   const quietDays = gaps.reduce((sum, gap) => sum + gap.days, 0)
@@ -145,6 +148,14 @@ export function Dashboard({
               >
                 Open week
               </button>
+              <button
+                type="button"
+                aria-label={`Add future event in the opportunity from ${formatDayLong(gap.start)}`}
+                onClick={() => onAddFuture(gap.start)}
+                className={OPEN_WEEK_BUTTON}
+              >
+                Add future event
+              </button>
             </li>
           ))}
         </ul>
```

**k. `src/views/Dashboard.test.tsx`** (diff)
```diff
--- a/src/views/Dashboard.test.tsx
+++ b/src/views/Dashboard.test.tsx
@@ -26,6 +26,7 @@ function renderDashboard(overrides: Partial<Parameters<typeof Dashboard>[0]> = {
     quietWeekends: [] as string[],
     onGapMinDaysChange: vi.fn(),
     onOpenWeek: vi.fn(),
+    onAddFuture: vi.fn(),
     ...overrides,
   }
   render(<Dashboard {...props} />)
@@ -61,6 +62,7 @@ describe('Dashboard', () => {
         quietWeekends={[]}
         onGapMinDaysChange={vi.fn()}
         onOpenWeek={vi.fn()}
+        onAddFuture={vi.fn()}
       />,
     )
     expect(screen.queryByText(/Stats use the current filters/)).not.toBeInTheDocument()
@@ -88,6 +90,13 @@ describe('Dashboard', () => {
     expect(props.onOpenWeek).toHaveBeenCalledWith('2027-03-11')
   })
 
+  it('adds a future event in a gap', () => {
+    const gap: Gap = { start: '2027-03-11', end: '2027-03-13', days: 3, weekends: 1, planned: [] }
+    const props = renderDashboard({ gaps: [gap] })
+    fireEvent.click(screen.getByRole('button', { name: 'Add future event in the opportunity from Thursday 11 March' }))
+    expect(props.onAddFuture).toHaveBeenCalledWith('2027-03-11')
+  })
+
   it('gives every Open week button a unique name that starts with its visible text (R4 fix)', () => {
     // The gap and the quiet weekend both start on Friday 1 January.
     const gap: Gap = { start: '2027-01-01', end: '2027-01-08', days: 8, weekends: 1, planned: [] }
```

**l. `src/App.tsx`** (full file)
```tsx
import { useEffect, useMemo, useReducer, useState } from 'react'
import { AppBar } from './components/AppBar'
import { CalendarDnd } from './components/CalendarDnd'
import { DataWarnings } from './components/DataWarnings'
import { EditBar } from './components/EditBar'
import { EventDrawer } from './components/EventDrawer'
import { FilterBar } from './components/FilterBar'
import { historyShortcut, isTextField } from './components/shortcuts'
import { newId, nowIso } from './data/clock'
import { dataSourceFromSearch, loadData } from './data/loadData'
import { addEventChange, deleteEventChange, editEventChange, grabbedDay, moveEvent } from './domain/eventEdits'
import { draftFromEvent, newEventDraft, type EventDraft, type NewEventKind } from './domain/eventForm'
import { isFiltering, filterEvents, type EventFilters } from './domain/filters'
import { findGaps, quietWeekends } from './domain/gaps'
import { editorReducer, initEditor, liveRows, type Change } from './domain/history'
import type { CalendarEvent } from './domain/types'
import { Dashboard } from './views/Dashboard'
import { MonthView } from './views/MonthView'
import { WeekView } from './views/WeekView'
import { YearPoster } from './views/YearPoster'
import {
  changeMonth,
  changeWeek,
  contextDate,
  openWeek,
  parseViewState,
  serializeViewState,
  switchView,
  type View,
  type ViewState,
} from './views/viewState'

/** What the drawer shows: an existing event, or a blank form with the id the new event will get. */
type DrawerState = { mode: 'edit'; event: CalendarEvent } | { mode: 'new'; id: string; draft: EventDraft }

function App() {
  // Loaded inside the component, so the ErrorBoundary also covers the loader.
  const data = useMemo(() => loadData(dataSourceFromSearch(window.location.search)), [])
  const [state, setState] = useState<ViewState>(() => parseViewState(window.location.search))
  // Every edit goes through the history, so it can be undone. Local only until Phase 6.
  const [editor, dispatch] = useReducer(editorReducer, data, (loaded) => initEditor(loaded.events, loaded.trainings))
  const [drawer, setDrawer] = useState<DrawerState | null>(null)
  const [notice, setNotice] = useState('')

  // The URL holds the screen, so a reload or a shared link opens the same view. replaceState keeps typing out of the
  // history. The hash is kept for links that use one.
  useEffect(() => {
    const search = serializeViewState(state, data.isSample)
    const { pathname, hash } = window.location
    window.history.replaceState(null, '', pathname + (search ? `?${search}` : '') + hash)
  }, [state, data.isSample])

  const events = useMemo(() => liveRows(editor.events), [editor.events])
  const trainings = useMemo(() => liveRows(editor.trainings), [editor.trainings])
  const shown = useMemo(() => filterEvents(events, state.filters), [events, state.filters])
  // Gaps and quiet weekends always use every event, so filters never invent quiet days.
  const gaps = useMemo(() => findGaps(events, state.gapMinDays), [events, state.gapMinDays])
  const weekends = useMemo(() => quietWeekends(events), [events])

  const commit = (change: Change) => {
    dispatch({ type: 'commit', change })
    setNotice(change.label)
  }
  const undo = () => {
    const change = editor.past.at(-1)
    if (!change) return
    dispatch({ type: 'undo' })
    setNotice(`Undone: ${change.label}`)
  }
  const redo = () => {
    const change = editor.future[0]
    if (!change) return
    dispatch({ type: 'redo' })
    setNotice(`Redone: ${change.label}`)
  }

  // Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z, except in text fields and while the drawer is open.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (drawer) return
      const action = historyShortcut(event, isTextField(event.target))
      if (!action) return
      event.preventDefault()
      if (action === 'undo') undo()
      else redo()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  // Edits live only in this tab until Phase 6, so ask before the page is left with edits in it.
  const hasEdits = editor.past.length > 0
  useEffect(() => {
    if (!hasEdits) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasEdits])

  const openEvent = (id: string) => {
    const event = events.find((candidate) => candidate.id === id)
    if (event) setDrawer({ mode: 'edit', event })
  }
  const openNew = (iso: string, kind: NewEventKind) =>
    setDrawer({ mode: 'new', id: newId(), draft: newEventDraft(iso, kind) })

  const handleMove = (event: CalendarEvent, fromIso: string | undefined, toIso: string) => {
    const result = moveEvent(event, grabbedDay(event, fromIso), toIso)
    if (result.ok) commit(result.change)
    else if (result.reason === 'outside-2027') setNotice(`${event.title} can't move outside 2027`)
  }
  const handleSave = (saved: CalendarEvent) => {
    commit(drawer?.mode === 'edit' ? editEventChange(drawer.event, saved) : addEventChange(saved))
    setDrawer(null)
  }
  const handleDelete = () => {
    if (drawer?.mode !== 'edit') return
    commit(deleteEventChange(drawer.event, nowIso()))
    setDrawer(null)
  }

  const setView = (view: View) => setState((current) => switchView(current, view))
  const setFilters = (filters: EventFilters) => setState((current) => ({ ...current, filters }))
  const showWeek = (iso: string) => setState((current) => openWeek(current, iso))

  return (
    <main className="min-h-dvh bg-ink p-4">
      <AppBar view={state.view} onViewChange={setView} isSample={data.isSample} />
      <DataWarnings errors={data.errors} />
      <FilterBar filters={state.filters} onChange={setFilters} shownCount={shown.length} totalCount={events.length} />

      <CalendarDnd events={events} onMoveEvent={handleMove} onDropFuture={(iso) => openNew(iso, 'future')}>
        <EditBar
          canUndo={editor.past.length > 0}
          canRedo={editor.future.length > 0}
          onUndo={undo}
          onRedo={redo}
          onAddEvent={() => openNew(contextDate(state), 'event')}
          onAddFuture={() => openNew(contextDate(state), 'future')}
          notice={notice}
        />

        {state.view === 'year' && (
          <YearPoster events={shown} trainings={trainings} isSample={data.isSample} onOpenEvent={openEvent} />
        )}
        {state.view === 'month' && (
          <MonthView
            month={state.month}
            events={shown}
            trainings={trainings}
            gaps={gaps}
            gapMinDays={state.gapMinDays}
            onMonthChange={(month) => setState((current) => changeMonth(current, month))}
            onOpenWeek={showWeek}
            onOpenEvent={openEvent}
          />
        )}
        {state.view === 'week' && (
          <WeekView
            weekStart={state.week}
            events={shown}
            trainings={trainings}
            gaps={gaps}
            onWeekChange={(week) => setState((current) => changeWeek(current, week))}
            onOpenEvent={openEvent}
          />
        )}
        {state.view === 'dashboard' && (
          <Dashboard
            events={shown}
            isFiltering={isFiltering(state.filters)}
            gaps={gaps}
            gapMinDays={state.gapMinDays}
            quietWeekends={weekends}
            onGapMinDaysChange={(gapMinDays) => setState((current) => ({ ...current, gapMinDays }))}
            onOpenWeek={showWeek}
            onAddFuture={(iso) => openNew(iso, 'future')}
          />
        )}
      </CalendarDnd>

      {drawer && (
        <EventDrawer
          key={drawer.mode === 'edit' ? drawer.event.id : drawer.id}
          heading={drawer.mode === 'edit' ? 'Edit event' : 'New event'}
          initial={drawer.mode === 'edit' ? draftFromEvent(drawer.event) : drawer.draft}
          base={drawer.mode === 'edit' ? drawer.event : { id: drawer.id }}
          onSave={handleSave}
          onDelete={drawer.mode === 'edit' ? handleDelete : undefined}
          onClose={() => setDrawer(null)}
        />
      )}
    </main>
  )
}

export default App
```

**m. `src/App.test.tsx`** (diff)
```diff
--- a/src/App.test.tsx
+++ b/src/App.test.tsx
@@ -1,4 +1,4 @@
-import { fireEvent, render, screen } from '@testing-library/react'
+import { fireEvent, render, screen, within } from '@testing-library/react'
 import { beforeEach, describe, expect, it } from 'vitest'
 import App from './App'
 
@@ -33,3 +33,65 @@ describe('App', () => {
     expect(screen.getByText('Showing 1 of 25 events')).toBeInTheDocument()
   })
 })
+
+describe('App editing', () => {
+  beforeEach(() => window.history.replaceState(null, '', '/?sample&view=month&month=6'))
+
+  it('edits, undoes and redoes an event from the Month view', () => {
+    render(<App />)
+    const chips = screen.getAllByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })
+    expect(chips).toHaveLength(3)
+    fireEvent.click(chips[0]!)
+    const dialog = screen.getByRole('dialog', { name: 'Edit event' })
+    const title = within(dialog).getByRole('textbox', { name: 'Title' })
+    expect(title).toHaveValue('Sample: Arena concert')
+    fireEvent.change(title, { target: { value: 'Sample: Arena gig' } })
+    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
+    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
+    expect(screen.getAllByRole('button', { name: 'Sample: Arena gig, 12 to 14 June, peak impact, TBC' })).toHaveLength(3)
+    expect(screen.getByText('Edited Sample: Arena gig')).toBeInTheDocument()
+    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
+    expect(screen.getAllByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })).toHaveLength(3)
+    expect(screen.getByText('Undone: Edited Sample: Arena gig')).toBeInTheDocument()
+    fireEvent.keyDown(window, { key: 'z', ctrlKey: true, shiftKey: true })
+    expect(screen.getAllByRole('button', { name: /^Sample: Arena gig/ })).toHaveLength(3)
+  })
+
+  it('deletes an event and brings it back with Ctrl+Z', () => {
+    render(<App />)
+    fireEvent.click(screen.getAllByRole('button', { name: /^Sample: Arena concert/ })[0]!)
+    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
+    expect(screen.queryByRole('button', { name: /^Sample: Arena concert/ })).not.toBeInTheDocument()
+    expect(screen.getByText('Showing 24 of 24 events')).toBeInTheDocument()
+    fireEvent.keyDown(window, { key: 'z', ctrlKey: true })
+    expect(screen.getByText('Showing 25 of 25 events')).toBeInTheDocument()
+  })
+
+  it('adds a future event and shows errors until the form is valid', () => {
+    render(<App />)
+    fireEvent.click(screen.getByRole('button', { name: 'Add future event' }))
+    const dialog = screen.getByRole('dialog', { name: 'New event' })
+    expect(within(dialog).getByLabelText('Start date')).toHaveValue('2027-06-01')
+    expect(within(dialog).getByRole('combobox', { name: 'Status' })).toHaveValue('placeholder')
+    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
+    expect(within(dialog).getByRole('alert')).toHaveTextContent('Check Title.')
+    expect(within(dialog).getByRole('textbox', { name: 'Title' })).toHaveAttribute('aria-invalid', 'true')
+    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Title' }), { target: { value: 'Sample: Tribute night' } })
+    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
+    expect(screen.getByText('Showing 26 of 26 events')).toBeInTheDocument()
+    expect(screen.getByText('Added Sample: Tribute night')).toBeInTheDocument()
+  })
+
+  it('asks for a source when an outside event is confirmed', () => {
+    render(<App />)
+    fireEvent.click(screen.getByRole('button', { name: 'Add event' }))
+    const dialog = screen.getByRole('dialog', { name: 'New event' })
+    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Title' }), { target: { value: 'Sample: New gig' } })
+    fireEvent.change(within(dialog).getByRole('combobox', { name: 'Status' }), { target: { value: 'confirmed' } })
+    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
+    expect(within(dialog).getByText('Confirmed concert events need a source_url')).toBeInTheDocument()
+    expect(within(dialog).getByRole('textbox', { name: 'Source URL' })).toHaveAccessibleDescription(
+      'Needed when the status is Confirmed, except for HRC promo and Private event. Confirmed concert events need a source_url',
+    )
+  })
+})
```

Check: `npm run check` → **242 tests**. Commit: `Phase 5: drag, edit, add and undo in every view`.

### 5. End-to-end tests and checks
**`e2e/editing.spec.ts`** (full file). Two details matter:
- The 1600×1200 viewport keeps drop targets away from the window edge, where dnd-kit scrolls the page mid-drag.
- The 100 ms wait after each drop is deliberate: for 50 ms after a drop, dnd-kit swallows clicks and clears text selection. Without the wait the next click or `fill` is lost now and then. **Don't remove it**, and don't add other waits.
```ts
import { expect, test, type Locator, type Page } from '@playwright/test'

// Tall enough that no drop target sits near the window edge, where dnd-kit would scroll the page mid-drag.
test.use({ viewport: { width: 1600, height: 1200 } })

function watchProblems(page: Page): string[] {
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  page.on('pageerror', (error) => problems.push(error.message))
  return problems
}

/** Drags with real mouse moves: dnd-kit starts a drag after 6 px, then follows the pointer. */
async function drag(page: Page, from: { x: number; y: number }, to: Locator) {
  const box = await to.boundingBox()
  if (!box) throw new Error('drop target not visible')
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + 12, from.y, { steps: 4 })
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 })
  await page.mouse.up()
  // For 50 ms after a drop, dnd-kit swallows clicks and clears text selection (so the drop isn't also a click).
  // A person is never that fast; a test is. Wait it out, or the next click or fill is lost.
  await page.waitForTimeout(100)
}

async function centre(locator: Locator): Promise<{ x: number; y: number }> {
  const box = await locator.boundingBox()
  if (!box) throw new Error('not visible')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

test('drags a chip to another day in the Month view, then undoes it', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=month&month=6')
  const chip = page.locator('[data-day="2027-06-13"]').getByRole('button', { name: /^Sample: Arena concert/ })
  await drag(page, await centre(chip), page.locator('[data-day="2027-06-20"]'))

  await expect(page.locator('[data-day="2027-06-21"]').getByRole('button', { name: 'Sample: Arena concert, 19 to 21 June, peak impact, TBC' })).toBeVisible()
  await expect(page.locator('[data-day="2027-06-12"]').getByRole('button', { name: /^Sample: Arena concert/ })).toHaveCount(0)
  await expect(page.getByText('Moved Sample: Arena concert to 19 to 21 June')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.locator('[data-day="2027-06-12"]').getByRole('button', { name: /^Sample: Arena concert/ })).toBeVisible()
  expect(problems).toEqual([])
})

test('drags a poster bar by the day under the pointer', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample')
  const bar = page.getByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })
  const box = await bar.boundingBox()
  if (!box) throw new Error('bar not visible')
  // 5 px inside the left edge: the pointer is on 12 June.
  await drag(page, { x: box.x + 5, y: box.y + box.height / 2 }, page.locator('[data-day="2027-06-20"]'))
  await expect(page.getByRole('button', { name: 'Sample: Arena concert, 20 to 22 June, peak impact, TBC' })).toBeAttached()
  await page.keyboard.press('Control+z')
  await expect(page.getByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })).toBeAttached()
  expect(problems).toEqual([])
})

test('drags a card to another day in the Week view', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=week&week=2027-06-07')
  const card = page.locator('[data-day="2027-06-12"] article').filter({ hasText: 'Sample: Arena concert' })
  await drag(page, await centre(card.getByText('Peak')), page.locator('[data-day="2027-06-10"]'))
  await expect(page.locator('[data-day="2027-06-10"]').getByRole('button', { name: 'Edit Sample: Arena concert' })).toBeVisible()
  await expect(page.locator('[data-day="2027-06-12"]').getByRole('button', { name: 'Edit Sample: Arena concert' })).toBeVisible()
  await expect(page.locator('[data-day="2027-06-09"]').getByRole('button', { name: 'Edit Sample: Arena concert' })).toHaveCount(0)
  await expect(page.getByText('Moved Sample: Arena concert to 10 to 12 June')).toBeVisible()
  expect(problems).toEqual([])
})

test('drops the Future event chip on a day to plan a placeholder', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample&view=month&month=6')
  await drag(page, await centre(page.getByRole('button', { name: 'Add future event' })), page.locator('[data-day="2027-06-08"]'))
  const dialog = page.getByRole('dialog', { name: 'New event' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByLabel('Start date')).toHaveValue('2027-06-08')
  await expect(dialog.getByRole('textbox', { name: 'Title', exact: true })).toBeFocused()
  await dialog.getByRole('textbox', { name: 'Title', exact: true }).fill('Sample: Tribute night')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('[data-day="2027-06-08"]').getByRole('button', { name: /^Sample: Tribute night, 8 June, medium impact, placeholder/ })).toBeVisible()
  expect(problems).toEqual([])
})

test('a click on a poster bar opens the drawer, and Esc gives focus back', async ({ page }) => {
  const problems = watchProblems(page)
  await page.goto('/?sample')
  const bar = page.getByRole('button', { name: 'Sample: Arena concert, 12 to 14 June, peak impact, TBC' })
  await bar.click()
  const dialog = page.getByRole('dialog', { name: 'Edit event' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('textbox', { name: 'Title', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(bar).toBeFocused()
  expect(problems).toEqual([])
})
```

Run, all green:
```bash
npm run check
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:e2e        # 15 tests; the poster snapshot is NOT regenerated
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npx playwright test e2e/editing.spec.ts --repeat-each=5 --trace off   # 25 passed, none flaky
TZ=America/Los_Angeles npx vitest run
TZ=Pacific/Auckland npx vitest run
grep -rn "#[0-9a-fA-F]\{3,6\}" src --include=*.tsx      # must print nothing
grep -rnE "new Date\(['\"\`]" src                       # must print nothing
grep -rn "new Date()" src --exclude=clock.ts            # must print nothing
grep -rn "randomUUID" src --exclude=clock.ts            # must print nothing
```
If `poster.spec.ts` fails its snapshot, the poster changed. That is a bug: compare `EventBar.tsx` and `MonthRow.tsx` with the blocks above. **Never** run `--update-snapshots` in this phase.

Commit: `Phase 5: end-to-end editing tests`.

### 6. Screenshots for the user
With `npm run preview` running, write a short Playwright script (not committed; deviceScaleFactor 2, viewport 1600×1200, **sample** data) that saves into `screenshots/phase-5/` (gitignored):
- `drawer-edit.png`: open `/?sample&view=month&month=6`, then click the 12 June chip "Sample: Arena concert…". Full page.
- `drawer-errors.png`: same page. Click "Add future event", then "Save" with the title blank. Full page.
- `drag-month.png`: same page. Press the mouse on the 13 June Arena concert chip and move it onto 20 June (more than 6 px, in steps). Take the screenshot **before** releasing, so the drag chip and the gold outline show. Then release.
- `after-move.png`: right after that drop; the "Moved …" notice shows.
- `drag-poster.png`: on `/?sample`, the same kind of mid-drag shot of the Arena concert bar over 20 June, as a clip of the June and July rows.

Send all five with the file-sending tool. Ask for feedback on the drawer layout, the drag feel and the Future event chip.

### 7. Finish
Tick Phase 5 in `docs/ROADMAP.md`, commit `Phase 5: drag and drop, edit drawer, future events, undo`, push. Then check CI:
```bash
gh api "repos/kaiquehonorato/hrc-dublin-2027-calendar/commits/$(git rev-parse HEAD)/check-runs" --jq '.check_runs[] | "\(.status) \(.conclusion)"'
```
Re-check every minute or two until `completed`.
- If `editing.spec.ts` fails only in CI: download the `playwright-report` artifact, read the error, and fix the cause. Don't add retries or waits, and don't skip the test.
- Never skip a test, and never delete or regenerate the poster baseline.

## Done when (all must be true)
- [ ] Step 0 sync done; `npm run check` passes with 0 lint warnings and **242 unit tests**
- [ ] `npm run test:e2e` passes (15 tests) with the **unchanged** poster snapshot
- [ ] `editing.spec.ts` passes 5 repeats in a row
- [ ] Unit tests pass under `TZ=America/Los_Angeles` and `TZ=Pacific/Auckland`
- [ ] The four greps in step 5 print nothing
- [ ] `package.json` gained only `@dnd-kit/core`
- [ ] No files changed outside the table above
- [ ] CI is green on the pushed commit
- [ ] Five screenshots sent to the user

## Report (end of chat)
1. What was done: a short bullet list.
2. The last 15 lines of `npm run check`, and the e2e summary line.
3. Screenshots sent (file names), and the user's feedback if any.
4. **Questions for Opus**: anything skipped or uncertain, and any deviation from this handoff and why.
5. Tick the box in `docs/ROADMAP.md`, commit and push.
6. Final line. Put **your own branch name** (`git branch --show-current`) where it says `<your branch>`:
   **"Next: switch to Haiku 5.5 / high, open a new chat, paste: `Read docs/handoffs/phase-5T.md and execute it exactly. If that file is missing, first run: git fetch origin <your branch> && git merge --ff-only FETCH_HEAD`"**
