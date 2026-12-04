# Phase 5T: Training module: Training view, planner, clash warnings

**Model:** Haiku 5.5, effort high
**Opening line to paste in a new chat:** the Phase 5 chat's report ends with it, including the branch to sync from:
`Read docs/handoffs/phase-5T.md and execute it exactly. If that file is missing, first run: git fetch origin <Phase 5 branch> && git merge --ff-only FETCH_HEAD`

## Goal
Training becomes a module of its own:
- A **Training** view per month: a planner grid with departments as rows and days as columns, a busy strip for the days, and a list of the month's sessions with Edit and Duplicate buttons.
- An add/edit **training drawer**. When the chosen day is High or Peak, it shows a **live clash warning** with **quieter days nearby** as one-click buttons.
- **Drag to reschedule**: in the planner (to another day, or another department's row), and in the Month and Week views.
- **Clash warnings everywhere**: a session on a High or Peak day turns `alert` orange, with "!" in the Month and Week views and on the poster's training band. The legend gets a "Clash" swatch.
- The **Dashboard** gains "Training hours by department" and "Training on busy days".

Like Phase 5, every edit goes through the undo history and stays in the browser tab until Phase 6.

## How to use this handoff
- The **domain code** in step 1 was built and verified by R4 (typecheck, lint, tests). **Copy those blocks exactly.**
- The **UI** in steps 2 to 4 is a precise spec. Build it with the same patterns Phase 5 used. Reuse them; don't invent new ones:
  - `Drawer`, `FormField` and `formStyles` for the form;
  - `useDraggable` with `{...listeners}` but **not** `attributes`;
  - `useDroppable` with a `DropData`;
  - `data-day` on drop targets;
  - the click-or-drag button.
- Exact strings (labels, notices, accessible names) are part of the spec: the tests look for them.

## Read first
- `CLAUDE.md`: all rules.
- `docs/ROADMAP.md`: "Decisions already made" (**Training**, **Training clash**), and the R4 log.
- `docs/handoffs/phase-5.md`, section "Why the code looks like this": the drag-and-drop and drawer design you extend.
- `src/App.tsx`, `src/components/CalendarDnd.tsx`, `dragDrop.ts`, `EventDrawer.tsx`, `Drawer.tsx`, `FormField.tsx` and `formStyles.ts`.
- `src/views/MonthView.tsx`, `WeekView.tsx` and `Dashboard.tsx`, and `src/components/poster/TrainingBand.tsx`, `MonthRow.tsx` and `Legend.tsx`.
- `src/domain/schemas.ts` (`TrainingSchema`, `DEPARTMENTS`, `TRAINING_STATUSES`), `poster.ts` (`dayImpact`, `trainingDescription`) and `calendar.ts`.

## Scope (do exactly this)
1. Domain (verified code): clashes, quiet-day suggestions, hours per department, training edits, the training form, and status labels.
2. View state: a `training` view and a `dept` URL parameter. A **Training** button in the app bar. A shared `MonthNav`.
3. Drag data for trainings, `TrainingChip`, `TrainingDrawer`.
4. `TrainingView`; training chips in the Month and Week views; clash ticks on the poster plus a legend swatch; two Dashboard sections; App wiring.
5. Unit, component and e2e tests; **one** regeneration of the poster snapshot; screenshots.

## Out of scope (do NOT do)
- **Printing** anything, the A4 training schedule included. Phase 5V builds one print system for every view.
- Show/hide toggles (Phase 5V). Trainings show as before, in every view.
- Warnings for two sessions at the same time, recurring sessions, reminders, emails, staff accounts or a staff list (`staff_names` is Phase 6).
- Saving anywhere (Phase 6), keyboard drag, and dragging the poster's training ticks.
- Any new dependency. Changes to `data/`, `loadData.ts`, the schemas, `public/brand/`, `.claude/`, `netlify.toml` or CI.

If something seems needed but is listed here, stop and write it under **Questions for Opus**.

## Rules for clashes (R4 decisions)
- A **clash** is a **planned or confirmed** session on a day whose busy level is **High or Peak**. Done and cancelled sessions never clash.
- The busy level is `dayImpact` over **every live event**, whatever the filters, so a filter never hides a clash.
  - Placeholders don't count.
  - Our own events (HRC promo, private event) **do** count: a private party keeps staff busy. (Gaps differ: there our own events are not outside demand.)
- The department doesn't matter. Every department is busy on a Peak day.
- **Quieter days nearby** (`suggestQuietDays`):
  - which days: up to 3 days within 7 days either side, inside 2027, not High or Peak;
  - ranked: quieter first, then Monday to Thursday before Friday to Sunday, then fewer sessions already booked, then closer, then earlier.
  - For the sample briefing on Saturday 12 June it gives Thursday 10, Wednesday 9 and Tuesday 15 June.
- A clash is a **warning**, never a block: Save still works.
- **Hours** per department count planned, confirmed and done sessions, not cancelled ones. "All" (everyone) is its own row.

## Files to create / change
| Step | File | |
|---|---|---|
| 1 | `src/domain/labels.ts` | `TRAINING_STATUS_LABEL` |
| 1 | `src/domain/training.ts`, `trainingEdits.ts`, `trainingForm.ts` + a `.test.ts` each | new |
| 2 | `src/views/viewState.ts`, `viewState.test.ts` | `training` view, `department` |
| 2 | `src/components/AppBar.tsx` | Training button |
| 2 | `src/components/MonthNav.tsx` (new), `src/views/MonthView.tsx` | shared month header |
| 3 | `src/components/dragDrop.ts`, `CalendarDnd.tsx` | training drags |
| 3 | `src/components/TrainingChip.tsx`, `TrainingDrawer.tsx`, `TrainingDrawer.test.tsx` | new |
| 4 | `src/views/TrainingView.tsx`, `TrainingView.test.tsx` | new |
| 4 | `src/views/MonthView.tsx`, `WeekView.tsx` + tests | training chips |
| 4 | `src/components/poster/TrainingBand.tsx`, `MonthRow.tsx`, `Legend.tsx`, `src/views/YearPoster.tsx` + test | clash ticks |
| 4 | `src/views/Dashboard.tsx`, `Dashboard.test.tsx` | two sections |
| 4 | `src/App.tsx`, `App.test.tsx` | wiring |
| 5 | `e2e/training.spec.ts` (new), `e2e/poster.spec.ts-snapshots/year-poster-chromium-linux.png` (regenerated once) | |
| 7 | `docs/ROADMAP.md` | tick Phase 5T |

## Shared rules for all code
Same as Phase 5:
- `YYYY-MM-DD` strings parsed with `parseISO`.
- Only `src/data/clock.ts` reads the clock or makes ids.
- Colours only through token classes (`bg-training`, `bg-alert`, `text-alert` …).
- `.tsx` files export components only.
- Every button and input gets `focus-visible:outline-2 focus-visible:outline-gold`.

## Steps

### 0. Sync and install
Run the `git fetch … && git merge --ff-only FETCH_HEAD` from your opening line. "Already up to date" is fine.
- If the merge is refused, run `git log --oneline -1 -- docs/handoffs/phase-5T.md`. If that prints a commit, carry on. If it prints nothing, stop and ask the user.
- Phase 5 must be in: `src/components/CalendarDnd.tsx` exists and `docs/ROADMAP.md` has Phase 5 ticked. If not, stop and ask the user.

Then run `npm ci` and `npm run check`; it must be green before you change anything. Note the number of tests: it is your **baseline**.

After **each** of steps 1 to 5: run `npm run check`, commit with the message given, and push.

### 1. Domain

**a. `src/domain/labels.ts`.** Add `TrainingStatus` to the type import on the first line (keep the alphabetical order), and add this after `STATUS_LABEL`:
```ts
export const TRAINING_STATUS_LABEL: Record<TrainingStatus, string> = {
  planned: 'Planned',
  confirmed: 'Confirmed',
  done: 'Done',
  cancelled: 'Cancelled',
}
```

**b. `src/domain/training.ts`** (full file)
```ts
import { getISODay, parseISO } from 'date-fns'
import { addDaysIso, isInYear } from './calendar'
import { daysBetween } from './eventEdits'
import { IMPACT_RANK } from './impact'
import { dayImpact } from './poster'
import { DEPARTMENTS } from './schemas'
import type { CalendarEvent, Department, Impact, Training } from './types'

/*
 * Training clashes, quiet-day suggestions and hours. Pure: callers pass live rows
 * (no soft-deleted ones) and every event, whatever the filters, so a filter never
 * hides a clash.
 */

/** The busy levels that make a training clash. */
export type ClashLevel = Extract<Impact, 'high' | 'peak'>

/** Planned and confirmed sessions still take staff off the floor; done and cancelled ones don't. */
export function isActiveTraining(training: Training): boolean {
  return training.status === 'planned' || training.status === 'confirmed'
}

/**
 * The day's busy level when it is High or Peak, else undefined. Our own events
 * count (a private party keeps staff busy too); placeholders don't, as in dayImpact.
 */
export function clashOnDay(events: readonly CalendarEvent[], iso: string): ClashLevel | undefined {
  const impact = dayImpact(events, iso)
  return impact === 'high' || impact === 'peak' ? impact : undefined
}

/** The clash for one session: undefined when it is done or cancelled, or its day is not High or Peak. */
export function trainingClash(events: readonly CalendarEvent[], training: Training): ClashLevel | undefined {
  return isActiveTraining(training) ? clashOnDay(events, training.date) : undefined
}

/** The clash of every clashing session, by id. Views look sessions up here. */
export function trainingClashes(events: readonly CalendarEvent[], trainings: readonly Training[]): Map<string, ClashLevel> {
  const clashes = new Map<string, ClashLevel>()
  for (const training of trainings) {
    const clash = trainingClash(events, training)
    if (clash) clashes.set(training.id, clash)
  }
  return clashes
}

/** Days either side of the chosen day that suggestQuietDays looks at. */
export const QUIET_DAY_WINDOW = 7

export interface QuietDay {
  date: string
  /** The day's busy level: undefined, low or medium. */
  impact: Impact | undefined
  /** Planned or confirmed sessions already on that day. */
  sessions: number
}

/**
 * Up to `count` days near `near` (within QUIET_DAY_WINDOW days, inside 2027, not
 * `near` itself) that are not High or Peak. Best first: quieter, then Monday to
 * Thursday before Friday to Sunday, then fewer sessions already booked, then
 * closer to `near`, then earlier.
 */
export function suggestQuietDays(
  events: readonly CalendarEvent[],
  trainings: readonly Training[],
  near: string,
  count = 3,
): QuietDay[] {
  const candidates: (QuietDay & { distance: number; weekend: number; rank: number })[] = []
  for (let offset = -QUIET_DAY_WINDOW; offset <= QUIET_DAY_WINDOW; offset++) {
    const date = addDaysIso(near, offset)
    if (offset === 0 || !isInYear(date) || clashOnDay(events, date)) continue
    const impact = dayImpact(events, date)
    candidates.push({
      date,
      impact,
      sessions: trainings.filter((training) => training.date === date && isActiveTraining(training)).length,
      distance: Math.abs(daysBetween(near, date)),
      weekend: getISODay(parseISO(date)) >= 5 ? 1 : 0,
      rank: impact ? IMPACT_RANK[impact] : 0,
    })
  }
  candidates.sort(
    (a, b) =>
      a.rank - b.rank ||
      a.weekend - b.weekend ||
      a.sessions - b.sessions ||
      a.distance - b.distance ||
      a.date.localeCompare(b.date),
  )
  return candidates.slice(0, count).map(({ date, impact, sessions }) => ({ date, impact, sessions }))
}

/** Length of a session in hours, e.g. 1.5 for 10:00 to 11:30. */
export function trainingHours(training: Training): number {
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
  return (minutes(training.end_time) - minutes(training.start_time)) / 60
}

export interface DepartmentHours {
  department: Department
  sessions: number
  hours: number
}

/** Sessions and hours per department, in DEPARTMENTS order, every department listed. Cancelled sessions don't count. */
export function departmentHours(trainings: readonly Training[]): DepartmentHours[] {
  return DEPARTMENTS.map((department) => {
    const counted = trainings.filter((training) => training.department === department && training.status !== 'cancelled')
    return {
      department,
      sessions: counted.length,
      hours: counted.reduce((sum, training) => sum + trainingHours(training), 0),
    }
  })
}

/** The sessions in `clashes` (from trainingClashes), by date then start time. */
export function clashingTrainings(trainings: readonly Training[], clashes: ReadonlyMap<string, ClashLevel>): Training[] {
  return trainings
    .filter((training) => clashes.has(training.id))
    .sort((a, b) => a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time))
}
```

**c. `src/domain/training.test.ts`** (full file)
```ts
import { describe, expect, it } from 'vitest'
import { loadData } from '../data/loadData'
import {
  clashOnDay,
  clashingTrainings,
  departmentHours,
  suggestQuietDays,
  trainingClash,
  trainingClashes,
  trainingHours,
} from './training'
import type { CalendarEvent, Training } from './types'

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

function makeTraining(overrides: Partial<Training> & { id: string }): Training {
  return {
    title: 'Sample: Briefing',
    department: 'FOH',
    trainer: 'Sample Trainer',
    date: '2027-06-10',
    start_time: '10:00',
    end_time: '11:00',
    attendees: [],
    mandatory: false,
    status: 'planned',
    ...overrides,
  }
}

// June 2027: Monday 7, 14 and 21.
const EVENTS = [
  makeEvent({ id: 'concert', impact: 'peak', start_date: '2027-06-12', end_date: '2027-06-14' }),
  makeEvent({ id: 'low', impact: 'low', start_date: '2027-06-15', end_date: '2027-06-15' }),
  makeEvent({ id: 'match', category: 'sport', impact: 'high', start_date: '2027-06-16', end_date: '2027-06-16' }),
  makeEvent({ id: 'medium', impact: 'medium', start_date: '2027-06-17', end_date: '2027-06-17' }),
  makeEvent({ id: 'slot', status: 'placeholder', impact: 'peak', start_date: '2027-06-18', end_date: '2027-06-18' }),
  makeEvent({ id: 'party', category: 'private_event', source_url: undefined, impact: 'high', start_date: '2027-06-21', end_date: '2027-06-21' }),
]

describe('clashOnDay', () => {
  it('is the level of a High or Peak day, our own events included', () => {
    expect(clashOnDay(EVENTS, '2027-06-13')).toBe('peak')
    expect(clashOnDay(EVENTS, '2027-06-16')).toBe('high')
    expect(clashOnDay(EVENTS, '2027-06-21')).toBe('high')
  })

  it('is undefined on Medium, Low, empty and placeholder-only days', () => {
    expect(clashOnDay(EVENTS, '2027-06-17')).toBeUndefined()
    expect(clashOnDay(EVENTS, '2027-06-15')).toBeUndefined()
    expect(clashOnDay(EVENTS, '2027-06-10')).toBeUndefined()
    expect(clashOnDay(EVENTS, '2027-06-18')).toBeUndefined()
  })
})

describe('trainingClash', () => {
  it('flags planned and confirmed sessions on a busy day', () => {
    expect(trainingClash(EVENTS, makeTraining({ id: 'a', date: '2027-06-12' }))).toBe('peak')
    expect(trainingClash(EVENTS, makeTraining({ id: 'b', date: '2027-06-16', status: 'confirmed' }))).toBe('high')
  })

  it('ignores done and cancelled sessions', () => {
    expect(trainingClash(EVENTS, makeTraining({ id: 'c', date: '2027-06-12', status: 'done' }))).toBeUndefined()
    expect(trainingClash(EVENTS, makeTraining({ id: 'd', date: '2027-06-12', status: 'cancelled' }))).toBeUndefined()
  })
})

describe('trainingClashes', () => {
  it('maps only the clashing sessions', () => {
    const trainings = [
      makeTraining({ id: 'a', date: '2027-06-12' }),
      makeTraining({ id: 'b', date: '2027-06-10' }),
      makeTraining({ id: 'c', date: '2027-06-16', status: 'done' }),
    ]
    expect(trainingClashes(EVENTS, trainings)).toEqual(new Map([['a', 'peak']]))
  })
})

describe('suggestQuietDays', () => {
  it('prefers quiet weekdays near the day, then days with fewer sessions', () => {
    const trainings = [
      makeTraining({ id: 'busy', date: '2027-06-10' }),
      makeTraining({ id: 'gone', date: '2027-06-09', status: 'cancelled' }),
    ]
    expect(suggestQuietDays(EVENTS, trainings, '2027-06-14')).toEqual([
      { date: '2027-06-09', impact: undefined, sessions: 0 },
      { date: '2027-06-08', impact: undefined, sessions: 0 },
      { date: '2027-06-07', impact: undefined, sessions: 0 },
    ])
  })

  it('ranks quiet Friday to Sunday before Low and Medium days, and never offers High or Peak', () => {
    const days = suggestQuietDays(EVENTS, [], '2027-06-14', 15).map((day) => day.date)
    expect(days).toEqual([
      '2027-06-10',
      '2027-06-09',
      '2027-06-08',
      '2027-06-07',
      '2027-06-11',
      '2027-06-18',
      '2027-06-19',
      '2027-06-20',
      '2027-06-15',
      '2027-06-17',
    ])
  })

  it('suggests 10, 9 and 15 June for the sample briefing on the Arena concert day', () => {
    const { events, trainings } = loadData('sample')
    expect(suggestQuietDays(events, trainings, '2027-06-12').map((day) => day.date)).toEqual([
      '2027-06-10',
      '2027-06-09',
      '2027-06-15',
    ])
  })

  it('stays inside 2027', () => {
    const days = suggestQuietDays([], [], '2027-01-02', 15).map((day) => day.date)
    expect(days[0]).toBe('2027-01-04')
    expect(days.every((day) => day >= '2027-01-01')).toBe(true)
    expect(days).toHaveLength(8)
  })
})

describe('hours', () => {
  it('measures a session in hours', () => {
    expect(trainingHours(makeTraining({ id: 'a', start_time: '10:00', end_time: '11:30' }))).toBe(1.5)
    expect(trainingHours(makeTraining({ id: 'b', start_time: '09:45', end_time: '10:00' }))).toBe(0.25)
  })

  it('totals the sample sessions per department, without cancelled ones', () => {
    const { trainings } = loadData('sample')
    expect(departmentHours(trainings)).toEqual([
      { department: 'FOH', sessions: 2, hours: 3 },
      { department: 'BOH', sessions: 1, hours: 1.5 },
      { department: 'Bar', sessions: 1, hours: 2 },
      { department: 'Rock Shop', sessions: 1, hours: 1 },
      { department: 'Management', sessions: 1, hours: 1 },
      { department: 'All', sessions: 2, hours: 3 },
    ])
  })
})

describe('clashingTrainings', () => {
  it('finds the one sample clash: the briefing on the Arena concert day', () => {
    const { events, trainings } = loadData('sample')
    const clashes = trainingClashes(events, trainings)
    expect(clashingTrainings(trainings, clashes).map((training) => `${training.date} ${training.title}`)).toEqual([
      '2027-06-12 Sample: Management briefing',
    ])
  })
})
```

**d. `src/domain/trainingEdits.ts`** (full file)
```ts
import { isInYear, formatDayLong } from './calendar'
import type { Change } from './history'
import type { Department, Training } from './types'

/* Edits to trainings, as Changes for the history. Pure: the caller passes ids and timestamps. */

export type TrainingMoveResult =
  | { ok: true; change: Change; moved: Training }
  | { ok: false; reason: 'same-slot' | 'outside-2027' }

/**
 * Moves a session to another day, and in the Training planner to another
 * department row. Its times stay the same.
 */
export function moveTraining(training: Training, toIso: string, department: Department = training.department): TrainingMoveResult {
  if (toIso === training.date && department === training.department) return { ok: false, reason: 'same-slot' }
  if (!isInYear(toIso)) return { ok: false, reason: 'outside-2027' }
  const moved = { ...training, date: toIso, department }
  const where = department === training.department ? '' : `, ${department}`
  const label = `Moved ${training.title} to ${formatDayLong(toIso)}${where}`
  return { ok: true, change: { entity: 'training', label, before: training, after: moved }, moved }
}

export function addTrainingChange(training: Training): Change {
  return { entity: 'training', label: `Added ${training.title}`, before: null, after: training }
}

export function editTrainingChange(before: Training, after: Training): Change {
  return { entity: 'training', label: `Edited ${after.title}`, before, after }
}

/** Soft delete: the row stays, with deleted_at set, so undo can bring it back. */
export function deleteTrainingChange(training: Training, at: string): Change {
  return { entity: 'training', label: `Deleted ${training.title}`, before: training, after: { ...training, deleted_at: at } }
}
```

**e. `src/domain/trainingEdits.test.ts`** (full file)
```ts
import { describe, expect, it } from 'vitest'
import { addTrainingChange, deleteTrainingChange, editTrainingChange, moveTraining } from './trainingEdits'
import type { Training } from './types'

const SESSION: Training = {
  id: 't',
  title: 'Sample: Briefing',
  department: 'FOH',
  trainer: 'Sample Trainer',
  date: '2027-03-08',
  start_time: '10:00',
  end_time: '11:00',
  attendees: [],
  mandatory: false,
  status: 'planned',
}

describe('moveTraining', () => {
  it('moves a session to another day and keeps its times', () => {
    expect(moveTraining(SESSION, '2027-03-10')).toEqual({
      ok: true,
      change: {
        entity: 'training',
        label: 'Moved Sample: Briefing to Wednesday 10 March',
        before: SESSION,
        after: { ...SESSION, date: '2027-03-10' },
      },
      moved: { ...SESSION, date: '2027-03-10' },
    })
  })

  it('names the new department when the row changes', () => {
    const result = moveTraining(SESSION, '2027-03-08', 'Bar')
    expect(result.ok && result.change.label).toBe('Moved Sample: Briefing to Monday 8 March, Bar')
    expect(result.ok && result.moved).toEqual({ ...SESSION, department: 'Bar' })
  })

  it('does nothing in the same slot and refuses days outside 2027', () => {
    expect(moveTraining(SESSION, '2027-03-08')).toEqual({ ok: false, reason: 'same-slot' })
    expect(moveTraining(SESSION, '2028-01-01')).toEqual({ ok: false, reason: 'outside-2027' })
  })
})

describe('changes', () => {
  it('labels add, edit and delete, and deletes softly', () => {
    const renamed = { ...SESSION, title: 'Sample: Refresher' }
    expect(addTrainingChange(SESSION)).toEqual({ entity: 'training', label: 'Added Sample: Briefing', before: null, after: SESSION })
    expect(editTrainingChange(SESSION, renamed).label).toBe('Edited Sample: Refresher')
    expect(deleteTrainingChange(SESSION, '2027-01-01T10:00:00.000Z')).toEqual({
      entity: 'training',
      label: 'Deleted Sample: Briefing',
      before: SESSION,
      after: { ...SESSION, deleted_at: '2027-01-01T10:00:00.000Z' },
    })
  })
})
```

**f. `src/domain/trainingForm.ts`** (full file)
```ts
import { TrainingSchema } from './schemas'
import type { Department, Training, TrainingStatus } from './types'

/*
 * The training drawer's form: text fields plus the enums and the mandatory box.
 * trainingFromDraft turns it back into a Training through TrainingSchema.
 */

export interface TrainingDraft {
  title: string
  department: Department
  trainer: string
  date: string
  start_time: string
  end_time: string
  location: string
  capacity: string
  /** One name per line. */
  attendees: string
  mandatory: boolean
  status: TrainingStatus
  notes: string
}

export type TrainingDraftField = keyof TrainingDraft
export type TrainingDraftErrors = Partial<Record<TrainingDraftField, string>>
export type TrainingDraftResult = { ok: true; training: Training } | { ok: false; errors: TrainingDraftErrors }

export function draftFromTraining(training: Training): TrainingDraft {
  return {
    title: training.title,
    department: training.department,
    trainer: training.trainer,
    date: training.date,
    start_time: training.start_time,
    end_time: training.end_time,
    location: training.location ?? '',
    capacity: training.capacity === undefined ? '' : String(training.capacity),
    attendees: training.attendees.join('\n'),
    mandatory: training.mandatory,
    status: training.status,
    notes: training.notes ?? '',
  }
}

/** A blank form on one day: 10:00 to 11:00, planned. */
export function newTrainingDraft(date: string, department: Department = 'All'): TrainingDraft {
  return {
    title: '',
    department,
    trainer: '',
    date,
    start_time: '10:00',
    end_time: '11:00',
    location: '',
    capacity: '',
    attendees: '',
    mandatory: false,
    status: 'planned',
    notes: '',
  }
}

/** A copy of a session as a new, planned one (Duplicate). The caller gives it a new id. */
export function duplicateDraft(training: Training): TrainingDraft {
  return { ...draftFromTraining(training), status: 'planned' }
}

function optionalText(value: string): string | undefined {
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

/** Names from the text area: one per line, trimmed, blanks and repeats dropped. */
export function parseAttendees(text: string): string[] {
  const names = text.split('\n').map((name) => name.trim()).filter((name) => name !== '')
  return [...new Set(names)]
}

/**
 * Builds the session from the form and validates it. `base` holds what the form
 * doesn't show: the id, and for an existing session its other fields.
 */
export function trainingFromDraft(
  draft: TrainingDraft,
  base: { id: string } & Partial<Training>,
): TrainingDraftResult {
  const capacity = draft.capacity.trim()
  const candidate = {
    ...base,
    title: draft.title,
    department: draft.department,
    trainer: draft.trainer,
    date: draft.date,
    start_time: draft.start_time,
    end_time: draft.end_time,
    location: optionalText(draft.location),
    capacity: capacity === '' ? undefined : Number(capacity),
    attendees: parseAttendees(draft.attendees),
    mandatory: draft.mandatory,
    status: draft.status,
    notes: optionalText(draft.notes),
  }
  const result = TrainingSchema.safeParse(candidate)
  if (result.success) return { ok: true, training: result.data }

  const errors: TrainingDraftErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (typeof field === 'string' && field in draft) {
      errors[field as TrainingDraftField] ??= issue.message
    }
  }
  if (errors.capacity) errors.capacity = 'Enter a whole number, 1 or more'
  if (errors.end_time === 'end_time must be after start_time') errors.end_time = 'End must be after the start'
  return { ok: false, errors }
}
```

**g. `src/domain/trainingForm.test.ts`** (full file)
```ts
import { describe, expect, it } from 'vitest'
import {
  draftFromTraining,
  duplicateDraft,
  newTrainingDraft,
  parseAttendees,
  trainingFromDraft,
  type TrainingDraftResult,
} from './trainingForm'
import type { Training } from './types'

const SESSION: Training = {
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  title: 'Sample: Allergen refresher',
  department: 'FOH',
  trainer: 'Sample Trainer',
  date: '2027-03-08',
  start_time: '10:00',
  end_time: '11:30',
  location: 'Upstairs bar',
  capacity: 12,
  attendees: ['Sample Person A', 'Sample Person B'],
  mandatory: true,
  status: 'confirmed',
  notes: 'Bring the allergen folder',
  created_by: 'Sample Person',
}

const DRAFT = draftFromTraining(SESSION)

function errorsOf(result: TrainingDraftResult) {
  return result.ok ? {} : result.errors
}

describe('draftFromTraining and trainingFromDraft', () => {
  it('round-trips a session with every field set', () => {
    expect(DRAFT.attendees).toBe('Sample Person A\nSample Person B')
    expect(trainingFromDraft(DRAFT, SESSION)).toEqual({ ok: true, training: SESSION })
  })

  it('turns blanks into "not set" and keeps fields the form does not show', () => {
    const result = trainingFromDraft({ ...DRAFT, location: ' ', capacity: '', notes: '' }, { id: SESSION.id, created_by: 'Sample Person' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.training.location).toBeUndefined()
    expect(result.training.capacity).toBeUndefined()
    expect(result.training.notes).toBeUndefined()
    expect(result.training.created_by).toBe('Sample Person')
  })
})

describe('trainingFromDraft errors', () => {
  it('asks for a title and a trainer', () => {
    expect(errorsOf(trainingFromDraft({ ...DRAFT, title: ' ', trainer: '' }, SESSION))).toEqual({
      title: 'Required',
      trainer: 'Required',
    })
  })

  it('wants the end after the start', () => {
    expect(errorsOf(trainingFromDraft({ ...DRAFT, end_time: '10:00' }, SESSION))).toEqual({
      end_time: 'End must be after the start',
    })
  })

  it('wants a whole capacity of 1 or more', () => {
    for (const capacity of ['0', '2.5', 'abc']) {
      expect(errorsOf(trainingFromDraft({ ...DRAFT, capacity }, SESSION))).toEqual({
        capacity: 'Enter a whole number, 1 or more',
      })
    }
  })

  it('wants a time in each time field', () => {
    expect(errorsOf(trainingFromDraft({ ...DRAFT, start_time: '' }, SESSION))).toEqual({
      start_time: 'Must be a time in HH:mm format',
    })
  })
})

describe('parseAttendees', () => {
  it('keeps one trimmed name per line, without blanks or repeats', () => {
    expect(parseAttendees(' Ann \n\nBo\nAnn\n')).toEqual(['Ann', 'Bo'])
    expect(parseAttendees('')).toEqual([])
  })
})

describe('new and duplicate drafts', () => {
  it('starts a new session at 10:00 to 11:00, planned, for All', () => {
    expect(newTrainingDraft('2027-03-10')).toEqual({
      title: '',
      department: 'All',
      trainer: '',
      date: '2027-03-10',
      start_time: '10:00',
      end_time: '11:00',
      location: '',
      capacity: '',
      attendees: '',
      mandatory: false,
      status: 'planned',
      notes: '',
    })
    expect(newTrainingDraft('2027-03-10', 'Bar').department).toBe('Bar')
  })

  it('duplicates a session as a planned copy', () => {
    expect(duplicateDraft(SESSION)).toEqual({ ...DRAFT, status: 'planned' })
  })
})
```

Check: `npm run check` → baseline + **25** tests. Commit: `Phase 5T: training clashes, quiet days, hours and the training form`.

### 2. View state, app bar, month header

**a. `src/views/viewState.ts`**
- `export const VIEWS = ['year', 'month', 'week', 'training', 'dashboard'] as const`
- `ViewState` gains:
  ```ts
  /** The Training view's department filter; null means every department. */
  department: Department | null
  ```
  `DEFAULT_VIEW_STATE.department` is `null`.
- Parsing: `department` is `params.get('dept')` when it is one of `DEPARTMENTS`, otherwise `null`. `URLSearchParams` already turns `Rock+Shop` and `Rock%20Shop` into `Rock Shop`.
- Serializing, after `week` and before the filters:
  `if (state.department !== null) parts.push(`dept=${encodeURIComponent(state.department)}`)`
- The Training view uses `state.month`, like the Month view. The existing rule "the Week view's week wins; in every other view the month wins" already covers it, and so does `contextDate`.
- Tests in `viewState.test.ts`:
  - `parseViewState('?view=training&month=6&dept=Rock%20Shop')` gives `view` `'training'`, `month` `5` and `department` `'Rock Shop'`, and it serializes back to `view=training&month=6&dept=Rock%20Shop`;
  - `dept=Rock+Shop` gives `'Rock Shop'`;
  - `dept=Kitchen` gives `null`;
  - the default state serializes to `''`, so `department: null` adds nothing.

**b. `src/components/AppBar.tsx`.** Add `{ view: 'training', label: 'Training' }` to `VIEW_BUTTONS` between Week and Dashboard.

**c. `src/components/MonthNav.tsx`** (new). Move the whole header `<div className="flex flex-wrap items-center gap-3">` of `MonthView` into it unchanged: the `<h1>`, Previous, Next and the Month `<select>`. Export it as:
```tsx
interface MonthNavProps {
  /** The h1 text, e.g. "June 2027". */
  title: string
  /** 0-based month of 2027. */
  month: number
  onMonthChange: (month: number) => void
}
```
`MonthView` renders `<MonthNav title={title} month={month} onMonthChange={onMonthChange} />` in its place. `MonthView.test.tsx` must pass **unchanged**.

Check, then commit: `Phase 5T: training view state, app bar and month header`.

### 3. Drag data, training chip, training drawer

**a. `src/components/dragDrop.ts`**
- `DragData` gains a third member: `| { kind: 'training'; trainingId: string }`.
- `DropData` gains:
  ```ts
  /** Set by the Training planner's cells: dropping there also sets the department. */
  department?: Department
  ```
- Add:
  ```ts
  /** Drop target id of one planner cell. */
  export function slotDropId(department: Department, iso: string): string {
    return `slot:${department}:${iso}`
  }
  ```

**b. `src/components/CalendarDnd.tsx`**
- New props:
  ```ts
  /** Live trainings, to find the dragged one. */
  trainings: Training[]
  /** `department` is set only when the session was dropped on a planner cell. */
  onMoveTraining: (training: Training, toIso: string, department: Department | undefined) => void
  ```
- In `handleDragEnd`, right after the `future` branch:
  ```ts
  if (data.kind === 'training') {
    const training = trainings.find((candidate) => candidate.id === data.trainingId)
    if (training) onMoveTraining(training, drop.iso, drop.department)
    return
  }
  ```
- In the `DragOverlay`, add `draggedTraining` (found like `dragged`, for `active?.kind === 'training'`). Render it as:
  `<div className="w-max max-w-64 truncate rounded-sm bg-training px-1 text-xs text-ink">{`${t.start_time} ${t.title}`}</div>`

**c. `src/components/TrainingChip.tsx`** (new). One session as a click-or-drag button, used by the Month view, the Week view and the planner.
```tsx
interface TrainingChipProps {
  training: Training
  clash: ClashLevel | undefined
  /** Visible text, e.g. "10:00 Sample: Allergen refresher". */
  label: string
  onOpen: (id: string) => void
}
```
- `useDraggable({ id: `training:${training.id}`, data })` with `data: DragData = { kind: 'training', trainingId: training.id }`. Spread `listeners` only.
- The **description** (button name, `title` tooltip and `sr-only` text) is `trainingDescription(training)`, followed by:
  - `, clash: ${IMPACT_LABEL[clash]} day` when there is a clash;
  - `, done` or `, cancelled` for those statuses.

  Example: `Sample: Management briefing, Management, 09:00 to 10:00, 12 June, clash: Peak day`.
- It renders a `<button type="button">` with `ref={setNodeRef}`, `{...listeners}`, `title={description}` and `onClick={() => onOpen(training.id)}`. Inside, the visible `<span aria-hidden="true">` holds `! {label}` on a clash and `{label}` otherwise, and the `<span className="sr-only">` holds the description.
- Classes: `block w-full min-w-0 cursor-grab truncate rounded-sm px-1 text-left text-xs text-ink focus-visible:outline-2 focus-visible:outline-gold`, plus:
  - `bg-alert` on a clash, `bg-training` otherwise;
  - `line-through opacity-60` when cancelled;
  - `opacity-50` while dragging.

**d. `src/components/TrainingDrawer.tsx`** (new). Mirror `EventDrawer`.

Props:
```tsx
interface TrainingDrawerProps {
  heading: string                     // 'Edit training' or 'New training'
  initial: TrainingDraft
  base: { id: string } & Partial<Training>
  /** Every live event (unfiltered), for the clash warning. */
  events: CalendarEvent[]
  /** Live trainings, for the quiet-day suggestions. */
  trainings: Training[]
  onSave: (training: Training) => void
  onDelete?: () => void
  onClose: () => void
}
```
Controls get ids `training-${field}`, plus `aria-invalid` and `aria-describedby` like `EventDrawer`'s `control()`. Labels, in order:
- **Title**: text.
- **Department**: select of `DEPARTMENTS`.
- **Trainer**: text.
- A 3-column grid of **Date** (`type="date"`, `min`/`max` 2027), **Start** (`type="time"`) and **End** (`type="time"`).
- **Location**: text.
- **Capacity**: `type="number"`, `min={1}`, `step={1}`.
- **Attendees**: textarea, 4 rows, hint `One name per line.`
- **Mandatory**: a checkbox. Render it as `<label className="flex items-center gap-2 text-sm"><input id="training-mandatory" type="checkbox" … />Mandatory</label>`, not through `FormField`.
- **Status**: select of `TRAINING_STATUSES` with `TRAINING_STATUS_LABEL`.
- **Notes**: textarea, 3 rows.

The error summary works like the events one: `<p role="alert">Check {labels}.</p>`, with the labels in the field order above.

**Clash panel**, right after the Date/Start/End grid:
- Always render `<div role="status">`, so screen readers hear it change.
- Inside it, only when `isIsoDate(draft.date)`, the status is Planned or Confirmed, and `clashOnDay(events, draft.date)` gives a `clash`:
  - a box `border border-alert p-2 text-sm`;
  - `<p className="text-alert">{`${IMPACT_LABEL[clash]} day (${titles}). Staff will be busy.`}</p>`. Here `titles` is the first two titles of `eventsOnDay(events, draft.date)` without placeholders, joined with `, `. Example: `Peak day (Sample: Arena concert). Staff will be busy.`
  - then `suggestQuietDays(events, trainings.filter((t) => t.id !== base.id), draft.date)`:
    - when it isn't empty: `<p>Quieter days nearby:</p>` and one `BUTTON`-styled `<button type="button">` per day. Its text is `formatDayShort(day.date)` (e.g. `Thu 10 Jun`); clicking sets `date` to that day;
    - when it is empty: `<p>No quieter day within a week either side.</p>`.

Buttons: **Save** (submit), **Cancel**, **Delete** (only with `onDelete`), exactly like `EventDrawer`.

**e. `src/components/TrainingDrawer.test.tsx`.** Use `loadData('sample')`: its events and trainings, and the "Sample: Management briefing" session (12 June, Management, confirmed). Test that:
- it opens as dialog `Edit training` with Title focused;
- the status region says `Peak day (Sample: Arena concert). Staff will be busy.` and offers the buttons `Thu 10 Jun`, `Wed 9 Jun` and `Tue 15 Jun`, in that order;
- clicking `Thu 10 Jun` sets the Date to `2027-06-10`, and the warning text is gone;
- setting Status to Cancelled hides the warning;
- Save sends the edited session, e.g. a new title;
- a blank Title and Trainer show `Check Title, Trainer.` and don't save;
- there is no Delete for a new session.

Check, then commit: `Phase 5T: training drag data, chip and drawer`.

### 4. Views and App

**a. `src/views/TrainingView.tsx`** (new)
```tsx
interface TrainingViewProps {
  /** 0-based month of 2027. */
  month: number
  /** Every live event (unfiltered): the busy strip uses them. */
  events: CalendarEvent[]
  trainings: Training[]
  clashes: ReadonlyMap<string, ClashLevel>
  department: Department | null
  onMonthChange: (month: number) => void
  onDepartmentChange: (department: Department | null) => void
  onOpenTraining: (id: string) => void
  onAddTraining: (iso: string, department: Department | undefined) => void
  onDuplicateTraining: (id: string) => void
}
```
Layout, top to bottom, inside `<section className="flex flex-col gap-4">`:
1. `<MonthNav title={`Training · ${MONTH_NAMES[month]} 2027`} … />`
2. A row with:
   - an **Add training** button (`PRIMARY_BUTTON`) calling `onAddTraining(firstOfMonth(month), department ?? undefined)`;
   - a `<fieldset>` with legend `Department`: a chip `Every department` (pressed when `department === null`) and one chip per `DEPARTMENTS` value. They are `aria-pressed` buttons styled like the FilterBar chips (`border-gold bg-gold/15 text-gold` when on, `border-line text-bone/70` when off).
3. **The planner**: a `<table>` inside `<div className="overflow-x-auto">`.
   - Caption (`sr-only`): `Training planner, {Month} 2027`.
   - **Header row**: an empty corner `<th>`, then one `<th scope="col">` per day of the month. It shows the day number over the weekday initial (`M T W T F S S`), with `aria-label={formatDayLong(iso)}` and `bg-weekend` on Saturday and Sunday.
   - **First body row, the busy strip**: `<th scope="row">Busy</th>`, then per day a `<td>` holding a `h-2` bar with `IMPACT_HEAT[impact]` when `dayImpact(events, iso)` has a level. Add `<span className="sr-only">` with `IMPACT_LABEL[impact]` (nothing on quiet days).
   - **Then one row per department**: every department when `department` is null, otherwise that department and `All`.
     - Row header: `<th scope="row">` with the department name.
     - Each day cell is a **drop target**: `useDroppable({ id: slotDropId(dept, iso), data: { iso, department: dept } })`, with `data-day={iso}` and `data-department={dept}`. It shows the gold outline (`outline-2 -outline-offset-2 outline-gold`) while something is over it.
     - Each cell holds a `<TrainingChip label={training.start_time} …/>` for every session of that department on that day, sorted by start time (`trainingsOnDay`).
     - Cells are at least `min-w-12`; weekend cells get `bg-weekend`.
   - A cell component must live in its own function, because hooks can't run in a loop. Call it `PlannerCell`, the way MonthView has `MonthDayCell`.
4. **The list**: `<h2>Sessions</h2>` and a `<table>` of the month's sessions, filtered like the planner and sorted by date and start time.
   - Columns: Date (`formatDayShort`), Time (`10:00 to 11:30`), Title, Department, Trainer, Attendees (`{n}`, or `{n} / {capacity}` when there is a capacity), Mandatory (`Yes` or empty), Status (`TRAINING_STATUS_LABEL`), Clash (`Peak day` or `High day` in `text-alert`, else empty), and the actions.
   - Actions: an **Edit** button (`aria-label={`Edit ${title}, ${formatDayLong(date)}`}`) and a **Duplicate** button (`aria-label={`Duplicate ${title}, ${formatDayLong(date)}`}`).
   - When the month has none: `<p>No training in {Month} 2027.</p>` instead of the table.

**b. `src/views/TrainingView.test.tsx`.** Use sample data, June. Test that:
- the `<h1>` is `Training · June 2027`;
- the planner chip named `Sample: Management briefing, Management, 09:00 to 10:00, 12 June, clash: Peak day` exists, and clicking it calls `onOpenTraining` with its id;
- in the busy row (`within(screen.getByRole('row', { name: /^Busy/ }))`), `Peak` shows 3 times (12 to 14 June) and `Low` once (7 June);
- clicking `Bar` calls `onDepartmentChange('Bar')`;
- with `department="Bar"`, the planner has the rows Busy, Bar and All only;
- `Duplicate Sample: Management briefing, Saturday 12 June` calls `onDuplicateTraining` with its id;
- `Add training` calls `onAddTraining('2027-06-01', undefined)`;
- February shows `No training in February 2027.`

**c. `src/views/MonthView.tsx` and `WeekView.tsx`.** New props `clashes: ReadonlyMap<string, ClashLevel>` and `onOpenTraining: (id: string) => void`.
- **Month view**: each training `<li>` becomes `<li key={training.id} className="min-w-0">`, holding a `TrainingChip` with label `${start_time} ${title}` (the visible text stays the same).
- **Week view**: each training `<p>` becomes a `TrainingChip` with label `${start_time} to ${end_time} · ${title} · ${department}` (the visible text stays the same).
- Both day cells already are drop targets (`DropData` without `department`), so a session dropped there keeps its department.
- Update the tests' default props.
- Add one test each: a clashing session (pass `clashes` with its id → `'peak'`) shows `! ` in its visible text and `clash: Peak day` in its name, and clicking it calls `onOpenTraining`.

**d. The poster.**
- `YearPoster`, `MonthRow` and `TrainingBand` gain `clashes: ReadonlyMap<string, ClashLevel>` and pass it down.
- `TrainingBand`:
  - a day with **any** clashing session gets `bg-alert` instead of `bg-training`;
  - in the description (tooltip and `sr-only`), each clashing session's part gets `, clash: {Peak|High} day` after `trainingDescription`;
  - everything else stays exactly the same.
- `Legend`: in the Training group, after "Session", add `<LegendItem label="Clash" swatch={<span className="block h-poster-lane w-poster-band rounded-sm bg-alert" />} />`.
- `YearPoster.test.tsx`: pass `clashes={new Map()}`. Add a test that, with the sample `trainingClashes`, the list `Training, June 2027` contains `clash: Peak day`.

**e. `src/views/Dashboard.tsx`.** New props `trainings: Training[]` (live) and `clashes: ReadonlyMap<string, ClashLevel>`. Add two sections after "Opportunities", with the same `SECTION_HEADING` style:
- `<h2>Training hours by department</h2>`: a `<table>` with the columns Department, Sessions and Hours, one row per `departmentHours(trainings)` entry. Hours show up to one decimal: `1.5`, `3`.
- `<h2>Training on busy days</h2>`: an `<ol>` of `clashingTrainings(trainings, clashes)`. Each item reads `{formatDayShort(date)} · {start} to {end} · {title} · {department} · {Peak|High} day` (the last part in `text-alert`), with an **Edit** button (`aria-label={`Edit ${title}, ${formatDayLong(date)}`}`) calling `onOpenTraining(id)`. With no clashes: `<p>No training on High or Peak days.</p>`.
- `onOpenTraining` is a new prop.
- Tests:
  - the sample hours table has the row `FOH`, `2`, `3`;
  - the sample busy-day list has `Sat 12 Jun · 09:00 to 10:00 · Sample: Management briefing · Management · Peak day`;
  - with an empty `clashes`, the empty text shows.

**f. `src/App.tsx`**
- `const clashes = useMemo(() => trainingClashes(events, trainings), [events, trainings])`, using the **live, unfiltered** `events`.
- `commit` takes an optional notice: `const commit = (change: Change, notice = change.label) => { dispatch(…); setNotice(notice) }`.
- Training drawer state, next to the event drawer state:
  ```ts
  type TrainingDrawerState = { mode: 'edit'; training: Training } | { mode: 'new'; id: string; draft: TrainingDraft }
  ```
- A local helper that adds the clash to a notice:
  ```ts
  const withClash = (label: string, training: Training) => {
    const clash = trainingClash(events, training)
    return clash ? `${label} · Clash: ${IMPACT_LABEL[clash]} day` : label
  }
  ```
- Handlers:
  - `openTraining(id)`
  - `openNewTraining(iso, department)`: `newTrainingDraft(iso, department)` with `newId()`
  - `duplicateTraining(id)`: `duplicateDraft(training)` with `newId()`, heading `New training`
  - `handleMoveTraining(training, toIso, department)`: if `moveTraining` is ok, `commit(result.change, withClash(result.change.label, result.moved))`; for `outside-2027`, the notice `{title} can't move outside 2027`
  - `handleSaveTraining(saved)`: the edit or add change, with `withClash`
  - `handleDeleteTraining()`: `deleteTrainingChange(training, nowIso())`
- The Ctrl/Cmd+Z effect returns early while **either** drawer is open.
- Pass the new props:
  - `CalendarDnd` gets `trainings` and `onMoveTraining`;
  - `YearPoster`, `MonthView` and `WeekView` get `clashes` (and the views `onOpenTraining`);
  - `Dashboard` gets `trainings`, `clashes` and `onOpenTraining`.
- Render `TrainingView` for `state.view === 'training'` with:
  - `events={events}` (unfiltered) and `trainings={trainings}`;
  - `department={state.department}`;
  - `onDepartmentChange` sets `department`;
  - `onMonthChange` uses `changeMonth`.
- Render `TrainingDrawer` with `key`, heading `Edit training` or `New training`, `events={events}` and `trainings={trainings}`.
- `App.test.tsx`: add a `describe('App training')` that starts at `/?sample&view=training&month=6`:
  1. Click the planner chip of the briefing, then `Thu 10 Jun`, then Save. The notice reads `Edited Sample: Management briefing`, and the chip's name no longer has `clash`. `Ctrl+Z` gives `Undone: Edited Sample: Management briefing`.
  2. Click Add training, type a title and a trainer, and Save. The list has the new session on `Tue 1 Jun`.
  3. Duplicate the briefing. The dialog `New training` has Title `Sample: Management briefing` and Status `Planned`.

Check, then commit: `Phase 5T: training view, chips, clash marks and dashboard`.

### 5. End-to-end tests, snapshot, checks
**`e2e/training.spec.ts`** (new):
- Use `test.use({ viewport: { width: 1600, height: 1200 } })`.
- Copy the `watchProblems`, `drag` and `centre` helpers from `e2e/editing.spec.ts` **unchanged**, including the 100 ms wait after the drop.

Tests, each ending with `expect(problems).toEqual([])`:
1. **Planner drag.** On `/?sample&view=training&month=6`, drag the briefing chip from `[data-department="Management"][data-day="2027-06-12"]` to `[data-department="Management"][data-day="2027-06-10"]`. The notice is `Moved Sample: Management briefing to Thursday 10 June`, and that cell holds a chip whose name has no `clash`.
2. **Planner drag to another row.** Same page, drag it to `[data-department="Bar"][data-day="2027-06-15"]`. The notice is `Moved Sample: Management briefing to Tuesday 15 June, Bar`.
3. **Month drag onto a clash.** On `/?sample&view=month&month=6`, drag the 12 June training chip to 13 June, a Peak day. The notice ends with `· Clash: Peak day`. `Ctrl+Z` puts it back on 12 June.
4. **The drawer's suggestion.** On `/?sample&view=training&month=6`, click the briefing chip. The dialog `Edit training` shows `Peak day (Sample: Arena concert). Staff will be busy.` Click `Thu 10 Jun`: the Date field holds `2027-06-10`.
5. **Poster and dashboard.** `/?sample` has the text `clash: Peak day` in the list `Training, June 2027`. `/?sample&view=dashboard` shows `Training on busy days` with the briefing.

**Snapshot (once).** The poster changes on purpose: the 12 June tick turns `alert`, and the legend gains "Clash". Run:
```bash
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npx playwright test e2e/poster.spec.ts --update-snapshots
```
Then open the new PNG and check that only those two things changed. If anything else moved, fix the cause and regenerate. Commit the PNG.

Run, all green:
```bash
npm run check
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:e2e
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npx playwright test e2e/training.spec.ts --repeat-each=5 --trace off   # 25 passed
TZ=America/Los_Angeles npx vitest run
TZ=Pacific/Auckland npx vitest run
grep -rn "#[0-9a-fA-F]\{3,6\}" src --include=*.tsx      # must print nothing
grep -rnE "new Date\(['\"\`]" src                       # must print nothing
grep -rn "new Date()" src --exclude=clock.ts            # must print nothing
grep -rn "randomUUID" src --exclude=clock.ts            # must print nothing
```
Commit: `Phase 5T: end-to-end training tests and poster snapshot`.

### 6. Screenshots for the user
With `npm run preview` running, a short Playwright script (not committed; deviceScaleFactor 2, viewport 1600×1200) saves into `screenshots/phase-5t/`:
- `training-view.png`: `/?sample&view=training&month=6`, full page.
- `training-drawer-clash.png`: the same page with the briefing open (the clash warning and suggestions).
- `month-clash.png`: `/?sample&view=month&month=6`, full page.
- `dashboard-training.png`: `/?sample&view=dashboard`, the two new sections (scroll to them, or take the full page).
- `poster-june.png`: `/?sample` at viewport 1920×1400, a clip of the June row and the legend.

Send all five. Ask about the planner layout, the clash colour and wording, and whether the quiet-day ranking suits how the team plans training.

### 7. Finish
Tick Phase 5T in `docs/ROADMAP.md`, commit `Phase 5T: training module`, push, and check CI as in Phase 5:
- if only the poster snapshot fails in CI, and the diff is anti-aliasing on text edges, you may raise `maxDiffPixelRatio` to at most `0.03` and say so;
- never skip a test or delete the baseline.

## Done when (all must be true)
- [ ] Step 0 sync done, and Phase 5 is present
- [ ] `npm run check` passes with 0 lint warnings
- [ ] `npm run test:e2e` passes, including `training.spec.ts` (5 repeats in a row) and the regenerated poster snapshot
- [ ] Unit tests pass under `TZ=America/Los_Angeles` and `TZ=Pacific/Auckland`
- [ ] The four greps print nothing
- [ ] No new dependencies, and no files changed outside the table above
- [ ] A clash shows in the planner, the Month and Week views, the poster band, the drawer and the Dashboard, and a filter never hides one
- [ ] CI is green on the pushed commit
- [ ] Five screenshots sent to the user

## Report (end of chat)
1. What was done: a short bullet list.
2. The last 15 lines of `npm run check`, and the e2e summary line.
3. Screenshots sent, and the user's feedback.
4. **Questions for Opus**: deviations and why, any `maxDiffPixelRatio` change, and anything about the planner that felt cramped (31 day columns).
5. Tick the box in `docs/ROADMAP.md`, commit and push.
6. Final line. Put **your own branch name** where it says `<your branch>`:
   **"Next: switch to Opus 5.5 / xhigh, open a new chat, paste: `Review Phases 5 and 5T per docs/ROADMAP.md (R5), run /code-review, then write docs/handoffs/phase-5V.md. If docs/handoffs/phase-5T.md is missing, first run: git fetch origin <your branch> && git merge --ff-only FETCH_HEAD`"**
