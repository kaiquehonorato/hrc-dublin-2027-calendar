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

## Data

- `/` opens the team's shared calendar in Supabase, behind the team login. Without Supabase settings it says "Not connected yet".
- `/?sample` opens the obviously fake sample data (`data/sample-*.json`). Edits stay in that browser tab. The tests and the visual snapshot use it.
- `data/events-2027.json` and `data/trainings-2027.json` are the researched data. They are imported into Supabase once (see below), not bundled into the page.

## Playwright locally

Playwright uses its own browser by default. If Chromium fails to launch, point it at a
preinstalled binary and run the tests again:

```bash
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:e2e
```

## Environment

Copy `.env.example` to `.env.local` and fill in the values. `docs/supabase-setup.md` explains where each one comes from and how to set up the Supabase project. Never commit `.env.local`.

The end-to-end tests always build with the Supabase settings blank, so they use the sample data only.
