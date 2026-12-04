# HRC Dublin 2027 Business Calendar

Internal 2027 business calendar for Hard Rock Cafe Dublin (Temple Bar). It shows events that move sales: concerts, sport, festivals, holidays, conferences, cruise calls and tourism peaks. It also shows empty "opportunity" gaps for our own events, and staff training.

The main view is a black-and-gold **year poster** that prints at **A1**. Month, Week and Dashboard views are one click away. The team edits by drag and drop, and data is shared via Supabase. Hosting is Netlify.

Full plan and phase status: `docs/ROADMAP.md`. The current task is always a handoff file in `docs/handoffs/`.

## Stack
Node 22 (`.nvmrc`), Vite, React 18, TypeScript (strict), Tailwind CSS (tokens in `src/theme/tokens.css`), @dnd-kit, date-fns, zod, @supabase/supabase-js, Vitest + Testing Library, Playwright.

## Commands
- `npm run dev`: local dev server
- `npm run check`: typecheck + lint + unit tests + build. **Must pass before every commit.**
- `npm run test` / `npm run test:e2e`: unit / Playwright tests
- `npm run preview`: serve the production build locally

## Rules (all chats, all models)
1. **Stay inside your handoff.** Do only what `docs/handoffs/phase-N.md` lists. Don't redesign architecture, add dependencies or touch out-of-scope files. If you think something must change, stop and write it under "Questions for Opus" in your report.
2. **`npm run check` must be green before every commit.** Never skip, disable or weaken a test or lint rule to get green.
3. **Never invent event data.** Every confirmed event needs a `source_url`. The only exceptions are our own `hrc_promo` events and `private_event` bookings, which the team confirms itself (the schema enforces this). If you can't verify an event, give it `status: "tbc"` with a note. Dates you couldn't verify must not appear as confirmed.
4. **Never deploy.** No `netlify deploy`, no site creation and no Netlify builds unless the user's own message in that chat says "publish". Netlify credits are limited.
5. **Design tokens only.** Use the colours, fonts and spacing from `src/theme/tokens.css` and the Tailwind theme. No raw hex values in components. Every new text colour must pass `e2e/contrast.spec.ts` (WCAG AA) in black and gold and in white mode.
6. **Brand assets** live in `public/brand/` and come from the user only. Never download, recreate or redraw the Hard Rock logo. The one exception: when the user asks, you may machine-trace or upscale *their* file with the `logo-vectorize` skill (`.claude/skills/logo-vectorize/`). Never hand-edit the result or add shapes. `public/brand/hrc-dublin-logo.svg` is such a trace of the 476 px PNG, and it lacks the ® mark. Replace it with an official vector file as soon as the user supplies one.
7. **Validate data with zod** at every boundary: JSON files and Supabase rows. Bad rows are skipped and shown in a warning; they never crash the UI.
8. **Secrets** (Supabase keys, the shared password) never go in the repo. Use `.env.local` (gitignored); `.env.example` lists the variable names.
9. **Finish every chat** by:
   - committing and pushing to the session's branch,
   - updating the status checkbox in `docs/ROADMAP.md`,
   - writing the report described in your handoff, ending with "Next: switch to <model/effort>, open a new chat, paste: …".

## Layout
```
src/domain/     types, zod schemas, pure date/impact/gap logic (unit-tested)
src/theme/      tokens.css (both palettes, the `light` variant), theme.ts (white mode), fonts
src/components/ UI components
src/views/      YearPoster, MonthView, WeekView, DayView, TrainingView, Dashboard
src/data/       loadData.ts (sample data); remote.ts + remoteSync.ts (Supabase); clock.ts
data/           events-2027.json (researched, sourced; imported into Supabase, not bundled); sample-*.json (fake, for tests and ?sample)
public/brand/   logo files supplied by the user
e2e/            Playwright tests + visual snapshots
scripts/        poster.ts: `npm run poster`, the A1 poster PDF (Phase 7)
docs/           ROADMAP.md, handoffs/, research/
supabase/       migrations (setup: docs/supabase-setup.md)
```

## Domain cheat-sheet
- The event type is `CalendarEvent` (never `Event`, which is the DOM's). Parse data only through `parseEvents` / `parseTrainings`.
- Only `src/data/clock.ts` reads the clock (`new Date()`) or makes ids (`crypto.randomUUID()`). Everything else takes them as arguments.
- Impact: `low | medium | high | peak`, shown as increasing gold intensity.
- Status: `confirmed | tbc | placeholder`. A placeholder is a future-event slot.
- `short_title` (optional, max 12 characters) is the label on the poster bar; the full `title` stays in tooltips and screen-reader text.
- `/` shows the shared calendar (Supabase, behind the team login); `/?sample` shows the sample data, edited in the tab only; `/?backup` opens a backup file in the tab (for the A1 poster). Tests and visual snapshots always use sample data.
- Supabase rows are read only through `src/data/remote.ts` (zod-validated, bad rows skipped with a warning). Row-level security lives in `supabase/migrations/`; its tests run on PGlite (`src/data/database.test.ts`).
- **Training is a core feature with its own entity** (`trainings`: department, trainer, date/time, attendees, mandatory, status) and its own view. Training on High/Peak days must show a clash warning.
- Categories: Concert, Sport, Festival, Holiday, Conference, Cruise, Tourism Peak, HRC Promo, Private Event. (Training is separate, see above.)
- A1 landscape = 841 × 594 mm. CSS has no `A1` page keyword, so `@page` gives it in mm. The A1 print keeps black and gold; A4 and A3 prints are light.
