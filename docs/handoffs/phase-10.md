# Phase 10: The first real Supabase test, then redeploy with it

**Model:** Sonnet 5.5, effort high (live services and the user's own accounts: judgement matters more than speed)
**Opening line to paste in a new chat:** `Read docs/handoffs/phase-10.md and execute it. If that file is missing, first run: git fetch origin <phase-9 branch> && git merge --ff-only FETCH_HEAD`

Add the word **publish** to that message yourself when you want the site redeployed. Without it, the chat stops after the Supabase test.

## Goal
At the end of this phase:
- **The shared calendar works against the real Supabase project.** Log in, "Who's here?", two tabs editing the same row, import, export and log out all work (the R6 checklist).
- **The live site from Phase 9 opens the shared calendar.** It is rebuilt on the user's computer from their `.env.local` and deployed with `netlify deploy --prod --dir=dist`. No Netlify build ran.

## The two gates (CLAUDE.md rule 4)
1. **Supabase must be set up first** (`docs/supabase-setup.md`, steps 1 to 7). Ask the user in one line whether it is. If not, stop: there is nothing to test.
2. **Deploy only if the user's own message in this chat says "publish".** Without it, do steps 0 and 1 only, then stop and report.

## Read first
- `CLAUDE.md`: rules 4 (deploy) and 8 (secrets).
- `docs/ROADMAP.md`: the **Supabase** and **Stale drawer** decisions, and the Phase 9 log (the site address and the route used).
- `docs/supabase-setup.md`.

## Where things run
- **`.env.local` exists only on the user's computer.** It holds the Supabase settings and `VITE_SITE_URL`. Never read, print or commit it, and never ask for its values in chat.
- So **the test, the build and the deploy run on the user's computer.** Attach the project folder if you can (`list_computer_folders`, then `request_computer_folder`). Otherwise give the user the exact commands one step at a time, and wait for their output.
- The user types the team password, never Claude. The anon key ends up in the built page by design, because row-level security protects the data. It never goes in the repo.
- **The Netlify login is the user's** (`npx netlify-cli login`, which opens a browser). If Phase 9 used the cloud route, the user logs in on their computer now.

## Scope (do exactly this)
0. **Sync and check:** `git status` clean, `npm ci`, `npm run check` (493 unit tests), `npm run test:e2e` (39). In a cloud container, prefix e2e with `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium_headless_shell`.
1. **The first real Supabase test**, on the user's computer with `npm run dev`. Walk the user through each check and record pass or fail:
   1. log in; a wrong password says so;
   2. "Who's here?" with a new name; the name shows in the app bar;
   3. edit an event and reload: it is still changed, and the Dashboard's recent changes show it with the name;
   4. **two tabs**: open the same event's drawer in tab A, then change and save it in tab B. Save in tab A. Tab A must keep the drawer open with "Not saved: someone else changed …", per the Stale drawer decision (accepted by the user on 5 Dec 2026);
   5. Export backup, then Import backup of the same file: it says "0 new, 0 changed";
   6. Log out ends this tab only; the other tab keeps working.
   - If a step fails, stop and report it under **Questions for Opus** with the exact message. Don't change code for it in this chat.
2. **Rebuild** on the user's computer: `npm run check`. `.env.local` must still have `VITE_SITE_URL` from Phase 9; the user checks that themselves.
   - Then `npm run preview`: `/` must show the login page, not "Not connected yet".
3. **Deploy** to the existing site: `npx netlify-cli link --name <name>`, then `npx netlify-cli deploy --prod --dir=dist`.
   - **One production deploy.** If something is wrong, fix it locally and ask the user before deploying again (credits).
4. **Check the live site:**
   - `/` shows the login page, and the user logs in once to confirm;
   - `curl -sI` still shows `X-Robots-Tag: noindex, nofollow`;
   - a deep link such as `/?view=month&month=6` loads.
5. **A fresh A1 poster (if the user wants one):** `npm run poster -- <a fresh Export backup>`. The QR code is unchanged from Phase 9. Check `pdfinfo` (1 page, 2383.92 × 1684.08 pts) and send the PDF.
6. **Finish:**
   - Tick Phase 10 in `docs/ROADMAP.md` and add a short Phase 10 log: the six test results and the deploy id.
   - Commit and push to this chat's branch.

## Out of scope (do NOT do)
- Netlify builds, deploy previews from git, or a second production deploy without asking.
- Changing code, tokens, tests or Supabase migrations. A failure goes under **Questions for Opus**.
- Reading `.env.local`, or any key or password in chat.
- The `service_role` key, anywhere.

## Done when (all must be true)
- [ ] The step 0 baseline was green
- [ ] The six real-Supabase checks passed (or the failures are reported)
- [ ] One production deploy, built locally; no Netlify build ran
- [ ] The live site shows the login, sends `noindex`, and deep links load
- [ ] `docs/ROADMAP.md` updated, committed and pushed

## Report (end of chat)
1. What was done: a short bullet list.
2. The six test results and the deploy id.
3. **Questions for Opus**: failures, and anything the user asked to change.
4. Final line: **"Next: switch to Opus 5.5 / xhigh, open a new chat, paste: `Review Phases 9 and 10 per docs/ROADMAP.md. If that file is missing, first run: git fetch origin <this chat's branch> && git merge --ff-only FETCH_HEAD`"**
