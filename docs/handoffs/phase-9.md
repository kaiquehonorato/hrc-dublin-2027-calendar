# Phase 9: Publish to Netlify (without Supabase yet)

**Model:** Sonnet 5.5, effort high (the user's own accounts: judgement matters more than speed)
**Opening line to paste in a new chat:** `Read docs/handoffs/phase-9.md and execute it. If that file is missing, first run: git fetch origin ccr-508d5ee9-a0yo5p && git merge --ff-only FETCH_HEAD`

Add the word **publish** to that message yourself when you want the site deployed. Without it, the chat stops after step 1.

## Why this phase looks like this (user, 5 Dec 2026)
The user publishes first and sets up Supabase later. So this phase:
- puts the site online at its final address, so the A1 poster's QR code can point to it;
- deploys a build **without Supabase settings**. Until Phase 10, `/` shows "Not connected yet" and offers the sample data, and `/?backup` opens a backup file in the tab.
- **What goes online:** the app's code and the fake sample data. The researched events (`data/events-2027.json`) are not in the build, and the build holds no key or password.
- **The cost:** Phase 10 deploys once more, with the Supabase settings. That makes two production deploys in total, both planned.

## The gate (CLAUDE.md rule 4)
**Deploy, and create the Netlify site, only if the user's own message in this chat says "publish".** The opening line doesn't contain it; the user adds it. Without it, do steps 0 and 1 only, then stop and report.

## Read first
- `CLAUDE.md`: rules 4 (deploy), 6 (logo) and 8 (secrets).
- `docs/ROADMAP.md`: the **A1 poster** and **White mode** decisions, and the Phase 8 log with the user's answers.
- `netlify.toml`. It already has the `noindex` headers, the SPA redirect and `ignore = "exit 0"`.

## Where things run
The build needs no secret in this phase, only `VITE_SITE_URL`, which is the public address. **The Netlify login is the user's.** Ask the user in one line which route they want:
- **A. Their computer.** Attach the project folder if you can (`list_computer_folders`, then `request_computer_folder`). Otherwise give the user the exact commands one step at a time, and wait for their output. The user runs `npx netlify-cli login` themselves (it opens a browser).
  - **`.env.local` is theirs.** Never read, print or commit it. The user adds the `VITE_SITE_URL` line themselves, and must leave the Supabase lines blank for now. Step 5 checks this on the live site.
- **B. This cloud session** (untested). The user creates a Netlify personal access token: Netlify, User settings, Applications. They save it through the secure credential form (`request_credential`, host `api.netlify.com`). It must never be pasted in chat. Give `NETLIFY_AUTH_TOKEN` a dummy value; the proxy puts in the real one.
  - Build with `VITE_SITE_URL=https://<name>.netlify.app/` in the command's environment. Create no `.env.local`.
  - If the network refuses any step, stop and switch to route A. Don't change the environment's network settings for this.
  - The saved token stays on the environment until the user removes it in its settings. Tell them so.
- `netlify-cli` runs through `npx`. Don't add it to `package.json`.

## Scope (do exactly this)
0. **Sync and check:** `git status` clean, `npm ci`, `npm run check` (493 unit tests), `npm run test:e2e` (39). In a cloud container, prefix e2e and `npm run poster` with `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium_headless_shell`.
1. **The site name.** Ask the user for the Netlify site name, for example `hrc-dublin-2027`. The address is `https://<name>.netlify.app/`. Then ask which route (A or B) they want.
   - Without "publish", stop here and report.
2. **Build:** `npm run check` with `VITE_SITE_URL` set (route A: in `.env.local`; route B: in the command).
   - Before deploying, check the build with `npm run preview`. `/` must say "Not connected yet". If it shows the login instead, `.env.local` has Supabase settings: stop and ask the user. That deploy belongs to Phase 10.
3. **Deploy**, on the route chosen:
   ```bash
   npx netlify-cli login                      # route A only, the user, once
   npx netlify-cli sites:create --name <name> # only if the site doesn't exist yet
   npx netlify-cli link --name <name>
   npx netlify-cli deploy --prod --dir=dist
   ```
   - Never `netlify deploy --build`, and never connect the repository to Netlify for builds.
   - **One production deploy.** If something is wrong, fix it locally and ask the user before deploying again (credits).
4. **The real A1 poster:** `npm run poster`. It prints `data/events-2027.json` by default, the researched data, with the QR code from `VITE_SITE_URL`.
   - Check `pdfinfo`: 1 page, 2383.92 × 1684.08 pts.
   - Check that the QR code decodes to the site address, with a phone or a QR decoder.
   - Send the PDF to the user. Once Supabase holds the team's edits (Phase 10), a newer poster comes from an Export backup. The QR code stays the same.
5. **Check the live site.** Use Playwright or the user's browser:
   - it loads, and `/` says "Not connected yet";
   - `/?sample` shows the sample poster;
   - `curl -sI https://<name>.netlify.app/` shows `X-Robots-Tag: noindex, nofollow`;
   - a deep link such as `/?sample&view=month&month=6` loads (the redirect);
   - white mode toggles.
6. **Finish:**
   - Tick Phase 9 in `docs/ROADMAP.md` and add a short Phase 9 log: the site address, the deploy id, the route and the step 5 results.
   - In `docs/handoffs/phase-10.md`, replace `<phase-9 branch>` in the opening line with this chat's branch.
   - Commit and push to this chat's branch.

## Out of scope (do NOT do)
- Supabase in any form. The user sets it up later (`docs/supabase-setup.md`), and Phase 10 tests it.
- Netlify builds, deploy previews from git, or a second production deploy without asking.
- Changing code, tokens or tests. A failure goes under **Questions for Opus**.
- Reading `.env.local`, or any key, token or password in chat.

## Done when (all must be true)
- [ ] The step 0 baseline was green
- [ ] One production deploy, built without Supabase settings; no Netlify build ran
- [ ] The live site sends `noindex`, says "Not connected yet" at `/`, and deep links load
- [ ] The A1 poster's QR code decodes to the live site
- [ ] `docs/ROADMAP.md` and the Phase 10 opening line updated, committed and pushed

## Report (end of chat)
1. What was done: a short bullet list.
2. The site address, the deploy id, the route and the step 5 results.
3. **Questions for Opus**: failures, and anything the user asked to change.
4. Final line: **"Next: when Supabase is set up (`docs/supabase-setup.md`, steps 1 to 7), switch to Sonnet 5.5 / high, open a new chat, paste: `Read docs/handoffs/phase-10.md and execute it. If that file is missing, first run: git fetch origin <this chat's branch> && git merge --ff-only FETCH_HEAD`, and add the word publish yourself for the redeploy."**
