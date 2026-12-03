# Phase 1: Scaffold + Safety Net

**Model:** Haiku 5.5, effort high
**Opening line to paste in a new chat:** `Read docs/handoffs/phase-1.md and execute it exactly.`
**Also in that chat:** upload the Hard Rock Cafe Dublin logo file (an SVG is best; otherwise a PNG at least 2000 px wide).

## Goal
Set up a working Vite + React + TypeScript app with a full safety net:
- strict types, lint, unit tests, e2e tests and CI,
- one command, `npm run check`, that proves nothing is broken,
- brand design tokens,
- validated domain schemas for **events** and **trainings**.

It shows no real calendar UI yet. That comes in Phase 2.

## Read first
- `CLAUDE.md`: rules. Follow them all.
- `docs/ROADMAP.md`: the "Data model" and "Safety net" sections.

## Scope (do exactly this)
1. Scaffold the app in the repo root (not a subfolder).
2. Add tooling: TypeScript strict, ESLint, Vitest + Testing Library, Playwright, Tailwind CSS v4.
3. Add the `npm run check` script and a GitHub Actions CI workflow.
4. Add design tokens (`src/theme/tokens.css`) with the black and gold palette and the impact scale.
5. Add domain types + zod schemas for `Event` and `Training`, with unit tests.
6. Add a placeholder home page: logo, the title "2027 Business Calendar" and a "Coming soon" line, styled with the tokens. Add one e2e test that the page loads.
7. Add an app-wide error boundary.
8. Add `.env.example`, a `.gitignore` that covers `.env.local`, `node_modules`, `dist`, `test-results` and `playwright-report`, and a `README.md` with the commands.

## Out of scope (do NOT do)
- Calendar views, drag and drop, Supabase, printing, event research. These are later phases.
- Any Netlify command or config beyond the `netlify.toml` below. **Never deploy.**
- Extra libraries not listed here.

## Files to create / change
- `package.json`, `tsconfig*.json`, `vite.config.ts`, `eslint.config.js`, `playwright.config.ts`, `vitest` config (inside `vite.config.ts`)
- `src/main.tsx`, `src/App.tsx`, `src/components/ErrorBoundary.tsx`
- `src/theme/tokens.css`, `src/index.css`
- `src/domain/types.ts`, `src/domain/schemas.ts`, `src/domain/schemas.test.ts`
- `e2e/smoke.spec.ts`
- `.github/workflows/ci.yml`
- `netlify.toml`, `.env.example`, `.gitignore`, `README.md`
- `public/brand/` (the logo the user uploads)
- `docs/ROADMAP.md`: tick Phase 1

## Steps
1. `npm create vite@latest . -- --template react-ts`
   - If the folder is not empty, scaffold into `/tmp/scaffold`, then copy the files in without overwriting `CLAUDE.md` or `docs/`.
   - Then `npm install`.
2. Install the runtime libraries: `npm i date-fns zod`. **@dnd-kit and Supabase come later; don't install them yet.**
3. Install the dev tooling:
   - Tailwind: `npm i -D tailwindcss @tailwindcss/vite`, then add `tailwindcss()` to the plugins in `vite.config.ts`.
   - Testing: `npm i -D vitest jsdom @testing-library/react @testing-library/jest-dom @playwright/test`.
4. Make TypeScript strict. In `tsconfig.app.json` set `"strict": true`, `"noUncheckedIndexedAccess": true` and `"noUnusedLocals": true`.
5. Set up Vitest in `vite.config.ts`:
   - `test: { environment: 'jsdom', globals: true, include: ['src/**/*.test.{ts,tsx}'] }`
   - Add `/// <reference types="vitest/config" />` at the top.
6. Set up Playwright in `playwright.config.ts`:
   - `testDir: 'e2e'`, `use.baseURL: 'http://localhost:4173'`
   - `webServer: { command: 'npm run build && npm run preview -- --port 4173', port: 4173, reuseExistingServer: !process.env.CI }`, chromium project only, `trace: 'off'`.
   - If the browser fails to launch locally, add `launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH }` and run with `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium`. **Do not** run `playwright install` locally.
7. Add these scripts to `package.json`:
   ```json
   "dev": "vite",
   "build": "tsc -b && vite build",
   "preview": "vite preview",
   "typecheck": "tsc -b --noEmit",
   "lint": "eslint . --max-warnings 0",
   "test": "vitest run",
   "test:e2e": "playwright test",
   "check": "npm run typecheck && npm run lint && npm run test && npm run build"
   ```
   If `tsc -b --noEmit` errors because of project references, use `tsc -p tsconfig.app.json --noEmit` instead.
8. Write the tokens in `src/theme/tokens.css` using a Tailwind v4 `@theme` block. These are provisional:
   - `--color-ink: #0A0A0A` (page black), `--color-panel: #141414`, `--color-line: #2A2A2A`
   - `--color-gold: #E3B26A` (**provisional: sample the real value from the logo's "DUBLIN" letters**; see step 9), `--color-gold-soft`, `--color-gold-deep`
   - `--color-bone: #F5F1E8` (text)
   - Impact scale: `--color-impact-low`, `--color-impact-medium`, `--color-impact-high` and `--color-impact-peak`. These are gold at roughly 20%, 45%, 75% and 100% intensity over black.
   - `--color-training: #8FB3C9`, a cool steel blue so training stands apart from gold events.
   - `--color-gap`: a subtle dotted or outline style for opportunity gaps.
   - Fonts: system stacks for now. Phase 2 picks the brand fonts.

   Import `tokens.css` from `src/index.css` after `@import "tailwindcss";`. Body: `bg-ink text-bone`.
9. **Logo**: save the user's upload to `public/brand/hrc-dublin-logo.svg` (or `.png`). Never redraw or download a logo.
   - If the file is a PNG, sample the gold with Python: `python3 -I -c "from PIL import Image; ..."`. Take the most common pixel colour that is neither near-black nor near-white. Put that value in `--color-gold` and note it in the report.
   - If no logo has been uploaded, stop at this step and ask the user for it. Don't continue with a fake logo.
10. Domain, in `src/domain/types.ts` + `schemas.ts`. Write the zod schemas first and infer the types with `z.infer`.
    - `Impact = 'low'|'medium'|'high'|'peak'`
    - `EventStatus = 'confirmed'|'tbc'|'placeholder'`
    - `EventCategory = 'concert'|'sport'|'festival'|'holiday'|'conference'|'cruise'|'tourism_peak'|'hrc_promo'|'private_event'`
    - `EventSchema`: `id` (string uuid), `title` (1–120 chars), `start_date` / `end_date` (ISO `YYYY-MM-DD`, within 2027), `category`, `venue?`, `impact`, `status`, `expected_attendance?` (int ≥ 0), `source_url?` (url), `notes?`, `updated_by?`, `updated_at?`, `deleted_at?` (nullable).
      Refinements:
      - `end_date >= start_date`,
      - `status === 'confirmed'` **requires** `source_url`, except for `holiday` and `hrc_promo`.
    - `Department = 'FOH'|'BOH'|'Bar'|'Rock Shop'|'Management'|'All'`
    - `TrainingStatus = 'planned'|'confirmed'|'done'|'cancelled'`
    - `TrainingSchema`: `id`, `title`, `department`, `trainer` (string), `date` (2027 ISO), `start_time` / `end_time` (`HH:mm`, end after start), `location?`, `capacity?` (int > 0), `attendees` (string[], default []), `mandatory` (boolean, default false), `status`, `notes?`, `updated_by?`, `updated_at?`, `deleted_at?`.
    - Export `parseEvents(input: unknown): { valid: Event[]; errors: {index:number; message:string}[] }` and the same for `parseTrainings`. They must **never throw**.
11. Tests in `src/domain/schemas.test.ts`. Write at least 12 tests covering:
    - valid event,
    - end before start (rejected),
    - date outside 2027 (rejected),
    - confirmed concert without `source_url` (rejected),
    - confirmed holiday without `source_url` (accepted),
    - TBC without a source (accepted),
    - bad impact value (rejected),
    - valid training,
    - training end time before start time (rejected),
    - bad department (rejected),
    - `parseEvents` with mixed valid and invalid input returns both lists and doesn't throw,
    - `parseTrainings` with non-array input returns an error and doesn't throw.
12. `ErrorBoundary.tsx`: a class component that shows a black and gold "Something went wrong. Reload" panel. Wrap `<App/>` in it in `main.tsx`.
13. `App.tsx`: centred logo (`<img src="/brand/…" alt="Hard Rock Cafe Dublin">`), an `h1` "2027 Business Calendar", and a gold rule line. Tailwind classes only; no raw hex values.
14. Write `e2e/smoke.spec.ts`: the page loads, the `h1` is visible and the logo image has loaded (`naturalWidth > 0`).
15. Write `.github/workflows/ci.yml`. On push and pull_request, on ubuntu-latest with Node 20:
    - `npm ci`
    - `npm run check`
    - `npx playwright install --with-deps chromium`
    - `npm run test:e2e`
    - upload `playwright-report` on failure.
16. Write `netlify.toml` with:
    - `[build] publish = "dist"` and `command = "npm run build"`,
    - headers for `/*`: `X-Robots-Tag: noindex, nofollow`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`,
    - an SPA redirect `/* /index.html 200`.

    This is config only. **No deploy.**
17. `.env.example`: `VITE_SUPABASE_URL=` and `VITE_SUPABASE_ANON_KEY=`, with a comment saying they are used in Phase 6.
18. Run `npm run check` and `npm run test:e2e`. Fix until both are green, but never weaken a test or lint rule to get there.
19. Take a screenshot of the home page with Playwright (deviceScaleFactor 2) and send it to the user.
20. Tick Phase 1 in `docs/ROADMAP.md`. Commit with the message `Phase 1: scaffold + safety net`, then push.

## Done when (all must be true)
- [ ] `npm run check` passes with 0 lint warnings
- [ ] `npm run test:e2e` passes
- [ ] ≥ 12 schema unit tests pass
- [ ] The logo is in `public/brand/` and the gold token is sampled from it
- [ ] No raw hex values in `src/**/*.tsx`. Check: `grep -rn "#[0-9a-fA-F]\{3,6\}" src --include=*.tsx` → empty
- [ ] CI workflow file present, and pushed
- [ ] Screenshot sent to the user

## Report (end of chat)
1. A bulleted list of what was done, and the sampled gold hex value.
2. The last 15 lines of `npm run check` output.
3. **Questions for Opus**: anything skipped, any deviation, any doubt.
4. Final line:
   **"Next: switch to Opus 5.5 / xhigh, open a new chat, paste: `Review Phase 1 per docs/ROADMAP.md, run /code-review, then write docs/handoffs/phase-2.md.`"**
