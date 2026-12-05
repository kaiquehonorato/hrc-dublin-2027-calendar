# Phase 9: The first real Supabase test, then publish to Netlify

**Model:** Sonnet 5.5, effort high (live services and the user's own accounts: judgement matters more than speed)
**Opening line to paste in a new chat:** `Read docs/handoffs/phase-9.md and execute it. If that file is missing, first run: git fetch origin ccr-508d5ee9-a0yo5p && git merge --ff-only FETCH_HEAD`

Add the word **publish** to that message yourself when you want the site deployed. Without it, the chat stops after the Supabase test.

## Goal
At the end of this phase:
- **The shared calendar works against the real Supabase project**: log in, "Who's here?", two tabs editing the same row, import, export, log out (the R6 checklist).
- **The site is live on Netlify**, built on the user's computer from their `.env.local`, deployed with `netlify deploy --prod --dir=dist`. No Netlify build ran.
- **The A1 poster PDF has the real QR address**, made after the site exists.

## The two gates (CLAUDE.md rule 4)
1. **Deploy only if the user's own message in this chat says "publish".** The opening line doesn't contain it: the user adds it. Without it, do steps 0 to 2 only, then stop and report.
2. **Supabase must be set up first** (`docs/supabase-setup.md`, steps 1 to 7). Ask the user in one line whether it is. If not, stop: the site would only say "Not connected yet".

## Read first
- `CLAUDE.md`: rules 4 (deploy), 6 (logo), 8 (secrets).
- `docs/ROADMAP.md`: the **Supabase**, **A1 poster**, **White mode** and **Stale drawer** decisions, the Phase 8 log and its **Open questions for the user**.
- `docs/supabase-setup.md` and `netlify.toml` (already has the `noindex` headers, the SPA redirect and `ignore = "exit 0"`).

## Where things run
- **`.env.local` exists only on the user's computer.** Never read, print or commit it, and never ask for its values in chat.
- So **the build and the deploy run on the user's computer.** In a cloud session, ask to attach the project folder on their computer (Remote Control; the tools are `list_computer_folders`, then `request_computer_folder`). If no computer can be attached, give the user the exact commands to run themselves, one step at a time, and wait for their output.
- **The Netlify login is the user's.** They run `npx netlify-cli login` themselves (it opens a browser). Never ask for a Netlify token in chat.
- `netlify-cli` runs through `npx`. Don't add it to `package.json`.

## Scope (do exactly this)
0. Sync and check: `git status` clean, `npm ci`, `npm run check` (493 tests), `npm run test:e2e` (39). In this container, prefix e2e with `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium_headless_shell`.
1. **Ask the user the three open questions** in the Phase 8 log (weekend tone, stale drawer, Supabase). Record the answers; change nothing for them in this chat except what step 5 allows.
2. **The first real Supabase test**, on the user's computer with `npm run dev`. The user types the team password, never Claude. Walk them through, and record pass or fail for each:
   1. log in; a wrong password says so;
   2. "Who's here?" with a new name; the name shows in the app bar;
   3. edit an event; reload; it is still changed; the Dashboard's recent changes show it with the name;
   4. **two tabs**: open the same event's drawer in tab A, change and save it in tab B; save in tab A. Tab A must keep the drawer open with "Not saved: someone else changed …" (the Stale drawer decision);
   5. Export backup; Import backup of the same file says "0 new, 0 changed";
   6. Log out ends this tab only; the other tab keeps working.
   - If a step fails, stop and report it under **Questions for Opus** with the exact message. Don't change code for it in this chat.
3. **The site address.** Ask the user for the Netlify site name (for example `hrc-dublin-2027`). The address is `https://<name>.netlify.app/`. The user adds `VITE_SITE_URL=https://<name>.netlify.app/` to their `.env.local` themselves.
4. **Build and deploy** on the user's computer:
   ```bash
   npm run check
   npx netlify-cli login                      # the user, once
   npx netlify-cli sites:create --name <name> # only if the site doesn't exist yet
   npx netlify-cli link --name <name>
   npx netlify-cli deploy --prod --dir=dist
   ```
   - `npm run check` builds `dist/` with `.env.local`. Never `netlify deploy --build`, never connect the repository to Netlify for builds.
   - **One production deploy.** If something is wrong, fix it locally and ask the user before deploying again (credits).
5. **Check the live site** (Playwright or the user's browser): it loads, says the login page, `X-Robots-Tag: noindex, nofollow` is in the response headers (`curl -sI`), a deep link like `/?view=month&month=6` loads (the redirect), white mode toggles. The user logs in once to confirm.
6. **The real A1 poster**: on the user's computer, `npm run poster -- <a fresh Export backup>`. Check `pdfinfo` (1 page, 2383.92 × 1684.08 pts) and that the QR code opens the live site from a phone. Send the PDF to the user. If they asked for another weekend tone in step 1, follow Phase 7's tone steps (step 5 of `phase-7.md`) before making it.
7. **Finish**: tick Phase 9 in `docs/ROADMAP.md`, add a short Phase 9 log (the six test results, the site address, the deploy id), commit and push to this chat's branch.

## Out of scope (do NOT do)
- Netlify builds, deploy previews from git, or a second production deploy without asking.
- Changing code, tokens or tests. A failure goes under **Questions for Opus**.
- Reading `.env.local`, or any key or password in chat. The anon key may appear in the built page (by design), never in the repo.
- The `service_role` key, anywhere.

## Done when (all must be true)
- [ ] The step 0 baseline was green
- [ ] The six real-Supabase checks passed (or the failures are reported)
- [ ] One production deploy, built locally; no Netlify build ran
- [ ] The live site sends `noindex`, and deep links load
- [ ] The A1 poster's QR code opens the live site
- [ ] `docs/ROADMAP.md` updated, committed and pushed

## Report (end of chat)
1. What was done: a short bullet list.
2. The six test results, the site address and the deploy id.
3. The user's answers to the open questions.
4. **Questions for Opus**: failures, and anything the user asked to change.
5. Final line: **"Next: switch to Opus 5.5 / xhigh, open a new chat, paste: `Review Phase 9 per docs/ROADMAP.md and apply the user's answers to the Phase 8 open questions.`"**
