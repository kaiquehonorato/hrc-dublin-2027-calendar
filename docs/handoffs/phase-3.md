# Phase 3: Event research → `data/events-2027.json`

**Model:** Sonnet 5.5, effort high. Haiku tends to invent dates, so this phase is not for Haiku.
**Opening line to paste in a new chat:** `Read docs/handoffs/phase-3.md and execute it exactly. If that file is missing, first run: git fetch origin claude/sleepy-noether-030mbn && git merge --ff-only FETCH_HEAD`

## Goal
`data/events-2027.json` holds the real 2027 events that move sales at Hard Rock Cafe Dublin (Temple Bar). Every `confirmed` row cites a page that states its 2027 date. Everything you couldn't verify is `tbc`, with a note that says why. The poster at `/` shows them. A research log records sources, gaps and open questions. The user gets screenshots.

This is a **research and data** phase. No UI, schema or design work.

## Read first
- `CLAUDE.md`. **Rule 3 is the whole job:** never invent event data. Only `hrc_promo` may be `confirmed` without a `source_url`, and you add none of those.
- `docs/ROADMAP.md`: "Data model", "Decisions already made", and the R2 notes.
- `src/domain/schemas.ts`: `EventSchema` is the contract. Dates must be in 2027, `short_title` is at most 12 characters (`SHORT_TITLE_MAX`), and a confirmed row needs `source_url`.
- `src/data/loadData.ts`: `/` loads `data/events-2027.json`; `/?sample` loads the fake sample data.
- `data/sample-events-2027.json`: **format only**. Never copy a value from it.

## Scope (do exactly this)
1. Research the coverage list below and write the rows into `data/events-2027.json`.
2. Write a research log at `docs/research/events-2027-log.md`.
3. Write data-quality tests in `src/data/events2027.test.ts`.
4. Self-audit a random sample of confirmed rows against their sources.
5. Send screenshots of the real poster to the user.

## Out of scope (do NOT do)
- Any change under `src/` other than the new test file. That means no schema, component, token or design changes.
  - If a field you need is missing (for example a start time), put it in `notes` and raise it under **Questions for Opus**.
- `hrc_promo`, `private_event` and `placeholder` rows. Those are the team's own entries.
- Trainings: `data/trainings-2027.json` stays `[]`.
- The sample files, the e2e tests and their snapshots, `public/brand/`, `.claude/skills/`, `netlify.toml` and the CI workflow.
- New dependencies, committed scripts or scrapers. Throwaway helper scripts go in your session scratchpad, never in the repo.
- Supabase and any Netlify command.

## Files to create / change
- `data/events-2027.json`: the researched rows (it is `[]` now)
- `src/data/events2027.test.ts` (new): data-quality tests
- `docs/research/events-2027-log.md` (new): the research log
- `docs/ROADMAP.md`: tick Phase 3

## Research rules (read twice)

### What counts as a source
- **Confirmed** means a page that you opened in this chat **states the event and its 2027 date(s)**. Good sources:
  - the venue or organiser,
  - an official ticket seller (e.g. Ticketmaster.ie),
  - government pages (gov.ie, citizensinformation.ie, gov.uk, opm.gov),
  - the governing body (Six Nations, GAA, FAI, Dublin Port).
- **Never** confirm from:
  - a search-result snippet,
  - Wikipedia, fan sites or setlist/aggregator sites,
  - an AI summary,
  - **your own memory**. A date you "know" but didn't read on a page in this chat is unverified, so it is `tbc`.
- If a page can't be fetched (blocked, 403, script-only), find another source or mark the row `tbc`.
- `source_url` is the specific event page, using `https`, with tracking parameters stripped. Never a search page or a short link.

### Status
- `confirmed`: verified as above.
- `tbc`: likely, but the 2027 date is not announced, comes only from the press, or follows a yearly pattern. Use the most likely date.
  - `notes` must say why, e.g. "Date not announced as of 2026-12-05; usually the last Saturday of June."
  - `source_url` is optional; the 2026 edition page is fine.
- Trading patterns with no organiser (Mad Friday, Halloween weekend) are always `tbc`.

### Impact (expected crowd in Dublin)
| Impact | Rule |
|---|---|
| peak | 40,000 people or more, or the city's biggest trading days (St Patrick's Day, New Year's Eve) |
| high | 10,000 to 39,999 |
| medium | 2,000 to 9,999; Irish public holidays and long weekends; Irish school mid-terms |
| low | under 2,000; UK and US holidays; Christmas Day and St Stephen's Day (most of the city closed) |

- **+1 level** (at most peak) when the venue is within about 1 km of Temple Bar (e.g. Olympia, Trinity College, Dublin Castle, Iveagh Gardens, Temple Bar itself), or when the crowd is mostly US visitors (college football, NFL).
- **−1 level** for daytime-only events far from the centre (e.g. Leopardstown races).
- For `expected_attendance`, use the official figure or the venue's published capacity, and say which in `notes`.

### Row format
| Field | Rule |
|---|---|
| `id` | A fresh UUID v4 per row (`node -e "console.log(crypto.randomUUID())"`). |
| `title` | Concerts: the artist ("Coldplay"). Sport: "Ireland v France (Six Nations)". Festivals and holidays: the official name. Never starts with "Sample:". |
| `short_title` | **Required when the title is longer than 12 characters**, at most 12. Aim for 8 or fewer on one-day events, since a one-day bar shows only about 6 to 8 characters. Examples: "IRE v FRA", "AI HurlFinal", "Pride", "Cruise ×2". |
| `start_date`, `end_date` | Inclusive local Dublin dates. Consecutive nights at one venue make one row; nights with a gap make separate rows. Clip anything that starts in 2026 to `2027-01-01`, or ends in 2028 to `2027-12-31`, and say so in `notes`. |
| `category` | One of `concert`, `sport`, `festival`, `holiday`, `conference`, `cruise`, `tourism_peak`. Theatre runs and musicals use `concert`. |
| `venue` | The real venue name ("3Arena", "Aviva Stadium"). For holidays use "Ireland", "UK visitors" or "US visitors". |
| `impact` | Per the rubric above. |
| `status` | `confirmed` or `tbc` only. |
| `expected_attendance` | An integer, when known. |
| `source_url` | Required for `confirmed`. |
| `notes` | Always in this form: `"Impact: <reason>. Status: <reason>. Checked YYYY-MM-DD."` Add kick-off or start times here too (e.g. "Kick-off 17:00"). |
| `created_by` | `"Phase 3 research"` |

Sort the file by `start_date`, then `title`. Use two-space indentation and a trailing newline.

### Coverage list
Work through it group by group. Expect roughly 150 to 300 rows; completeness on **high and peak** matters most. Record every group in the log, including the ones where you found nothing.

1. **Holidays** (`holiday`):
   - **Irish public holidays.** Source: gov.ie or citizensinformation.ie. Status `confirmed`. Cross-check the dates against this list (the test in step 4 enforces it):
     - 2027-01-01 New Year's Day
     - 2027-02-01 St Brigid's Day
     - 2027-03-17 St Patrick's Day
     - 2027-03-29 Easter Monday
     - 2027-05-03 May bank holiday
     - 2027-06-07 June bank holiday
     - 2027-08-02 August bank holiday
     - 2027-10-25 October bank holiday
     - 2027-12-25 Christmas Day
     - 2027-12-26 St Stephen's Day

     If your source disagrees with any date, **stop** and write it under Questions for Opus. Don't change the test to match.
   - **Irish school holidays**, from the Department of Education / gov.ie school-year calendars: the February and October mid-terms, Easter, and Christmas. **Skip the summer break**: a two-month row would fill a lane all summer. Note it in the log instead.
   - **UK bank holidays** 2027 (gov.uk; England and Wales, plus Northern Ireland's own days). They bring weekend visitors. Impact low.
   - **US:** Independence Day and Thanksgiving (opm.gov). Impact low.
2. **Sport** (`sport`):
   - Six Nations 2027: Ireland's home matches at Aviva (men's; also the women's games if they are in Dublin).
   - FAI internationals at Aviva.
   - Leinster Rugby matches at Aviva or Croke Park.
   - GAA: All-Ireland hurling and football finals and semi-finals, Leinster finals, and big Croke Park league days.
   - US college football in Dublin (Aer Lingus College Football Classic) and any NFL game in Dublin.
   - Dublin Marathon.
   - Dublin Horse Show (RDS).
   - Leopardstown's Dublin Racing Festival and Christmas Festival.
   - **Rugby World Cup 2027:** Ireland's matches are shown in Dublin bars. Use venue "Broadcast", and put the Irish kick-off time in `notes`. Impact low, or medium for a knockout match.
3. **Concerts and shows** (`concert`): every announced 2027 date at:
   - 3Arena, Aviva Stadium, Croke Park, Marlay Park and Malahide Castle;
   - Bord Gáis Energy Theatre (musicals and pantomime runs);
   - big outdoor shows anywhere in Dublin (e.g. Royal Hospital Kilmainham, Iveagh Gardens, Trinity College, St Anne's Park, Phoenix Park).

   The **Olympia** and **Vicar Street** have shows most nights. Add their runs of 2 or more nights and their headliners, and record in the log how many one-off nights you left out.
4. **Festivals** (`festival`):
   - St Patrick's Festival
   - Temple Bar TradFest (January, on our doorstep)
   - Dublin Pride: parade day, plus the festival week
   - Bloomsday
   - Taste of Dublin
   - Forbidden Fruit and any other music festivals
   - Dublin Fringe Festival
   - Dublin Theatre Festival
   - Culture Night
   - Bram Stoker Festival
   - Dublin's Christmas markets and lights
   - Any New Year's festival
5. **Conferences** (`conference`): Convention Centre Dublin and RDS events with 1,000 or more delegates or visitors (e.g. the BT Young Scientist exhibition).
6. **Cruise calls** (`cruise`): the Dublin Port 2027 cruise schedule.
   - Make **one row per day** with calls. Title "Cruise: <ship>" or "Cruise: <ship> + <ship>", short title "Cruise" or "Cruise ×2".
   - `expected_attendance` = the total passenger capacity.
   - Impact: medium at 3,000 passengers or more, otherwise low.
7. **Tourism peaks** (`tourism_peak`): Easter weekend (26 to 29 March), Halloween (31 October; the weekend), Mad Friday (the last Friday before Christmas: check which one locals mean in 2027), Christmas Eve, and New Year's Eve.
   - Don't add a second row for a day that a holiday or festival row already covers, unless there is a distinct reason. If you do, say why in `notes`.

## Steps
0. **Sync and install.** Run:
   ```bash
   git fetch origin claude/sleepy-noether-030mbn && git merge --ff-only FETCH_HEAD
   ```
   It is fine if it says "Already up to date". If the merge is refused, stop and ask the user. Then run `npm ci` and `npm run check`. It must be green before you change anything.
1. **Web tools.** You need web search and page fetching.
   - If web search is a deferred tool, load it first (ToolSearch `select:WebSearch`).
   - Read pages with WebFetch, or with the web-fetch agent. That agent accepts several URLs in one call; batch them to save cost.
   - If you have no way to read web pages, **stop** and tell the user. Never fall back to memory.
2. **Research, group by group**, in the coverage order above.
   - After each group: add the rows, keep the file sorted, run `npm run check`, then commit and push. Commit message: `Phase 3: <group> events`. Small commits mean nothing is lost if the chat runs long.
   - Fill the log as you go.
3. **Research log** `docs/research/events-2027-log.md`. Sections:
   - **Checked on**: the date or dates.
   - **Per group**: sources consulted (URLs), rows added (confirmed / tbc), and anything left out with the reason.
   - **Not yet announced**: what to re-check later and when it is usually announced (e.g. "Six Nations 2028 fixtures, usually announced in summer").
   - **Conflicts**: sources that disagreed, and what you chose.
   - **Judgement calls**: impact edge cases.
   - **Self-audit**: the results of step 5.
4. **Tests** in `src/data/events2027.test.ts`. Read the file with `loadData('live')`. `loadData.test.ts` already checks zero parse errors and no sample rows. Add these:
   - There are at least 60 events. This is a floor against an accidentally empty file, not a target.
   - The 10 Irish public holidays from the coverage list exist on exactly those dates, as `holiday`, `confirmed`, with a `source_url` on `gov.ie` or `citizensinformation.ie`.
   - No row has status `placeholder`, or category `hrc_promo` or `private_event`.
   - Every row has a non-empty `venue` and a `notes` value that matches `/Checked \d{4}-\d{2}-\d{2}/`.
   - Every row whose `title` is longer than 12 characters has a `short_title`.
   - Every `confirmed` row's `source_url` starts with `https://` and is not on `wikipedia.org`, `google.` or `bing.`.
   - No two rows share the same `title` and `start_date`.
   - The rows are sorted by `start_date`, then `title`.
   - `created_by` is `"Phase 3 research"` on every row.
5. **Self-audit.**
   - Pick 15 `confirmed` rows at random. Use `Math.random`, and list which ones you picked. Re-open each `source_url` and compare the title and dates.
   - Record each result in the log.
   - On any mismatch: fix that row, look for the same mistake in rows from the same source, and audit 15 more.
6. **Checks.** Run `npm run check`, then `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:e2e`. The poster snapshot uses `/?sample`, so it must still pass unchanged. Then run:
   ```bash
   TZ=Pacific/Auckland npx vitest run
   ```
7. **Screenshots for the user.** With `npm run preview` running, use a short Playwright script (deviceScaleFactor 2) to save these into `screenshots/phase-3/` (gitignored):
   - `poster-full.png`: viewport 1920×1400, the `year-poster` element at `/`.
   - `poster-busiest.png`: a clip of the two months with the most `+N` overflow markers.

   Send both with the file-sending tool. Say that this is the **real** researched data, name the busiest days, and ask the user to flag anything wrong or missing.
8. **Finish.** Tick Phase 3 in `docs/ROADMAP.md`. Commit with the message `Phase 3: event research complete`, and push.
9. **CI must be green.** Check it with:
   ```bash
   gh api "repos/kaiquehonorato/hrc-dublin-2027-calendar/commits/$(git rev-parse HEAD)/check-runs" --jq '.check_runs[] | "\(.status) \(.conclusion)"'
   ```
   Re-check every minute or two until it is `completed`.

## Done when (all must be true)
- [ ] Step 0 sync done; `npm run check` passes with 0 lint warnings
- [ ] `npm run test:e2e` passes, and the poster snapshot is unchanged
- [ ] `data/events-2027.json` loads with zero errors, has at least 60 rows, and every group in the coverage list appears in the log
- [ ] Every `confirmed` row cites a page you opened that states its 2027 date; everything else is `tbc` with a reason
- [ ] The 10 Irish public holidays match the exact-date test
- [ ] Self-audit of at least 15 confirmed rows is recorded in the log, with any fixes
- [ ] No files changed outside the four listed (`git diff --stat` against the start of the phase)
- [ ] CI is green on the pushed commit
- [ ] Two screenshots sent to the user

## Report (end of chat)
1. What was done: a short bullet list.
2. Row counts by category and status, and by impact. Generate them with `node -e`; don't count by hand.
3. The last 15 lines of `npm run check`, and the e2e summary line.
4. Self-audit: how many rows were checked, and how many mismatches were fixed.
5. Screenshots sent (file names), and the user's feedback if any.
6. **Questions for Opus**:
   - anything you couldn't verify that seems important,
   - rubric edge cases,
   - fields the schema lacks (e.g. start times),
   - anything that looks wrong on the poster (e.g. a month that is full of `+N`).
7. Tick the box in `docs/ROADMAP.md`, commit and push.
8. Final line:
   **"Next: switch to Opus 5.5 / xhigh, open a new chat, paste: `Review Phase 3 per docs/ROADMAP.md (R3): spot-check the event data, then write docs/handoffs/phase-4.md.`"**
