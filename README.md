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

- `/` shows the live data in `data/events-2027.json` and `data/trainings-2027.json`.
- `/?sample` shows the obviously fake sample data (`data/sample-*.json`). The visual snapshot test uses it.

## Playwright locally

Playwright uses its own browser by default. If Chromium fails to launch, point it at a
preinstalled binary and run the tests again:

```bash
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run test:e2e
```

## Environment

Copy `.env.example` to `.env.local` and fill in the values. Those are used from Phase 6 (Supabase).
