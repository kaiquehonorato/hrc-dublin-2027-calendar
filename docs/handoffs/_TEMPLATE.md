# Phase N: <name>

**Model:** <Haiku 5.5 / high | Sonnet | Opus 5.5 / xhigh>
**Opening line to paste in a new chat:** `Read docs/handoffs/phase-N.md and execute it exactly.`

## Goal
One or two sentences: what exists at the end that didn't before.

## Read first
- `CLAUDE.md` (rules)
- Files the phase builds on

## Scope (do exactly this)
- Bullet list of deliverables

## Out of scope (do NOT do)
- Bullet list. If something seems needed but is listed here, stop and ask.

## Files to create / change
- `path`: purpose

## Steps
1. Numbered, concrete steps. Exact packages, versions and commands where it matters.

## Done when (all must be true)
- [ ] `npm run check` passes
- [ ] Specific, checkable outcomes

## Report (end of chat)
1. What was done: a short bullet list.
2. Output of `npm run check` (last lines).
3. Screenshots sent to the user, if the phase touches UI.
4. Anything skipped or uncertain, listed under **Questions for Opus**.
5. Tick the box in `docs/ROADMAP.md`, commit and push.
6. Final line: **"Next: switch to <model/effort>, open a new chat, paste: `<opening line>`"**
