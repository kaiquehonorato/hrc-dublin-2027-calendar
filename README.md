# 2027 Business Calendar: Hard Rock Cafe Dublin

Internal business calendar for 2027. See `CLAUDE.md` and `docs/ROADMAP.md`.

## Requirements

Node 22 (see `.nvmrc`; `package.json` `engines` lists the supported range). The test tooling does not run on Node 20.

## Commands

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Local dev server |
| `npm run check` | Typecheck + lint + unit tests + build. Must pass before every commit. |
| `npm run test` | Unit tests (Vitest) |
| `npm run test:e2e` | End-to-end tests (Playwright) |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run poster -- <file>` | The A1 poster as a PDF, from a backup file (see below) |

## Data

- `/` opens the team's shared calendar in Supabase, behind the team login. Without Supabase settings it says "Not connected yet".
- `/?sample` opens the obviously fake sample data (`data/sample-*.json`). Edits stay in that browser tab. The tests and the visual snapshot use it.
- `/?backup` opens a backup file from the Dashboard, or a research file, in that browser tab. Nothing is saved to the shared calendar. It is for printing the poster without logging in.
- `data/events-2027.json` and `data/trainings-2027.json` are the researched data. They are imported into Supabase once (see below), not bundled into the page.

## White mode

The **White mode** button in the top bar switches the screen between black and gold and a white style, the same light colours as the A4 and A3 prints. Each device remembers the choice. Prints never change with it: A4 and A3 are always light, and the A1 poster is always black and gold.

## The A1 poster

The Year view prints on A4, A3 or **A1 poster (print shop)**. A4 and A3 use the light, ink-saving style. A1 keeps the black and gold, with a 10 mm white border.

- **From the calendar:** open the Year view, choose **A1 poster (print shop)**, then **Print** and **Save as PDF**. Chrome or Edge makes a vector PDF at 841 × 594 mm. The print follows the show/hide switches, so turn them all on first.
- **From the command line:** export a backup from the Dashboard, then run `npm run poster -- ~/Downloads/hrc-dublin-2027-backup-2027-01-10.json`. It writes `poster/hrc-dublin-2027-A1.pdf`. Without a file it uses `data/events-2027.json`, the researched events without training.
- **QR code:** set `VITE_SITE_URL` in `.env.local` to the live site's address (after publishing), and the poster shows a QR code to it at the top right. The page must be built again (`npm run build`, or `npm run poster`) to pick it up.
- Chrome embeds the fonts as Type 3 glyphs: they print as sharp vectors. If a print shop asks for outlined fonts, its software can convert them.

## Playwright locally

Playwright uses its own browser by default. If Chromium fails to launch, point it at a
preinstalled binary and run the tests again:

```bash
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:e2e
```

`npm run poster` reads `PW_CHROMIUM_PATH` too.

## Environment

Copy `.env.example` to `.env.local` and fill in the values. `docs/supabase-setup.md` explains where each one comes from and how to set up the Supabase project. Never commit `.env.local`.

The end-to-end tests always build with the Supabase settings blank, so they use the sample data only.
