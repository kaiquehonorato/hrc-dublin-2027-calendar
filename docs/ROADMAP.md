# Roadmap & Status

## Status
- [x] Phase 0: Foundation docs (Opus)
- [x] Phase 1: Scaffold + safety net (Haiku/high)
- [x] R1: Review Phase 1 + write phase-2 handoff (Opus/xhigh)
- [x] Phase 2: Design system + static year poster (Haiku/high + frontend-design)
- [x] R2: Design & code review (Opus/xhigh)
- [x] Phase 3: Event research → data/events-2027.json (Sonnet recommended)
- [x] R3: Data spot-check + phase-4 handoff (Opus/xhigh)
- [x] Phase 4: Month / Week / Dashboard views, gap finder, filters, poster labels (Haiku/high)
- [x] R4: Review Phase 4 + write the phase-5 and phase-5T handoffs (Opus/xhigh)
- [x] Phase 5: Drag & drop, edit drawer, placeholders, undo (Haiku/high)
- [x] Phase 5T: Training module: Training view, planner, clash warnings (Haiku/high)
- [x] R5: Review Phases 5 and 5T + write the phase-5V handoff (Opus/xhigh)
- [x] Phase 5V: Show/hide switches, Day view, print any view (Haiku/high)
- [x] R5V: Review Phase 5V + write the phase-6 handoff (Opus/xhigh)
- [x] Phase 6: Supabase, shared password, "Who's here?", audit log (Sonnet recommended)
- [x] R6: Code + security review (Opus/xhigh)
- [x] Phase 7: A1 poster PDF, print proof, QR (Haiku/high)
- [x] Phase 8: White mode toggle + final hardening (Opus/xhigh)
- [ ] Phase 9: Netlify publish without Supabase, A1 poster with the real QR (ONLY when user says "publish") (Sonnet/high)
- [ ] Phase 10: First real Supabase test, then redeploy with it (after the user sets up Supabase; "publish" for the deploy) (Sonnet/high)
- [ ] R10: Review Phases 9 and 10 (Opus/xhigh)

---

## Decisions already made (with the user)
| Topic | Decision |
|---|---|
| Editing | Team, shared → **Supabase** (Postgres + realtime) |
| Access | **One shared password**, then a "Who's here?" name picker. Every edit is stamped with that name in an audit log. (Names are self-reported, so this is an honesty log, not security.) |
| Main view | **Year poster**. Switch to Month, Week and Dashboard from a top bar. |
| Event data | Research **anything that affects HRC or Temple Bar sales**. Confirmed events need a source URL; unconfirmed ones are marked TBC. |
| Impact | 4-level scale: Low / Medium / High / Peak. Gold intensity shows the level on the poster. |
| Brand | The user supplies the logo (white HRC roundel with gold "DUBLIN" on black, already shared in chat). It must be committed to `public/brand/` as SVG or PNG. |
| **Training** | **A core feature with its own module**: a dedicated `trainings` table, a Training view/planner, a training band on the poster, and warnings when training clashes with High/Peak days. |
| Accounts | Supabase and Netlify are hooked up later. Everything is built and tested locally first. **Netlify first, Supabase after** (user, 5 Dec 2026): Phase 9 publishes without Supabase, and Phase 10 adds it. |
| **Opportunity gap** (R3) | A run of at least N days (default 5; 3, 5 or 7 selectable) with no High or Peak event. Placeholders and our own events never count as demand; they are listed as "planned" inside the gap. Gaps are always found from **all** events, whatever the filters. Shown in the Month and Week views and on the Dashboard, not on the poster (over half of 2027 is a 5+ day quiet run while later events are unannounced). A **quiet weekend** is a Friday and Saturday with no High or Peak event. |
| **Training clash** (R4) | A clash is a **planned or confirmed** session on a day whose busy level is **High or Peak**.<ul><li>The level comes from every live event, whatever the filters. Placeholders don't count; our own events do, because a private party keeps staff busy.</li><li>It shows in orange (the `alert` token) with "!" wherever sessions appear.</li><li>It is a warning, never a block.</li><li>The drawer suggests up to 3 quieter days within a week either side: quieter first, then Monday to Thursday, then fewer sessions already booked, then closer.</li></ul> |
| **Show / hide** (user, 4 Dec 2026) | One switch per category (Concert, Sport, Festival, Holiday, Conference, Cruise, Tourism peak, HRC promo, Private event) and one for **Training**, so screens don't get cluttered.<ul><li>All switches are on by default. Turning one off hides that kind in every calendar view **and in prints**.</li><li>They replace Phase 4's "show only" category chips. The impact and status chips become switches too, and search stays.</li><li>The switches live in the URL as one `hide=` list. Phase 4's `cat=`, `impact=` and `status=` parameters are ignored (R5).</li><li>Gaps and training clashes still use every event, and the Training view always shows training.</li></ul> |
| **Printing** (user, 4 Dec 2026) | Print any view: **Day, Week, Month, Year**, and the Training schedule. The print is what the screen shows, so it follows the switches and the search.<ul><li>Paper: Day on A4 portrait. Week, Month and Training on A4 landscape. Year on A4 or A3 landscape from an office printer, or **A1** from a print shop (Phase 7).</li><li>A print header names the view, the dates and what is hidden.</li><li>**Style (user, R5):** A4 and A3 prints use a light, ink-saving style: white paper, dark text, gold shades for impact. The A1 poster keeps black and gold.</li><li>**Training print (user, R5):** the planner plus the session list, with the attendees' names (on paper only).</li><li>The Dashboard has no Print button.</li></ul> |
| **Supabase** (R5V) | How Phase 6 shares the calendar. Setup: `docs/supabase-setup.md` (the user does it; Claude never creates the project or sees keys).<ul><li>**Login:** one shared Supabase Auth user. The page asks only for the password; the email is a setting. Every RLS policy asks whether the user is on `private.team_users`, so any other account gets nothing.</li><li>**No deletes:** the API roles have no `delete` privilege; deletes set `deleted_at`.</li><li>**Stamps and audit by the database:** triggers set `updated_at` and `version`, keep `created_by`, and write `audit_log` (who, when, before, after). The team can read the log, never write it.</li><li>**Conflicts:** each save updates only the version this screen last saw. If someone else saved first, nothing is merged: the screen reloads and says so.</li><li>**Live updates:** Realtime names the changed row; the app reads it back through the API (RLS and zod apply).</li><li>**Data:** `/` is the shared calendar (or "Not connected yet" without settings); `/?sample` is unchanged. The researched JSON is no longer bundled; the user imports it once with **Import backup**.</li><li>**Backup:** Export and Import (JSON) on the Dashboard. Import adds and replaces rows, never deletes.</li></ul> |
| **A1 poster** (R6) | How Phase 7 makes the print-shop poster.<ul><li>**One way to make it:** A1 is a third choice in the Year view's Paper menu, printed with print media like A4 and A3. The light palette applies to every paper except A1, so A1 keeps black and gold. Chrome's **Save as PDF** and `npm run poster` make the same file. (This replaces the earlier plan to print with screen media.)</li><li>**Size:** CSS has no `A1` page keyword, so the page is `841mm 594mm`, with a 10 mm white border.</li><li>**No login in a script:** `npm run poster` prints from a backup file, opened at `/?backup` (rows in the tab only, like `?sample`).</li><li>**QR code** to the live site at the top right, from `VITE_SITE_URL` (blank until Phase 9), drawn with `uqr` as dark modules on white.</li><li>**Weekend tone** (user, 5 Dec 2026: "a colour my eyes can see, to identify the elements"): weekend `#2a2a2a` and cell lines `#444444` on the black poster (they were `#262626` and `#2a2a2a`, which merged a Saturday and Sunday into one block); weekend `#e8e8e8` and lines `#c4c4c4` on A4/A3 and in white mode (lines were `#d4d4d4`). The lines are the `line` token, so buttons and inputs got clearer edges too.</li></ul> |
| **White mode** (user, 4 Dec 2026) | A toggle in the app bar switches the screen between the black-and-gold look and a white one. Built in Phase 8.<ul><li>**Default:** black and gold, the brand. The choice is remembered on each device, like the "Who's here?" name.</li><li>**One light palette:** white mode uses the light colours of the A4 and A3 prints, defined once in `tokens.css`. In white mode the screen looks like an office print.</li><li>**Prints don't change:** A4 and A3 are always light, and the A1 poster always black and gold, whatever the toggle says.</li><li>**The logo stays as supplied** (rule 6). On white it sits on its black badge, as on A4 and A3 prints.</li><li>**Readable in both modes:** every text colour must reach WCAG AA (4.5:1) on screen. The print alert colour is 4.4:1 on white, so it needs a darker shade, which the prints then share.</li><li>**Tests:** the toggle, the remembered choice, prints unchanged in white mode, and a second poster snapshot in white mode.</li><li>**As built (Phase 8):** a `light` variant in `tokens.css` turns the palette on for the screen in white mode (`data-theme="light"` on `<html>`) and for print on every paper but A1 (`data-paper` on `<html>`, no `:has()`). Light gold is `#805d1d` (was `#8a6420`) and light alert `#b5401c` (was `#cf4f2b`). Text on gold and alert fills uses the new `on-accent` token (white in the light palette). Muted text is bone at 70 % at least. `e2e/contrast.spec.ts` checks every text on every screen in both modes.</li></ul> |
| **Stale drawer** (Phase 8, from the R6 note; accepted by the user, 5 Dec 2026) | When someone else saves a row while your drawer has it open, your Save is still refused, but the drawer **stays open**:<ul><li>it shows their version, with the fields you changed on top;</li><li>a start and end (dates, times) come whole from one person, never mixed;</li><li>a field you both changed shows yours, and the message names it ("You both changed Title");</li><li>nothing is saved until you press Save again, which then replaces their version knowingly. Cancel keeps theirs.</li></ul>If they deleted the row, the drawer closes and says so, as before. |
| **Event times** (R4) | No `start_time` field for events yet: times stay in `notes`, because the researched times vary too much in form. The column can be added later without breaking anything. |
| **Private bookings** (R4) | A `private_event` may be confirmed without a source URL, like `hrc_promo`: the team takes these bookings itself (CLAUDE.md rule 3, from Phase 5). |
| **Poster design** (after R2) | Bar labels use the condensed display font (Oswald). A label may **run on into the free days to its right** in the same lane, while the gold fill still marks only the event's own days. Lanes grow to use each month row's spare height. Weekend stripes get a stronger tone at the Phase 7 print proof. |

## Stack (chosen so Haiku can execute it reliably)
Vite + React 18 + TypeScript (strict), plus:
- Tailwind CSS with design tokens in `src/theme/tokens.css`
- `@dnd-kit` for drag and drop
- `date-fns` for dates
- `zod` to validate all event data
- `@supabase/supabase-js`
- Tests: Vitest + Testing Library (unit) and Playwright (e2e plus visual snapshots)
- Netlify static hosting; no Netlify builds (see Deploy).

## Data model (`src/domain/types.ts` + Supabase `events` table)
`id, title, short_title? (max 12 chars, shown on short bars), start_date, end_date, category, venue, impact(low|medium|high|peak), status(confirmed|tbc|placeholder), expected_attendance?, source_url?, notes?, created_by, updated_by, updated_at, deleted_at`, plus `version` in the database (R5V)

Categories: Concert, Sport, Festival, Bank/School Holiday, Conference, Cruise Call, Tourism Peak, HRC Promo, Private Event. (Training lives in its own `trainings` table.)

Other tables:
- `trainings(id, title, department FOH|BOH|Bar|Rock Shop|Management|All, trainer, date, start_time, end_time, location, capacity, attendees[], mandatory, status planned|confirmed|done|cancelled, notes, created_by, updated_by, updated_at, deleted_at, version)` — **training is its own entity, not just an event category**
- `audit_log(id, at, who, entity event|training, row_id, action insert|update|delete|restore, before, after)`, written only by a database trigger
- `staff_names(name)` for the picker, unique ignoring case
- `private.team_users(user_id)`: the logins allowed in (setup step 5)

Deleting an event is a soft delete, so an Undo / restore is always possible.

## Safety net
1. **`npm run check`** runs typecheck + lint + unit tests + build. It must pass before every commit (rule in CLAUDE.md).
2. **GitHub Actions CI** runs `check` and the Playwright e2e tests on every push and PR.
3. **Visual snapshot tests** cover the year poster and the A1 print layout, so design regressions fail CI.
4. **Zod validation** on all data. Bad rows are rejected with a clear message and never crash the UI. An error boundary catches the rest.
5. **One branch per phase, then a PR.** Opus reviews with `/code-review` (and `/security-review` for the Supabase phase) before merge. `main` is protected.
6. **Data safety**: Supabase RLS (nothing readable without the shared login), soft deletes, the audit log, and a one-click **Export JSON backup** button.
7. **Small phases.** Each executor chat gets a handoff file with exact scope, files and "done when" checks, so Haiku never improvises architecture.

## Model workflow
- **Opus 5.5, effort xhigh** (master): this chat, plus one review chat after each build phase. It runs `/code-review`, writes the fix list and writes the next handoff.
- **Haiku 5.5, effort high** (executor): one new chat per build phase. Opening message: "Read `docs/handoffs/phase-N.md` and execute it."
- **Exceptions**:
  - Phase 3 (event research): Haiku tends to invent dates, so I recommend **Sonnet** for it.
  - Phase 6 (Supabase auth/RLS): security-sensitive, so I recommend Sonnet. The user can still pick Haiku; the Opus review then catches the issues.
- I tell the user at the end of every chat: which model and effort to switch to (`/model`), and which handoff file to paste.

## Previews without spending Netlify credits
- The executor sends **screenshots and the rendered page via the file viewer** in chat. You can look and comment without a deploy.
- Local `npm run dev` / `npm run preview` with Playwright screenshots, sent to you after each UI phase.

## Phases
| # | Chat / model | Deliverable |
|---|---|---|
| 0 | **This chat (Opus)** | `CLAUDE.md`, `docs/ROADMAP.md`, `docs/handoffs/_TEMPLATE.md`, `docs/handoffs/phase-1.md`. Commit and push to `claude/happy-hypatia-5o18n6`. |
| 1 | Haiku | Scaffold + full safety net (tooling, CI, `npm run check`, sample test), brand tokens, logo in `public/brand/` |
| 2 | Haiku (+ frontend-design skill) | Design system + **static year poster** with sample data. Screenshots go to the user for approval. |
| R2 | Opus | Design and code review; handoff for phase 3 |
| 3 | Sonnet (recommended) | Event research → `data/events-2027.json`, plus a research log in `docs/research/`. Every row has a source URL or is marked TBC. Covers: 3Arena, Aviva, Croke Park, Bord Gáis, Olympia, Vicar St, Marlay Park, Malahide; Six Nations; GAA finals; St Patrick's Festival; bank and school holidays; Convention Centre Dublin conferences; Dublin Port cruise calls; Pride; Halloween; Christmas; US college football in Dublin. |
| R3 | Opus | Spot-check the researched data against its sources; write the phase-4 handoff, including the "Poster design" decisions (Oswald labels, run-on labels, taller lanes) |
| 4 | Haiku | Month, week and dashboard views, plus the view switcher, gap finder ("opportunity" slots) and filters; the view and filters live in the URL. Also the R2 poster design: Oswald labels, run-on labels, taller lanes |
| R4 | Opus | `/code-review`; write the phase-5 and phase-5T handoffs |
| 5 | Haiku | Drag and drop, an add/edit drawer, placeholder "future event" chips and undo — all on local state |
| 5T | Haiku | **Training module**: a Training view (list + calendar by department), add/edit/duplicate training, drag to reschedule, a training band on the year poster (its own row per month), **clash warnings** when training lands on High/Peak days, a "suggest quiet days" helper, and per-department hours totals on the Dashboard. (Its A4 print moved to 5V.) |
| R5 | Opus | Review Phases 5 and 5T; write the phase-5V handoff |
| 5V | Haiku | **Show/hide switches and printing** (user request, 4 Dec 2026): switches for every category and for Training; a **Day view**; and a Print button on the Day, Week, Month, Year and Training views (A4 or A3, following the switches) |
| R5V | Opus | Review Phase 5V; write the phase-6 handoff |
| 6 | Sonnet (recommended) | Supabase: migrations, RLS, shared-password login, "Who's here?", audit log, realtime, JSON export/import |
| R6 | Opus | `/code-review` + `/security-review` |
| 7 | Haiku | **A1 poster**: an A1 landscape paper choice (841×594 mm) for the Year print, `/?backup` and `npm run poster` (a vector PDF via Playwright, from a backup file), the print proof with a stronger weekend tone ("Poster design" decision), and a QR code to the live site. R6 built it once; the handoff applies four tested patches. See "A1 poster" in the decisions. |
| 8 | Opus | Review Phase 7 (`/code-review`). Then build the **white mode toggle** (user, see "White mode" in the decisions). Then final hardening in both modes: accessibility, performance (bundle split), the e2e pass, and the first test against the real Supabase once the user has set it up. See "Noted for Phase 8" in the R5 to R6 logs. |
| 9 | Sonnet, only when the user says "publish" (`docs/handoffs/phase-9.md`) | **Netlify without Supabase** (user, 5 Dec 2026): the site goes online at its final address with `netlify deploy --prod --dir=dist` and a locally built bundle (no Netlify build minutes), with the `noindex` headers already in `netlify.toml`. Until Phase 10, `/` says "Not connected yet" and offers the sample data and `/?backup`. Then the A1 poster with the real QR address. |
| 10 | Sonnet, after the user sets up Supabase (`docs/handoffs/phase-10.md`) | The first test against the real Supabase (moved from Phase 8), then one more production deploy, built with the Supabase settings ("publish" again). |
| R10 | Opus | Review Phases 9 and 10 |

## Review log
### R1 (Phase 1 review)
- **CI was red** on both Phase 1 commits: CI used Node 20, but the test tooling needs Node 22 or later. Fixed with `.nvmrc` (22) and `engines`; CI (check + e2e) is now green.
- **Holidays need a source now.** Only `hrc_promo` may be `confirmed` without a `source_url` (CLAUDE.md rule 3). Phase 3: cite gov.ie / citizensinformation.ie for bank holidays and the Department of Education for school breaks.
- **Parsers:** `parseEvents` / `parseTrainings` treat `null` fields as missing and report repeated ids as errors. Phase 6 loaders can pass Supabase rows straight in, with no null mapping needed. Schemas now include `created_by`.
- **Types:** the event type is `CalendarEvent` (not `Event`, which would shadow the DOM type).
- **Tests:** jest-dom matchers are registered (`src/test/setup.ts`); ErrorBoundary has tests; there are 28 unit tests.
- **Branches:** every new chat starts from `main`, which still holds Phase 0. Until the phase branches are merged into `main` by PR, each handoff starts with a Step 0 that fast-forwards from the previous branch (R1: `claude/amazing-tesla-x9bho6`).

### R2 (Phase 2 review)
- **Phase 2 met its "done when" list.** `npm run check`, e2e and CI were green on `42a5836`. Unit tests pass in Los Angeles, Auckland and Kiritimati time zones. The poster matches the design spec.
- **Fixed in R2** (`/code-review`, 13 findings):
  - Real events now take lanes before placeholders.
  - A long event is split around a full day instead of disappearing for the whole month.
  - Events hidden by overflow are still listed for screen readers.
  - Screen readers hear each event once.
  - Same-day trainings are sorted by time, and the training count fits its tick.
  - Grid rows come from `MAX_LANES`, and descriptions use full month names.
  - Data is loaded under the ErrorBoundary.
- **Data loading:** `src/data/loadData.ts` loads either **live** data (`data/events-2027.json`, `data/trainings-2027.json`) or **sample** data.
  - `/` shows live data. It is an empty poster until Phase 3 lands.
  - `/?sample` shows the sample data.
  - The visual snapshot always uses sample data, so research edits never change it.
- **`short_title`** (optional, max 12 characters) is shown on the bar instead of the title. Measured at poster scale, a one-day bar fits about 6 characters in Inter (8 in Oswald), so even "Coldplay" was cut. Phase 3 fills it.
- **Rule notes:**
  - Phase 2 edited `schemas.ts` outside its handoff. R1's own "no UTC parsing" grep matched R1's code, so this was a handoff error. The edit preserves behaviour, so it stays.
  - CLAUDE.md rule 3 now states the `hrc_promo` source exception that the schema already enforces.
- **Design decisions** (accepted by the user after R2; see "Poster design" in "Decisions already made"):
  1. *One-day labels were too short.* Fix: bar labels in Oswald (condensed), and labels that run on into free days. Phase 4.
  2. *Weekend stripes are very faint* (`weekend` #1c1c1c on `panel` #141414) and may vanish in print. Fix: a stronger weekend tone, set at the Phase 7 print proof.
  3. *Spare height:* each month row has about 0.4 cqw unused. Fix: let the lanes grow to fill it. Phase 4.

### R3 (Phase 3 review)
- **Phase 3 met its "done when" list.** CI was green on `1180217`, and the diff touched only its four files.
- **Spot-check:** R3 re-opened the sources of 200 of the 221 confirmed rows and compared them with the data. That covered every peak row, every confirmed sport, festival and holiday row (except the 2 US days), every Olympia, Bord Gáis, 3Arena, Aviva and RDS row, and samples of the rest. Details are in `docs/research/events-2027-log.md` under "R3 review".
- **Fixed in R3** (`data/events-2027.json`, now 333 rows, 221 confirmed):
  - Three theatre rows ran through dark nights (Dave Lofts, Jarlath Regan, Turandot). They are now split.
  - **Data rule:** one row per run of consecutive performance nights. A single dark night inside a run of 5 or more doesn't split it.
  - Added Ella Langley (3Arena, 19-20 Aug), announced on the research day.
  - Confirmed the Dublin Horse Show (4-8 Aug) from its own site.
  - Removed an unsourced claim from a GAA note.
  - Added the GAA league finals (27/28 Mar) as `tbc`.
- **Answers to Phase 3's questions:**
  - **Cruise:** all `tbc` is right. A third-party timetable is not a source for `confirmed`. The 87 rows match it day for day. Re-check dublinport.ie before the season.
  - **GAA:** the dates match the Irish Examiner's provisional list. Re-check when the GAA publishes its 2027 fixtures.
  - **Capacities and the RDS listing:** accepted as they are. The notes say which figures are judgements. (The rds.ie month filter shows dates a day early in summer time, so use the unfiltered list.)
  - **Start times:** no schema change in Phase 4; times stay in `notes`. R4 decides whether Phase 5's edit drawer adds an optional `start_time`.
  - **Overflow (`+N`) in January and June:** the Phase 4 filters, run-on labels and taller lanes address it. Real events already take lanes before cruise calls, because higher impact wins.
  - **Mad Friday:** the team chose 17 Dec (24 Dec is Christmas Eve). The row stays `tbc` because no organiser publishes it.
- **Coverage gaps for the next data refresh:**
  - ~~Leinster Rugby home matches at the RDS~~: done in the R3 follow-up. 7 matches at Laya Arena (the RDS, 20,000+) were added, all `high` and confirmed from leinsterrugby.ie. The file now has 340 rows, 228 confirmed. Knockout matches get added once they are scheduled.
  - GAA football quarter-finals.
  - New bookings: venues add shows weekly, so re-run the listing checks each quarter.
- **Workflow:** added **R4** (Opus) after Phase 4. Without it, nothing between Phase 4 and R5 writes the phase-5 and phase-5T handoffs.

### R4 (Phase 4 review)
- **Phase 4 met its "done when" list.** CI was green on `a8fc044`. It kept to its files and added no dependencies.
- **Fixed in R4** (`/code-review`, commit `9024935`):
  - **Views open where you left them.** Switching views used to reset the month or week.
    - `switchView` now only changes the view.
    - `changeMonth` and `changeWeek` keep the month and the week in step.
    - A URL is normalised the same way.
  - **The gap finder counted our own promos, private bookings and placeholders as demand**, which hid real opportunities. It now follows the "Opportunity gap" decision.
  - **Dashboard "Open week" buttons** had names that didn't start with their visible text, and some repeated. They are now `Open week of …`, unique per list.
  - **Smaller fixes:**
    - Poster placeholder labels have their ellipsis back.
    - A search of accents only no longer counts as filtering.
    - The URL sync keeps the `#hash`.
  - **New e2e tests:** filters survive a reload, and each view opens where you left it.
- **Phase 5 was built once by R4** and verified end to end, so `phase-5.md` holds tested code to copy. The prototype taught three lessons, now written into the handoff:
  - dnd-kit scrolls the page when a drag nears the window edge, so the e2e tests use a 1600×1200 viewport.
  - For 50 ms after a drop, dnd-kit swallows clicks and clears text selection. Playwright is faster than that (a person never is), so the e2e drag helper waits 100 ms after each drop. Without it, 2 in 12 runs failed.
  - jsdom has no `<dialog>.showModal()`, so the test setup adds one.
- **Phase 5T:** its domain code (clashes, quiet days, hours, the training form) is built and tested in the handoff; its UI is specified.
- **Decisions** (see the table above):
  - no event `start_time` yet;
  - `private_event` needs no source;
  - the `alert` colour token (`#ef6c4a`, 6.1:1 on panel) for form errors and clashes;
  - no keyboard drag: the drawer's date fields are the keyboard path;
  - the A4 training print moves to Phase 5V, so printing is built once.
- **User requests (4 Dec 2026):** show/hide switches per category and for Training, and printing of any view that follows them. Planned as **Phase 5V**, after 5T.
- **Noted for Phase 8:** the JavaScript bundle is over 500 kB (574 kB with dnd-kit), because the live and the sample JSON are both bundled. Phase 6 loads live data from Supabase, which removes most of it. Split the rest in Phase 8 if needed.

### R5 (Phases 5 and 5T review)
- **Phases 5 and 5T met their "done when" lists.** CI was green on `fbb9b5b`. The one deviation is accepted: the legend's item gap narrowed (`pr-poster-lane`) so the new "Clash" swatch fits.
- **Fixed in R5** (`/code-review`, commit `99b2de6`, each with a test):
  - **Unsaved edits.** The reload warning disappeared once more than 50 edits had been undone. The history now remembers dropped steps (`hasEdits`).
  - **Empty undo steps.** Saving a form with nothing changed added one. Now it adds none and says "No changes to …".
  - **Numbers.** Expected attendance and Capacity are text fields with a strict whole-number check. A half-typed number shows an error instead of saving as blank.
  - **Shortcuts.** Ctrl/Cmd+Z works again after using a select or a checkbox.
  - **Dropping outside 2027.**
    - The Week view's days outside 2027 are drop targets now, so a drop there gets the "outside 2027" notice.
    - The Future event chip is refused there too.
  - **Ids.** `newId()` works on plain HTTP (a phone testing the dev server over the LAN), via `getRandomValues`.
- **Left as it is:** dropping the Future event chip on a Training planner cell opens a new event on that day. That is useful.
- **Noted for Phase 8:**
  - **Focus after a drawer.** When the button that opened a drawer is gone by the time it closes (after a delete, say), focus falls back to the page body.
  - **Split poster bars.** A long event split around a full day has a second segment that is `aria-hidden` but can still take keyboard focus.
  - **Planner width.** The Training planner (31 day columns) is wider than a 1600 px screen and scrolls sideways. Its print fits the page.
  - **Bundle size.** The bundle is 594 kB (574 kB at R4). Phase 6 removes most of it: the bundled JSON.
- **Phase 5V was built once by R5** and verified end to end, so `phase-5V.md` holds tested code to copy.
  - It comes in four steps. Each passes `npm run check` and the e2e suite on its own, and the poster snapshot never changes.
  - The handoff's blocks were applied to the Phase 5T code by script, and the result matched the verified code byte for byte.
  - Lessons, now in the handoff:
    - Playwright's `page.pdf({ preferCSSPageSize: true })` prints with print media and the page's own `@page` size, so the e2e tests can check the paper and the page count.
    - In print, `bg-ink` stays black because it is the text colour on gold fills. Backgrounds therefore use a new `page` token: ink on screen, white in print.
    - A 12 px root font in print makes a 6-week month and a 31-day planner each fit one A4 landscape page.
    - Playwright reuses a preview server that is already running, so an old build can make the e2e tests check old code.
- **Decisions** (see the table above):
  - the light print style for A4 and A3, while the A1 poster keeps black and gold;
  - the Training print is the planner plus the session list with names;
  - the Training view has no switch bar, because the switches never change it;
  - the old filter URL parameters are ignored.

### R5V (Phase 5V review)
- **Phase 5V met its "done when" list.** CI was green on `02e50da`, and the code matched the handoff's blocks byte for byte. It kept to its files and added no dependencies.
- **Fixed in R5V** (`/code-review`, commit `9b638eb`, each with a test that fails on the old code):
  - **Typing a date in the Day view.** Chrome reports a year typed digit by digit as 0002, 0020, 0202, which jumped the view to 1 January. Now only a real day of 2027 moves it, and leaving the field restores the shown day. (e2e test.)
  - **The print date** is read again when printing starts, so a tab left open overnight prints today's date.
  - **A long print header** (many switches off, a long search) wrapped and pushed the Year onto a second page. Each header line now stays on one line. (e2e test.)
  - **Changing month** now keeps the day inside the week it keeps, so the Week view and the Day button agree.
  - **The `@page` rule is print-only**, so Phase 7's screen-media A1 PDF keeps its own paper and margins.
  - **Searches:** an accents-only search isn't named on prints, and **Show all** can always clear the search box.
  - **Wording:** the Day view says "part of a run of 83 days" (was "a 83-day run").
- **Left as it is:** the Day view's busy level counts only the events the switches show, so it matches the list below it. Training clashes and gaps still use every event, as decided.
- **Phase 6 was built once by R5V** and verified end to end, so `phase-6.md` holds tested code to copy.
  - It comes in five steps, each green on its own: 371, 390, 414, 429 and 429 unit tests, then 29 e2e tests. The poster snapshot never changes.
  - The handoff's blocks were applied by script to `9b638eb`, step by step, and the result matched the verified code byte for byte.
  - The security rules were tested as anon, a logged-in stranger and the team, then mutation-tested. The migration also applied cleanly to PostgreSQL 16.
  - Lessons, now in the handoff:
    - **PGlite** (Postgres in WebAssembly) runs the real migration inside Vitest. With stand-ins for Supabase's roles, `auth.uid()` and the realtime publication, the RLS tests need no server.
    - **Times are stored as text** `HH:mm`. A Postgres `time` comes back as `HH:mm:ss` and fails the schema.
    - **Bundling the researched JSON would publish the calendar** past the login, so `/` no longer loads it. The files stay in `data/` as the research record and are imported once.
    - **`maybeSingle()` returns no data for an update that matched no row.** With `where version = …`, that is the conflict signal.
    - **Playwright builds with blank Supabase settings** (`webServer.env`), so a filled `.env.local` can't point the e2e tests at the shared database.
- **Decisions** (see "Supabase" in the table above): one shared login plus a team list in the database, no deletes, stamps and audit by triggers, versions for conflicts, a reload instead of merging, and import/export on the Dashboard.
- **Noted for Phase 8:** the bundle is 631 kB (603 kB at R5V). supabase-js comes in and the researched JSON goes out. Split it in Phase 8 if needed.

### R6 (Phase 6 review)
- **Phase 6 was reviewed as built.** CI was green on `7b77221`.
- **`/code-review` found 15 issues. All are fixed in R6** (commit `9cb6ef6`), each with a test that fails on the old code. 456 unit tests (429 before).
  - **Stale drawers.** A drawer that stayed open while someone else saved the same row could save or delete its old copy over theirs. Now the save is refused: "Not saved: someone else changed X while it was open. You now see their version."
  - **Reloads.** Two reloads at once, or a reload racing a save or a live update, could put an older copy back on screen. Reloads now run one at a time and read again (up to 3 times) when something landed meanwhile.
  - **Failed saves** name every queued change they dropped ("Also not saved: …").
  - **Import** plans against the server's rows, not the screen's. It shows "Saving…" while it runs, and reads every row again even when it fails part-way. A sample-data import keeps the leave warning.
  - **Ctrl+Z** is ignored behind any open dialog ("Can't reach the calendar", "Who's here?").
  - **Login:**
    - replies that arrive after a log-out are dropped;
    - a login taken off the team list goes back to "Not on the team list";
    - errors other than a wrong password show their real reason, and an unconfirmed login points to the setup guide.
  - **Schemas match the database's limits:** names (1 to 40 characters), whole numbers (Postgres `integer`), and `http(s)` source URLs only.
  - **Staff names** are checked row by row. Skipped rows are counted on "Who's here?".
  - **A bad Supabase URL** in `.env.local` shows on "Not connected yet" and no longer breaks `?sample`.
  - **Wording:** a restore reads "restored". The setup guide no longer says that removing the login logs everyone out at once.
- **`/security-review` found no vulnerability.** One hardening change: **Log out ends this device's session only** (`signOut({ scope: 'local' })`). The team shares one login, so a global sign-out logged out every device.
  - `VITE_TEAM_EMAIL` is public in the page by design. The login rests on the shared password, Supabase's rate limits and the team list.
  - The anon (public) key is the only Supabase key in the page.
- **Phase 7 was built once by R6** and verified end to end. `phase-7.md` applies four patch files from `docs/handoffs/phase-7/` with `git apply`.
  - Each step is green on its own: 457, 462, 465 and 465 unit tests; 30, 30, 31 and 31 e2e tests. The poster snapshot changes once, in step 4.
  - The patches were applied to a fresh checkout of `9cb6ef6` and matched the verified code byte for byte.
  - `npm run poster` makes one A1 page (2383.92 × 1684.08 pt) with embedded fonts, and a QR decoder read the code back from a 100 dpi picture.
  - Lessons, now in the handoff:
    - **CSS has no `A1` page keyword.** `size: A1 landscape` is ignored, and Chrome prints on Letter. Give A1 in mm.
    - **`page.emulateMedia({ media: 'screen' })` makes `page.pdf()` use screen media too.** Reset it with `emulateMedia({ media: null })` before printing.
    - **A bare `poster` line in `.gitignore` also hides `src/components/poster/`.** Git would skip the files, and Tailwind would skip their classes. Anchor it: `/poster/`.
    - **Changes under the snapshot tolerance need `--update-snapshots=all`.** Plain `--update-snapshots` rewrites only failing snapshots.
    - **This container's Chromium is older than the pinned Playwright expects.** Set `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium_headless_shell`, and never run `playwright install`.
    - **Node 22 runs a `.ts` script directly** (type stripping), so `scripts/poster.ts` needs no build step or new tool.
- **Decision** (see "A1 poster" in the table above): A1 through the app's own Print, the light palette for every paper except A1, a backup file instead of the login, the QR code from `VITE_SITE_URL`, and the weekend tone at the proof.
- **Noted for Phase 8:**
  - **Bundle size.** 634 kB at R6 (631 kB at Phase 6), and about 647 kB with Phase 7's `uqr`. Split it in Phase 8.
  - **The first test against the real Supabase**, once the user has set it up: log in, "Who's here?", two tabs editing the same row, import, export, log out.
  - **A refused stale-drawer save loses the typed edits.** The drawer closes and shows the other person's version. Keeping the typed text to copy back would be kinder.
  - **The pinned Playwright and this container's browser differ** (see the lessons). CI installs its own browser and is green.

### Phase 8 (Opus: Phase 7 review, white mode, hardening)
- **Phase 7 met its "done when" list.** CI was green on `ee18173`. Baseline here: 465 unit tests, 31 e2e tests.
- **`/code-review` of Phase 7 found 10 issues. 9 are fixed** (commit `fe67156`), each with a test that fails on the old code:
  - **A reload of `?backup` lost the file screen.** The URL dropped `backup`, so a reload opened the login. `LoadedData` now has a `source` (`live`, `sample`, `backup`), and the URL keeps it.
  - **The backup file field** takes the same file again after an error, and says when a file can't be read.
  - **`npm run poster`** prints the file screen's reason for a bad file (no 30 s timeout), counts console errors (a missing logo or font), writes the PDF only after the checks, and reads a relative file from the folder the command was typed in.
  - **The QR code's quiet zone** is 4 modules, as the QR standard asks (it was 2). It still decodes from the A1 PDF at 100 dpi.
  - **A4 and A3 printed black in browsers without `:has()`** (Firefox before 121, Safari before 15.4). Fixed by the white mode work: the paper is an attribute on `<html>`.
  - **The weekend tone** `#262626` was close to the cell lines (`#2a2a2a`), so a Saturday and Sunday read as one block on the black poster. The user left the choice to me; see the answers below.
- **White mode** (commit `fab0e61`): see "White mode" in the decisions. A second snapshot, `e2e/theme.spec.ts-snapshots/year-poster-white-chromium-linux.png`. The black-and-gold snapshot changed only in the weekday letters (muted text 60 % → 70 %).
- **Hardening** (commit `bf3468f`):
  - **Bundle split:** react (139 kB), supabase (219 kB), other libraries (163 kB) and our code (126 kB) are separate chunks. No chunk is over 500 kB, and the libraries stay cached across releases. The total is unchanged (648 kB, 185 kB gzipped).
  - **Focus after a drawer** (R5 note): when its opener is gone, focus goes to the view's heading.
  - **Split poster bars** (R5 note): already safe since Phase 5 (`tabIndex=-1`); now tested.
  - **Stale drawers** (R6 note): see "Stale drawer" in the decisions.
  - **New e2e tests:** contrast in both modes, accessible names, alt text, and no focusable element inside `aria-hidden`.
  - **Planner width** (R5 note): left as is. The planner scrolls inside its own box, not the page, and prints on one page.
- **`/code-review` of Phase 8's own changes found 6 issues. All are fixed** (commit `46b2589`): the stale-drawer merge compares the form as typed (trimmed text never counts as a change), takes a start and end whole, and names fields both people changed; the poster script's default file works from any folder and leaves no `.part` file; the top bar's right-hand controls sit together.
- **Totals:** 493 unit tests (465 before), 39 e2e tests (31 before), green twice in a row here.
- **Not done: the first test against the real Supabase.** It needs the user's Supabase project, which is not set up yet. It moves to Phase 10 (see the answers below).
- **Lessons:**
  - **Tailwind v4's `@custom-variant` can hold two `@slot`s** under different `@media` rules. `:root { @variant light { … } }` writes the light palette once and Tailwind emits it for both media.
  - **Text opacity is not symmetric.** Bone at 50 % is 4.8:1 on black but 3.3:1 on white. Keep muted text at 70 % or more.
  - **Minified CSS shortens colours** (`#ffffff` → `#fff`). Compare computed token values as the build writes them.
  - **`document.elementsFromPoint` skips `pointer-events: none`.** The contrast test turns pointer events on while it measures, so run-on labels and lanes are measured against the cells under them.

### The user's answers to the Phase 8 questions (5 Dec 2026)
1. **Weekend tone:** "Choose the best for a visual appealing. It needs to be a colour which my eyes will be able to see and identify the elements perfectly."
   - **Applied:** weekend `#2a2a2a` and cell lines `#444444` in black and gold. In the light palette (white mode, A4 and A3), the weekend stays `#e8e8e8` and the lines go from `#d4d4d4` to `#c4c4c4`. I compared four pairs on the poster, and this one shows every cell edge and the Saturday/Sunday line without competing with the gold bars.
   - The `line` token also draws the edges of buttons, inputs and chips, which are now easier to see. The contrast test is green in both modes. Both visual snapshots were renewed, and a new A1 proof was sent.
2. **Stale drawer:** accepted as built (see the decisions).
3. **Supabase:** later. "You can do the next phase, and I will do the Supabase project later on." Phase 9 now publishes without Supabase. The first real test and a second deploy, built with the Supabase settings, move to Phase 10. Both deploys need "publish" in the user's own message.
- **Noted for R10:** the "Not connected yet" page names `.env.local` and `docs/supabase-setup.md`. That wording suits whoever sets the site up, not the team. Once the site is live without Supabase, the team may see it until Phase 10, so consider kinder wording then.

## Ideas for you to accept or reject later
- An **.ics feed** so the calendar shows up in Google or Outlook.
- ~~An **A4 weekly print** for the staff room.~~ Accepted: part of Phase 5V.
- **Rock Shop merch prompts** on concert days, e.g. "band tee in window".
- A **staffing hint** per impact level, e.g. Peak = +2 FOH, +1 bar.
- **Gap finder suggestions**: "Mar 8–14 has no High or Peak event; consider a tribute night."
- **"Last year" ghost markers**, if you have 2026 sales peaks.
- **Countdown chips** on the poster for the biggest gigs.

## Verification
- Phase 0: the files exist, are pushed, and `docs/handoffs/phase-1.md` reads standalone.
- Every later phase: `npm run check` green, CI green, screenshots sent to the user, and an Opus review before merge.
