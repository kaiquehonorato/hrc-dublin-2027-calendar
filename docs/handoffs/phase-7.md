# Phase 7: The A1 poster PDF, the print proof and the QR code

**Model:** Haiku 5.5, effort high
**Opening line to paste in a new chat:** `Read docs/handoffs/phase-7.md and execute it exactly. If that file is missing, first run: git fetch origin ccr-f180eab5-sm2fe9 && git merge --ff-only FETCH_HEAD`

## Goal
At the end of this phase:
- **A1 from the app.** The Year view's **Paper** menu offers **A1 poster (print shop)**. **Print**, then **Save as PDF**, gives one 841 × 594 mm page in black and gold, with a 10 mm white border. A4 and A3 stay light, as now.
- **A1 from the command line.** `npm run poster [-- <file>]` makes the same PDF from a backup file, with no login: `poster/hrc-dublin-2027-A1.pdf` (gitignored).
- **`/?backup`** opens a backup file (or a research file) in the tab. Nothing is saved to the shared calendar.
- **A QR code** to the live site sits at the poster's top right when `VITE_SITE_URL` is set. It stays blank until the site is published (Phase 9).
- **Stronger weekend stripes** (the "Poster design" decision), shown to the user in a **print proof** for approval.

**This chat never deploys, never touches Supabase and never reads `.env.local`.**

## How to use this handoff
R6 built this phase once and verified it end to end. **The code is in four patch files** in `docs/handoffs/phase-7/`, one per step. R6's checks:
- `npm run check` after every step: 457, 462, 465 and 465 unit tests, with 0 lint warnings;
- the e2e suite after every step: 30, 30, 31 and 31 tests;
- `npm run poster` made one page at A1 size (2383.92 × 1684.08 pt), with every font embedded;
- a QR decoder read the code back from a 100 dpi picture of the PDF;
- the four patches were applied with `git apply` to a fresh checkout of `9cb6ef6`, after `npm ci` and `npm install uqr@0.1.3`. The result matched the verified code **byte for byte**, and `npm run check` was green.

How to apply them:
- **Apply each patch with `git apply docs/handoffs/phase-7/step-N.patch`**, in order, one per step.
- **Don't edit the patch files**, and don't change by hand the code they add.
- **If `git apply` refuses a patch, stop.** Don't apply it by hand. Run `git status` and `git log --oneline -3`, and report both under **Questions for Opus**. The usual cause is a tree that isn't at the R6 handoff commit.
- `package.json` and `package-lock.json` change only through the `npm install` in step 0 and the `poster` script in step 3's patch.
- The poster snapshot changes **once**, in step 4.

## Read first
- `CLAUDE.md`: all rules. These matter most here:
  - rule 1 (scope) and rule 2 (green check);
  - rule 4 (never deploy);
  - rule 5 (tokens only: the new colours are tokens);
  - rule 6 (the logo files stay untouched).
- `docs/ROADMAP.md`: the **Printing**, **Poster design** and **A1 poster** decisions, and the R6 log.
- The print system from Phase 5V: `src/views/print.ts`, `src/components/PrintControls.tsx`, and the `@media print` palette in `src/theme/tokens.css`.

## Scope (do exactly this)
0. Sync, check the baseline, install `uqr`.
1. **The A1 paper choice** (step-1.patch).
2. **The QR code** (step-2.patch).
3. **`/?backup` and `npm run poster`** (step-3.patch).
4. **The weekend tone and the new snapshot** (step-4.patch).
5. **The print proof** for the user.
6. **One screenshot** for the user.
7. **Finish.**

## Out of scope (do NOT do)
- **Deploying, Netlify, or `netlify` commands** (rule 4). The QR code's real address only exists after Phase 9.
- **Supabase:** no project, no keys, no password. `npm run poster` reads a file, never the login.
- **Reading `.env.local`.** If it exists, don't read, print or commit it.
- **The logo files** in `public/brand/` (rule 6). The poster uses them as they are.
- **Committing the PDF or the proof pictures.** `poster/` and `screenshots/` are gitignored.
- **Other design changes**, such as colours, sizes, wording, bleed or crop marks. If the user asks for one at the proof, write it under **Questions for Opus**. The only exception is the weekend tone (step 5).
- Code splitting, accessibility passes, or changes to the Supabase code: that is Phase 8.
- **White mode** (a light screen theme with a toggle): Phase 8 builds it. Don't add a toggle or change the screen palette for it, even if the user mentions it at the proof.

If something seems needed but is listed here, stop and write it under **Questions for Opus**.

## Why the code looks like this (R6 decisions)
**One way to make the A1 poster**
- **A1 is a third choice in the Year view's Paper menu.** It prints with print media, like A4 and A3. The roadmap's earlier note said to use screen media. R6 changed that, so Chrome's **Save as PDF** and `npm run poster` make the same file.
- **The light palette now applies to every paper except A1.** `App.tsx` marks `<main data-paper="A1">`. In `tokens.css` the print palette's selector is `:root:not(:has(main[data-paper='A1']))`, so A1 keeps black and gold.
- **CSS has no `A1` page keyword.** CSS names A5 to A3 only. Chrome ignores `size: A1 landscape` and prints on Letter. So `pageCss` gives A1 as `841mm 594mm`. A4 and A3 keep their keywords.
- **A 10 mm white border**, as on A4 and A3. The print shop can trim it.

**The command line**
- **`npm run poster` reads a backup file**, not the login, so no password goes into a script. It builds the page, serves the build on port 4175 (the e2e tests use 4173), opens `/?backup`, picks the file, chooses **A1** and prints.
- **`/?backup`** is a third data source next to `?sample`.
  - The rows go through the same zod checks as **Import backup**.
  - Edits stay in the tab, and the edit bar says so.
  - Without a file argument, the script uses `data/events-2027.json`: the researched events, without training.
- **Fonts** are embedded as Type 3 glyphs by Chrome. They print as sharp vectors.

**The QR code**
- **The address comes from `VITE_SITE_URL`.** zod checks that it is an `http(s)` address. A blank or bad value means no QR code, and no error.
- **`uqr`** (MIT, no dependencies, about 100 kB on disk) turns the address into a grid of modules. `qrPath.ts` draws the grid as one SVG path, so it stays a sharp vector at any size.
- **Dark modules on a white square** (the new `qr` token), on screen and on every paper. Phones read dark on light best. Error correction M copes with a smudge. A 2-module white border is enough for phones; R6's decoder read it.
- **About 4 cm across at A1**, beside the caption "Live calendar" and the site's host name.
- **The e2e build uses a fixed example address** (`playwright.config.ts`), so the snapshot is the same on every run.

**The weekend tone**
- **On the black poster:** `#1c1c1c` vanished on paper. Step 4 makes it `#262626`.
- **On A4 and A3:** `#f0f0f0` becomes `#e8e8e8`.
- The user approves the tone at the print proof (step 5).

## Files to create / change
| Step | File | What |
|---|---|---|
| 0 | `package.json`, `package-lock.json` | `uqr` 0.1.3 (through `npm install` only) |
| 1 | `src/views/print.ts` | A1 in `PAPERS`, the menu labels, the size in mm |
| 1 | `src/views/print.test.ts` | A1 tests |
| 1 | `src/components/PrintControls.tsx` | Uses the menu labels |
| 1 | `src/theme/tokens.css` | The light print palette skips A1 |
| 1 | `src/App.tsx` | `data-paper` on `<main>` |
| 1 | `e2e/print.spec.ts` | The A1 print test |
| 2 | `src/data/site.ts`, `src/data/site.test.ts` | Reads and checks `VITE_SITE_URL` |
| 2 | `src/components/poster/qrPath.ts`, `qrPath.test.ts` | The QR grid as one SVG path |
| 2 | `src/components/poster/SiteQr.tsx` | The QR code and its caption |
| 2 | `src/components/poster/PosterHeader.tsx`, `src/views/YearPoster.tsx`, `src/views/YearPoster.test.tsx` | Shows it at the top right |
| 2 | `src/App.tsx` | Reads the site address once |
| 2 | `src/theme/tokens.css` | The `qr` colour |
| 2 | `playwright.config.ts`, `.env.example` | The example address for e2e; the new setting |
| 3 | `src/data/loadData.ts`, `src/data/loadData.test.ts` | The `backup` data source (`?backup`) |
| 3 | `src/BackupFile.tsx`, `src/BackupFile.test.tsx` | The "Open a backup" screen |
| 3 | `src/Root.tsx`, `src/components/NotConnected.tsx` | The route, and a link to it |
| 3 | `src/components/EditBar.tsx`, `src/App.tsx` | The edit bar's wording for a backup |
| 3 | `scripts/poster.ts`, `package.json` | `npm run poster` |
| 3 | `tsconfig.node.json`, `eslint.config.js` | Type-check and lint `scripts/` |
| 3 | `.gitignore` | `/poster/` (anchored: a bare `poster` would also hide `src/components/poster/`) |
| 3 | `e2e/backup.spec.ts` | The `?backup` test |
| 3 | `README.md`, `CLAUDE.md` | "The A1 poster" section; `scripts/` and `?backup` |
| 4 | `src/theme/tokens.css` | The weekend tones |
| 4 | `e2e/poster.spec.ts-snapshots/year-poster-chromium-linux.png` | The new snapshot (regenerated, not from a patch) |
| 7 | `docs/ROADMAP.md` | Tick Phase 7 |

## Running the e2e tests here
- **Before every e2e run, make sure nothing serves port 4173.** Playwright reuses a server that is already running, so an old build would test old code.
- If Chromium fails to launch ("Executable doesn't exist"), don't run `playwright install`. Use the browser that is already installed:
  ```bash
  PW_CHROMIUM_PATH=/opt/pw-browsers/chromium_headless_shell npm run test:e2e
  ```
  (`ls /opt/pw-browsers` shows what is there.) `npm run poster` reads `PW_CHROMIUM_PATH` too. Use the same prefix on every e2e and poster command below.

## Steps

### 0. Sync and install
```bash
git status                     # must be clean
git log --oneline -3           # the top commit is the R6 handoff commit
npm ci
npm run check                  # baseline: 456 tests, green
npm run test:e2e               # baseline: 29 passed
npm install uqr@0.1.3
```
`package.json` must now list `"uqr": "^0.1.3"` under `dependencies`. Nothing else changes in it.
```bash
npm run check                  # still 456, green
git add -A && git commit -m "Phase 7: add uqr for the poster's QR code"
```

### 1. The A1 paper choice
```bash
git apply docs/handoffs/phase-7/step-1.patch
npm run check                  # 457 tests, green
npm run test:e2e               # 30 passed
git add -A && git commit -m "Phase 7: A1 paper choice for the Year print"
```
What changes:
- The Year view's Paper menu reads **A4**, **A3**, **A1 poster (print shop)**.
- An A1 print is one 841 × 594 mm page, black and gold. A4 and A3 are still light.
- The new e2e test, "the Year prints on one A1 page in black and gold, while A4 stays light (Phase 7)", checks the page size, the page count and the background colour of both.

### 2. The QR code
```bash
git apply docs/handoffs/phase-7/step-2.patch
npm run check                  # 462 tests, green
npm run test:e2e               # 30 passed
git add -A && git commit -m "Phase 7: QR code to the live site on the poster"
```
- **The poster snapshot still passes**, though the e2e build now shows a QR code: the code is under the test's 1% tolerance.
- **Don't update the snapshot here.** Step 4 regenerates it once, with both changes.

### 3. `/?backup` and `npm run poster`
```bash
git apply docs/handoffs/phase-7/step-3.patch
npm run check                  # 465 tests, green
npm run test:e2e               # 31 passed
npm run poster                 # builds, then writes poster/hrc-dublin-2027-A1.pdf
pdfinfo poster/hrc-dublin-2027-A1.pdf | grep -E 'Pages|Page size'
```
`pdfinfo` must print:
```
Pages:           1
Page size:       2383.92 x 1684.08 pts (A1)
```
Then:
```bash
git status --short             # no poster/ folder listed
git add -A && git commit -m "Phase 7: open a backup file (?backup) and npm run poster"
```

### 4. The weekend tone and the new snapshot
```bash
git apply docs/handoffs/phase-7/step-4.patch
npm run check                                     # 465 tests, green
npm run test:e2e -- --update-snapshots=all        # rewrites the poster snapshot
npm run test:e2e                                  # 31 passed against the new snapshot
git status --short                                # only tokens.css and the .png
```
- **Use `--update-snapshots=all`.** Plain `--update-snapshots` rewrites only failing snapshots, and both changes are under the tolerance.
- **Open `e2e/poster.spec.ts-snapshots/year-poster-chromium-linux.png` and check it:**
  - the QR code at the top right, with "LIVE CALENDAR" and `hrc-dublin-2027.example.com` beside it;
  - the Saturday and Sunday columns are a visibly lighter grey than the weekdays;
  - nothing else moved. Compare it with the old picture:
    ```bash
    mkdir -p screenshots
    git show HEAD:e2e/poster.spec.ts-snapshots/year-poster-chromium-linux.png > screenshots/old-snapshot.png
    ```
```bash
git add -A && git commit -m "Phase 7: stronger weekend tone, new poster snapshot"
```

### 5. The print proof
Make the poster from the researched events. Give the build a **placeholder** site address so the proof shows where the QR code goes:
```bash
VITE_SITE_URL=https://hrc-dublin-2027.example.com/ npm run poster
pdfinfo poster/hrc-dublin-2027-A1.pdf | grep -E 'Pages|Page size'   # as in step 3
pdffonts poster/hrc-dublin-2027-A1.pdf                              # every font "emb yes"
mkdir -p screenshots/phase-7
pdftoppm -r 24 -png -singlefile poster/hrc-dublin-2027-A1.pdf screenshots/phase-7/a1-whole
pdftoppm -r 100 -png -singlefile -x 0 -y 0 -W 1400 -H 900 poster/hrc-dublin-2027-A1.pdf screenshots/phase-7/a1-top-left
pdftoppm -r 100 -png -singlefile -x 2000 -y 0 -W 1350 -H 700 poster/hrc-dublin-2027-A1.pdf screenshots/phase-7/a1-top-right
```
If `pdftoppm` is missing, send the PDF itself instead of the three pictures.

Look at each picture yourself first:
- the whole poster is black and gold, inside a thin white border;
- the logo and the title are at the top left;
- the QR code and its caption are at the top right;
- the weekend columns show.

Then send the three pictures **and the PDF** to the user. Ask:
- **The weekend tone:** are Saturdays and Sundays clear enough? The stripes were `#1c1c1c` and are now `#262626`. Should they stay, get stronger or get softer?
- Does anything else need to change before the print shop? Record the answer only (see Out of scope).

Tell them two things:
- **This proof's QR code points to a placeholder address.** Don't print it for real. The real poster is made after Phase 9, with the real address in `VITE_SITE_URL`.
- **For the A4 or A3 prints,** they can check the new light weekend tone from the app: Year view, Paper, then Print.

**If the user wants another weekend tone:**
1. Change only the `--color-weekend` value that step 4 set (the first one in `tokens.css`, outside `@media print`).
   - Stay between `#1c1c1c` and `#3a3a3a`. A higher value shows more on the black poster.
   - Change it in steps of `#060606`, for example `#2c2c2c` for "a bit stronger".
2. Run `npm run check`, then `npm run test:e2e -- --update-snapshots=all`, then `npm run test:e2e`.
3. Make the proof again and send the new pictures.
4. Commit `Phase 7: weekend tone <value> (user)`.

If the user doesn't answer in this chat, keep `#262626` and put the question in your report.

### 6. One screenshot for the user
Start `npm run preview` (port 4173) in the background. Write a short Playwright script (don't commit it). It saves `screenshots/phase-7/open-a-backup.png` from `http://localhost:4173/?backup`, at a 1600 × 1200 viewport with deviceScaleFactor 2, after the **Backup file** field is visible. Look at it, then send it. Stop the server.

### 7. Finish
- Tick Phase 7 in `docs/ROADMAP.md`. Commit `Phase 7: A1 poster, print proof, QR code`, then push.
- Check CI.
  - If only the poster snapshot fails in CI, and the diff is anti-aliasing on text edges, you may raise its `maxDiffPixelRatio` to at most `0.03` and say so.
  - Never skip a test or delete the baseline.

## Done when (all must be true)
- [ ] The step 0 baseline was green, with 456 unit tests and 29 e2e tests
- [ ] All four patches applied with `git apply`, unedited
- [ ] `npm run check` passes with 465 tests and 0 lint warnings
- [ ] `npm run test:e2e` passes (31 tests), and the poster snapshot changed only in step 4 (or in step 5, for the user's tone)
- [ ] `npm run poster` writes one page at A1 size, with every font embedded
- [ ] `uqr` is the only new dependency, and no files changed outside the table above
- [ ] `git status` shows no `poster/`, `screenshots/` or `.env.local`
- [ ] The proof was sent, and the weekend tone is approved or listed in the report
- [ ] CI is green on the pushed commit

## Report (end of chat)
1. What was done: a short bullet list.
2. The last 15 lines of `npm run check`, the e2e summary line, and the `pdfinfo` lines.
3. What you sent, and the user's feedback on the proof.
4. **Questions for Opus:**
   - any patch that didn't apply, or any deviation, and why;
   - any `maxDiffPixelRatio` change;
   - the weekend tone, if the user didn't answer;
   - every other change the user asked for at the proof.
5. Tick the box in `docs/ROADMAP.md`, commit and push.
6. Final line. Put **your own branch name** where it says `<your branch>`:
   **"Next: switch to Opus 5.5 / xhigh, open a new chat, paste: `Do Phase 8 per docs/ROADMAP.md: review Phase 7 with /code-review, build the white mode toggle, then the final hardening. If scripts/poster.ts is missing, first run: git fetch origin <your branch> && git merge --ff-only FETCH_HEAD`"**
