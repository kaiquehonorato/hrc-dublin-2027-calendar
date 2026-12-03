# Phase 2: Design system + static year poster

**Model:** Haiku 5.5, effort high
**Opening line to paste in a new chat:** `Read docs/handoffs/phase-2.md and execute it exactly.`

## Goal
The app opens on the black-and-gold **2027 year poster**, drawn from validated sample data. It has 12 month rows aligned by weekday, events as gold bars whose intensity shows impact, a training band, a legend and a data-warning banner. The brand fonts are chosen. Layout logic is pure and unit-tested. A visual snapshot test guards the design. The user gets screenshots to approve.

The poster is **static**: no clicking, editing, dragging or view switching yet.

## Read first
- `CLAUDE.md`: rules. Follow them all. Rule 3 matters here: sample data must be obviously fake.
- `docs/ROADMAP.md`: "Data model" and "Safety net".
- `src/domain/schemas.ts`, `src/domain/types.ts`: the domain type is **`CalendarEvent`** (not `Event`). `parseEvents` / `parseTrainings` never throw. They drop `null` fields and report bad rows and repeated ids in `errors`.
- `src/theme/tokens.css`: the existing colour tokens.

## Scope (do exactly this)
1. Brand fonts, self-hosted: Oswald (display) and Inter (text).
2. Poster tokens (sizes in container units) and a small `poster.css`.
3. Pure, tested domain logic: impact ranking, weekday-aligned columns, lane layout of event bars, and the impact of each day.
4. Sample data (events + trainings) as JSON in `data/`, loaded through the zod parsers.
5. Components: `YearPoster` view, poster header, month row, event bar, training band, legend and data-warning banner.
6. `App.tsx` shows the warning banner and the poster.
7. Unit, component and e2e tests, plus one visual snapshot.
8. Screenshots sent to the user.

## Out of scope (do NOT do)
- The view switcher and the Month / Week / Dashboard views, the gap finder and filters (Phase 4).
- Click, hover cards, the edit drawer, drag and drop and undo (Phase 5).
- Training clash warnings, the planner and the Training view (Phase 5T). The band in this phase only **shows** trainings.
- Print CSS, `@page`, PDF export and QR (Phase 7). The poster is built so it scales later; don't add print code now.
- Real event research (Phase 3), Supabase (Phase 6), any Netlify command.
- Any dependency other than the two font packages below. No icon libraries, no UI kits, no CSS-in-JS.
- Do not touch `public/brand/`, `.claude/skills/`, `netlify.toml` or the CI workflow.

If something seems needed but is listed here, stop and write it under **Questions for Opus**.

## Files to create / change
- `package.json` / `package-lock.json`: the two font packages
- `tsconfig.app.json`: add `"resolveJsonModule": true`
- `.gitignore`: add `screenshots/`
- `src/main.tsx`: import the fonts
- `src/theme/tokens.css`: fonts, weekend colour, poster size tokens
- `src/theme/poster.css` (new): poster frame and grid classes; import it from `src/index.css`
- `src/domain/impact.ts` + `impact.test.ts` (new)
- `src/domain/poster.ts` + `poster.test.ts` (new)
- `data/sample-events-2027.json`, `data/sample-trainings-2027.json` (new)
- `src/data/sampleData.ts` + `sampleData.test.ts` (new)
- `src/components/DataWarnings.tsx` + `DataWarnings.test.tsx` (new)
- `src/components/poster/PosterHeader.tsx`, `MonthRow.tsx`, `EventBar.tsx`, `TrainingBand.tsx`, `Legend.tsx` (new)
- `src/views/YearPoster.tsx` + `YearPoster.test.tsx` (new)
- `src/App.tsx`
- `e2e/poster.spec.ts` (new) + its committed snapshot folder `e2e/poster.spec.ts-snapshots/`
- `docs/ROADMAP.md`: tick Phase 2

## Design spec (the poster)
Treat this as the source of truth. If a frontend-design skill is listed in your session, load it for polish (spacing, type rhythm), but **this spec wins on any conflict**, and its rules (tokens only, no new dependencies) still apply.

**Frame.** The poster is an A1 landscape sheet: `aspect-ratio: 841 / 594`, full width of its frame. Every size inside it is in `cqw` (container-query width) units, via tokens, so the identical layout prints at A1 in Phase 7. 1 cqw = 1 % of poster width (8.41 mm at A1, about 14 px on a 1440 px screen). The frame has `min-width: 75rem` and scrolls sideways on small screens.

**Vertical stack**, inside `1.5cqw` padding:
1. Header, `6cqw` tall. The logo `/brand/hrc-dublin-logo.svg` (alt `Hard Rock Cafe Dublin`, height `5cqw`) sits left. Beside it is the `<h1>` **"2027 Business Calendar"** in the display font, gold, uppercase, wide tracking, plus the subtitle "Hard Rock Cafe Dublin · Temple Bar" in `text-bone/70`. On the right, only when the data is sample data, show a badge "SAMPLE DATA · not real events" with a gold outline.
2. Weekday header row, `1.4cqw`: an empty label cell, then `M T W T F S S` repeated across 37 columns. Weekend letters are gold, the rest bone/60.
3. 12 month rows sharing the remaining height equally (`1fr` each, `0.15cqw` gap).
4. Legend footer, `3cqw` (see Legend).

**Columns.** One label column (`3.2cqw`) + **37 day columns** (`repeat(37, minmax(0, 1fr))`). Columns are **Monday-first and weekday-aligned**: column 1 is always a Monday, so weekends form vertical stripes down the whole poster. A month starts at column `offset + 1`, where `offset` is the weekday of its 1st (Mon = 0 … Sun = 6). 2027 offsets: Jan 4, Feb 0, Mar 0, Apr 3, May 5, Jun 1, Jul 3, Aug 6, Sep 2, Oct 4, Nov 0, Dec 2. August reaches column 37.

**Month row.** The `<section aria-labelledby>` is itself the grid: `relative grid poster-columns poster-month-rows`. The rows are the day-number line `0.9cqw`, 3 event lanes of `0.95cqw` and the training band `0.5cqw`. Two overlay lists (layers B and C) repeat the same column and row template: `absolute inset-0 grid poster-columns poster-month-rows pointer-events-none`, with `pointer-events-auto` on each `<li>`, so neither overlay blocks the other's hover tooltips.
- *Label:* an `<h2>` in column 1 spanning all rows. It shows `JAN` (display font, gold) in an `aria-hidden` span, plus a visually hidden "January 2027" (`sr-only`). The section's accessible name is therefore "January 2027". The `<h2>` itself is never hidden.
- *Layer A, day cells* (direct children of the section, each `aria-hidden="true"`): one cell per day of the month, spanning all rows. Background `bg-panel`, or `bg-weekend` on Sat/Sun, with a hairline `border-line`. The day number sits top-left, `tabular-nums`, `text-bone/70`. Along the cell's top edge runs a **heat strip** `0.12cqw` tall, coloured by the day's impact (`bg-impact-*`); there is no strip when the day has no impact. Columns outside the month are empty (`ink` shows through). When events are hidden by overflow, the cell shows `+N` at the right of the day-number line.
- *Layer B, events:* `<ul aria-label="Events, January 2027">` laid over the same grid. Each bar is an `<li>` placed with inline `style={{ gridColumn, gridRow }}` (numbers only, never colours).
- *Layer C, training band:* `<ul aria-label="Training, January 2027">` on the last grid row. One steel-blue tick (`bg-training`, rounded) per day that has training; if a day has more than one, show the count inside the tick in `text-ink`. Leave out `cancelled` trainings. Each `<li>` has a visually hidden description, e.g. "Allergen refresher, FOH, 10:00 to 11:30, 8 Mar".

**Event bar** (`EventBar`): one line, `text-poster-chip`, `leading-none`, truncated with an ellipsis, `rounded-sm`, small horizontal padding.
| Impact | Fill | Text |
|---|---|---|
| low | `bg-impact-low` | `text-bone` |
| medium | `bg-impact-medium` | `text-bone` |
| high | `bg-impact-high` | `text-ink` |
| peak | `bg-impact-peak` | `text-ink` |

(Measured contrast: bone on low 11.9:1 and on medium 5.8:1; ink on high 6.7:1 and on peak 11.3:1. Don't swap these.)

| Status | Style |
|---|---|
| confirmed | Solid fill as above |
| tbc | Same fill, plus a dashed 1 px border in the text colour, and ` · TBC` after the title |
| placeholder | No fill, a dotted 1 px `border-gold` and `text-gold-soft` italic |

A bar that continues from the previous month has a square left edge, and one that continues into the next month has a square right edge (use `continuesBefore` / `continuesAfter`). Inside each bar, the visible (truncated) label is `aria-hidden`. Next to it is a visually hidden full description, e.g. "Sample: Arena concert, 12 to 14 June, peak impact, TBC", so screen readers hear it once. The same text goes in the `title` attribute for a hover tooltip.

**Legend** (footer, `text-poster-legend`):
- Impact: four swatches labelled Low, Medium, High, Peak.
- Status: three small bars labelled Confirmed, TBC and Placeholder.
- Training: a tick.
- Weekend: a swatch.
- At the far right: "Weeks start Monday · Sample data" (drop "· Sample data" when it isn't sample).

**Type.**
- Display font (Oswald): title, month labels, legend headings.
- Inter: everything else.
- Day numbers and counts use `tabular-nums`.

**Hard rules for the poster.**
- Colours only via tokens (`bg-…`, `text-…`, `border-…`); opacity modifiers like `/70` are fine. Rule 5: no raw hex in `.tsx`.
- Nothing time-dependent in render: no `new Date()` for "today" and no "generated at". The snapshot must be stable.
- Parse every ISO date with date-fns `parseISO` (local time). **Never** `new Date('2027-03-28')`: that is UTC and lands on the wrong day in other time zones.

## Steps
0. **Sync and install.** Each new chat starts from `main`, which may not have Phases 1 and R1 yet. Run:
   ```bash
   git fetch origin claude/amazing-tesla-x9bho6 && git merge --ff-only FETCH_HEAD
   ```
   It is fine if it says "Already up to date". If the merge is refused, stop and ask the user. Then run `npm ci` and `npm run check`. It must be green before you change anything.
1. **Fonts.** Run `npm i @fontsource-variable/oswald@5.3.0 @fontsource-variable/inter@5.3.0` (both OFL-1.1). In `src/main.tsx`, import `'@fontsource-variable/oswald'` and `'@fontsource-variable/inter'` before `./index.css`.
2. **Tokens.** In the `@theme` block of `src/theme/tokens.css`:
   - Replace `--font-sans` with `'Inter Variable', ui-sans-serif, system-ui, sans-serif` and add `--font-display: 'Oswald Variable', 'Arial Narrow', sans-serif`.
   - Add `--color-weekend: #1c1c1c`.
   - Add the poster size tokens (Tailwind v4 turns `--text-*` into `text-*` and `--spacing-*` into `p-*`, `h-*`, `w-*`, `gap-*` …):
     ```css
     --text-poster-title: 2.6cqw;
     --text-poster-subtitle: 1cqw;
     --text-poster-month: 1.2cqw;
     --text-poster-legend: 0.75cqw;
     --text-poster-chip: 0.64cqw;
     --text-poster-small: 0.62cqw;
     --spacing-poster-pad: 1.5cqw;
     --spacing-poster-header: 6cqw;
     --spacing-poster-logo: 5cqw;
     --spacing-poster-weekday: 1.4cqw;
     --spacing-poster-footer: 3cqw;
     --spacing-poster-label: 3.2cqw;
     --spacing-poster-gap: 0.15cqw;
     --spacing-poster-daynum: 0.9cqw;
     --spacing-poster-lane: 0.95cqw;
     --spacing-poster-band: 0.5cqw;
     --spacing-poster-heat: 0.12cqw;
     ```
3. **`src/theme/poster.css`** (import it in `src/index.css` after `tokens.css`):
   ```css
   .poster-frame { container-type: inline-size; min-width: 75rem; }
   .poster { aspect-ratio: 841 / 594; width: 100%; }
   .poster-columns { grid-template-columns: var(--spacing-poster-label) repeat(37, minmax(0, 1fr)); }
   .poster-month-rows {
     grid-template-rows: var(--spacing-poster-daynum) repeat(3, var(--spacing-poster-lane)) var(--spacing-poster-band);
   }
   ```
   `cqw` resolves against the nearest container, so `container-type` sits on `.poster-frame` (the parent), never on `.poster` itself.
4. **`src/domain/impact.ts`**:
   - `IMPACT_RANK: Record<Impact, number>` = low 1, medium 2, high 3, peak 4.
   - `maxImpact(impacts: readonly Impact[]): Impact | undefined`.
   - `compareImpactDesc(a, b)`.

   Tests: the rank order, `maxImpact([])` returns `undefined`, and `maxImpact(['low','peak','high'])` returns `'peak'`.
5. **`src/domain/poster.ts`** (pure; date-fns only; `month` is 0–11; columns are 1-based day columns 1–37, excluding the label column):
   - `POSTER_YEAR = 2027`, `POSTER_COLUMNS = 37`, `MAX_LANES = 3`.
   - `monthOffset(month)`: `getISODay(new Date(POSTER_YEAR, month, 1)) - 1`. The numeric `Date` constructor is local time, which is safe.
   - `daysInMonth(month)`: `getDaysInMonth(...)`.
   - `columnOf(isoDate): { month: number; column: number }`, via `parseISO`.
   - `isWeekendColumn(column)`: `(column - 1) % 7 >= 5`.
   - `dayImpact(events, isoDate): Impact | undefined`: the max impact of events covering that date. **Placeholders don't count**, because they are slots, not demand.
   - `layoutMonth(events, month, maxLanes = MAX_LANES): { bars: Bar[]; hiddenByDay: Map<number, number> }`. `Bar` is `{ event: CalendarEvent; startColumn: number; endColumn: number /* inclusive */; lane: number; continuesBefore: boolean; continuesAfter: boolean }`, and `hiddenByDay` is keyed by day of month.
     - Clip each event to the month, and skip events that don't touch it.
     - Order: impact rank descending, then start ascending, then longer first, then title. This way peak events win lanes.
     - Give each event the lowest lane in which it overlaps no bar already placed. Check against every bar in that lane, not just the last one.
     - If no lane below `maxLanes` is free, the event is hidden: add 1 to `hiddenByDay` for each day it covers in this month.
   - `trainingsByDay(trainings, month): Map<number, Training[]>`, leaving out `cancelled`.

   **Tests (exact values):**
   - `monthOffset`: 0 (Jan) → 4, 1 → 0, 7 (Aug) → 6.
   - `columnOf`:
     - `'2027-01-01'` → `{month:0, column:5}`
     - `'2027-08-31'` → `{month:7, column:37}`
     - `'2027-03-28'` (Irish DST change) → `{month:2, column:28}`
     - `'2027-10-31'` (DST change) → `{month:9, column:35}`
   - `isWeekendColumn`: 6 and 7 are true; 1 and 8 are false.
   - Cross-month event `2027-07-30`…`2027-08-02`:
     - July bar: columns 33–34, `continuesAfter`.
     - August bar: columns 7–8, `continuesBefore`.
   - Two non-overlapping events share lane 0.
   - Five events on one day:
     - 3 bars, and `hiddenByDay.get(day) === 2`.
     - A `peak` event is among the visible bars even when it is listed last.
   - `dayImpact` ignores a placeholder.
   - `trainingsByDay` drops a cancelled training.
6. **`tsconfig.app.json`**: add `"resolveJsonModule": true`. **`.gitignore`**: add `screenshots/`.
7. **Sample data** (this is not research, and must look fake at a glance):
   - `data/sample-events-2027.json`: about 25 events.
     - Every `title` starts with `Sample: `.
     - Venues are generic ("Sample Arena", "Sample Stadium"), never real venue names.
     - Confirmed rows use `source_url: "https://example.com/sample"`.
     - Every `notes` reads "Sample data. Replaced in Phase 3."
     - `id`s are real UUID v4s from `node -e "for (let i = 0; i < 30; i++) console.log(crypto.randomUUID())"`. Hand-typed ids such as `00000000-…-0001` are **rejected** by the schema.

     Cover every visual state:
     - all 4 impacts, all 3 statuses, all 9 categories;
     - one event on `2027-01-01` and one ending on `2027-12-31`;
     - the cross-month event `2027-07-30`…`2027-08-02`;
     - a 7-day event crossing a weekend;
     - a day with 5 overlapping events, so it shows `+2`;
     - one `holiday` with status `tbc` (confirmed holidays need a source now).
   - `data/sample-trainings-2027.json`: about 8 trainings.
     - Departments vary, and one is `cancelled`.
     - Two fall on the same day, so they show a count.
     - One falls on a peak day (no warning in this phase).
     - Trainer names are generic ("Sample Trainer").
8. **`src/data/sampleData.ts`**: import both JSON files, run `parseEvents` / `parseTrainings`, drop rows that have `deleted_at`, and export:
   ```ts
   export interface LoadedData {
     events: CalendarEvent[]
     trainings: Training[]
     errors: { source: 'events' | 'trainings'; index: number; message: string }[]
     isSample: boolean
   }
   export function loadSampleData(): LoadedData
   ```
   Tests:
   - The sample files load with **zero** errors.
   - Every event title starts with `Sample: `.
   - A row with `deleted_at` is not returned. Test this through a small exported helper that takes raw arrays, so the JSON files stay clean.
9. **`DataWarnings`** (rule 7): renders nothing when there are no errors. Otherwise it shows a `role="status"` banner above the poster (outside the poster, so print stays clean): "N rows skipped", with a `<details>` list of `source row index: message`. Style: `border-gold`, `bg-panel`, `text-bone`.
   Tests: renders nothing for `[]`, and shows "2 rows skipped" for two errors.
10. **Components.** Build the poster from the spec above:
    - `src/views/YearPoster.tsx` takes `LoadedData` minus `errors`. It is wrapped in `<div className="poster-frame">`, with `data-testid="year-poster"` on the `.poster` element.
    - `PosterHeader`, `MonthRow`, `EventBar`, `TrainingBand` and `Legend` go in `src/components/poster/`.
    - Keep components presentational: all date and lane maths comes from `src/domain/poster.ts`.
11. **`src/App.tsx`**: `<main className="min-h-dvh bg-ink p-4">` with `<DataWarnings>` and then `<YearPoster>`, fed by `loadSampleData()`. The "Coming soon" page goes away. The `<h1>` and the logo alt text now live in `PosterHeader`, so `e2e/smoke.spec.ts` must still pass **unchanged**.
12. **`YearPoster.test.tsx`** (jest-dom matchers are already registered):
    - It renders 12 regions named "January 2027" … "December 2027".
    - A known sample bar's description is present.
    - `+2` is shown.
    - The sample badge appears when `isSample` is true and is absent when it is false.
13. **`e2e/poster.spec.ts`**:
    - Collect `console` messages of type `error` and `pageerror` events, and assert there are **none**.
    - All 12 month regions are visible.
    - One known sample bar is visible by its text.
    - **Visual snapshot:** viewport `1600×1200`, `page.emulateMedia({ reducedMotion: 'reduce' })`, `await page.evaluate(() => document.fonts.ready)`, then `await expect(page.getByTestId('year-poster')).toHaveScreenshot('year-poster.png', { maxDiffPixelRatio: 0.01 })`.
    - Create the baseline with `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npx playwright test --update-snapshots`, check it by eye, and commit the `e2e/poster.spec.ts-snapshots/` folder.
14. Run `npm run check`, then `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:e2e`. Also run the unit tests in two far-apart time zones; both must pass:
    ```bash
    TZ=America/Los_Angeles npx vitest run
    ```
    ```bash
    TZ=Pacific/Auckland npx vitest run
    ```
15. **Screenshots for the user.** With `npm run preview` running, use a short Playwright script (deviceScaleFactor 2) to save into `screenshots/phase-2/` (gitignored):
    - `poster-full.png`: viewport 1920×1400, the whole poster element.
    - `poster-detail.png`: a clip of the July and August rows (the cross-month bar and the `+2` day must be visible).
    - `poster-1280.png`: viewport 1280×900, to show the sideways scroll.

    Send all three to the user with the file-sending tool. Say they show **sample data**, and ask for design feedback (fonts, gold levels, density).
16. Tick Phase 2 in `docs/ROADMAP.md`, then commit with the message `Phase 2: design system + static year poster`, and push to your session branch.
17. **CI must be green.** Check it with:
    ```bash
    gh api "repos/kaiquehonorato/hrc-dublin-2027-calendar/commits/$(git rev-parse HEAD)/check-runs" --jq '.check_runs[] | "\(.status) \(.conclusion)"'
    ```
    Re-check every minute or two until it is `completed`.
    - If **only** the visual snapshot fails, CI's Chromium build differs slightly from this sandbox's. Download the `playwright-report` artifact and look at the diff image.
      - If the diff is only anti-aliasing on text edges, you may raise `maxDiffPixelRatio` to at most `0.03`, push, and say so in the report.
      - If the diff shows real layout changes, fix the cause.
    - Never raise it above `0.03`, never skip the test, and never delete the baseline.

## Done when (all must be true)
- [ ] Step 0 sync done; `npm run check` passes with 0 lint warnings
- [ ] `npm run test:e2e` passes (smoke unchanged + poster spec + snapshot)
- [ ] Unit tests pass under `TZ=America/Los_Angeles` and `TZ=Pacific/Auckland`
- [ ] All the exact-value `poster.ts` tests from step 5 exist and pass
- [ ] Sample data loads with zero errors; every title starts with `Sample: `
- [ ] No raw hex in components: `grep -rn "#[0-9a-fA-F]\{3,6\}" src --include=*.tsx` prints nothing
- [ ] No UTC date parsing: `grep -rnE "new Date\(['\"\`]" src` prints nothing
- [ ] No console errors on the page (asserted in `e2e/poster.spec.ts`)
- [ ] The only new dependencies are `@fontsource-variable/oswald` and `@fontsource-variable/inter`
- [ ] CI is green on the pushed commit
- [ ] Three screenshots sent to the user

## Report (end of chat)
1. What was done: a short bullet list.
2. The last 15 lines of `npm run check` output, and the e2e summary line.
3. Screenshots sent (list the file names), and any feedback the user gave in this chat.
4. **Questions for Opus**: anything skipped or uncertain, any deviation from the design spec and why, and any change to `maxDiffPixelRatio`.
5. Tick the box in `docs/ROADMAP.md`, commit and push.
6. Final line:
   **"Next: switch to Opus 5.5 / xhigh, open a new chat, paste: `Review Phase 2 per docs/ROADMAP.md (R2), run /code-review, then write docs/handoffs/phase-3.md.`"**
