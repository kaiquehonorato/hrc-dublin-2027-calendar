# Setting up the shared calendar (Supabase)

The calendar keeps its data in a Supabase project: one Postgres database with row-level security, a login and live updates. Do this once, in the Supabase dashboard, with your own account. It takes about 20 minutes. Claude never creates the project or sees the password or the keys.

What you end up with:
- **One shared team login**: an email and a password. The page asks only for the password.
- After logging in, each person picks their name ("Who's here?"). Every change is saved with that name in the audit log. Names are self-reported, so this is an honesty log, not separate accounts.
- Nothing can be read or changed without the team login, and nothing is ever hard-deleted: deleting an event only marks it deleted.

## 1. Create the project
1. Go to supabase.com, log in and choose **New project**.
2. Name it `hrc-dublin-2027-calendar`. Pick the region closest to Dublin (West EU, Ireland).
3. Choose a strong database password and keep it in your password manager. The calendar never uses it.

## 2. Create the tables
1. In the project, open the **SQL Editor** and start a new query.
2. Paste the whole of `supabase/migrations/20261204120000_calendar.sql` and run it. It should finish with "Success. No rows returned".
3. Check in the **Table Editor**: `events`, `trainings`, `staff_names` and `audit_log` exist, each marked with row-level security (RLS) on.

If you use the Supabase CLI instead, `supabase link` and then `supabase db push` run the same file.

## 3. Turn off sign-ups
In **Authentication**, open the sign-in settings and switch off **Allow new users to sign up**. Keep the Email provider on: the team login uses it.

Even with sign-ups left on, a new account sees nothing, because every rule asks for the team list (step 5). Switching them off keeps strangers from creating accounts at all.

## 4. Create the team login
1. In **Authentication → Users**, choose **Add user → Create new user**.
2. Email: an address the team controls, for example a shared mailbox. No mail is sent to it.
3. Password: the shared team password. Make it long: four or more random words.
4. Tick **Auto Confirm User** and create it.

If the login page later says "The team login isn't confirmed", the box wasn't ticked. Delete the user, then create it again with the box ticked, and repeat step 5.

## 5. Put the login on the team list
In the SQL Editor, run this with the login's email:

```sql
insert into private.team_users (user_id)
select id from auth.users where email = 'the-team-login@example.com';
```

It should say "Success. 1 row affected". If it says 0 rows, the email doesn't match the user from step 4.

## 6. Put the settings in `.env.local`
1. Copy `.env.example` to `.env.local`, in the project folder. That file is never committed.
2. From **Project Settings → API** (or **API Keys**), copy:
   - the **Project URL** into `VITE_SUPABASE_URL`;
   - the **anon public** key (or the **publishable** key) into `VITE_SUPABASE_ANON_KEY`.
3. Put the email from step 4 in `VITE_TEAM_EMAIL`.

The anon key is public by design: it ends up in the page. The team password and row-level security protect the data. **Never** use the `service_role` or secret key here, or anywhere in the app: it bypasses every rule.

## 7. Load the researched events
1. Run `npm run dev` and open the page. Log in with the team password and add your name.
2. Open the **Dashboard**. Under **Backup**, choose **Import backup** and pick `data/events-2027.json`.
3. Check the summary ("340 new, 0 changed, 0 unchanged") and choose **Import 340 rows**.
4. Do the same with `data/trainings-2027.json` if it has sessions in it.

The researched files stay in the repository as the research record. The page no longer bundles them: the shared database is the calendar now.

## Looking after it
- **Back up weekly.** Dashboard → **Export backup** downloads every row, deleted ones too. **Import backup** puts a backup's rows back. It adds and replaces rows; it never deletes any.
- **The audit log** keeps every save: who, when, and the row before and after. The Dashboard shows the newest 30 changes.
- **Log out** logs out only the device it is clicked on. Everyone shares the one login, so the other devices stay logged in.
- **If the password leaks, or someone leaves:**
  1. In **Authentication → Users**, delete the team login. The login leaves the team list with it, so from that moment it can read and save nothing.
     - Pages that are already open keep showing the calendar for a while, but they can no longer save. The first save they try shows "Not on the team list" with a **Log out** button.
     - Every open page logs out on its own within the hour, when its login expires.
  2. Create it again with the same email and a new password (step 4).
  3. Put it back on the team list (step 5).
  4. Give the team the new password. No settings change, so the page needs no rebuild.
- **Free projects** can be paused by Supabase after a week or so with no use. Restore the project from the dashboard; the data is kept.
- **Publishing:** Phase 9 puts the site online before Supabase is set up. Phase 10 (only when you say "publish") rebuilds it on your computer from `.env.local` and deploys it again, so Netlify itself needs no Supabase settings.
