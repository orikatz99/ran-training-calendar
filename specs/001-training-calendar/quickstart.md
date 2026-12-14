# Quickstart: Team Training Calendar

Manual setup and verification. The steps marked **(you)** happen in a dashboard and
cannot be done from code.

## 1. Supabase setup (you)

1. Go to <https://supabase.com/dashboard> and create a **New project**. Pick a region
   near Israel (e.g. Frankfurt), and save the database password somewhere safe.
2. **Disable public sign-up**: go to **Authentication → Sign In / Providers**, turn off
   **Allow new users to sign up**, and save. Leave the Email provider enabled, because
   Ran signs in with it.
3. **Create Ran's account**: go to **Authentication → Users → Add user → Create new
   user**. Enter Ran's email and a strong password, and tick **Auto Confirm User**.
   Open the new user and copy the **User UID**.
4. **Create a temporary second account** the same way (e.g. `test-other@example.com`).
   It is used only for the "other account is denied" check.
5. **Create the table and policies**: open
   `supabase/migrations/0001_training_sessions.sql` and replace all 4
   `<RAN_USER_UUID>` placeholders with Ran's UID. Paste the file into **SQL Editor →
   New query → Run**. Confirm that **Table Editor → training_sessions** shows the
   "RLS enabled" badge.
6. **Copy keys**: go to **Project Settings → API Keys** (or **Data API**). Copy the
   **Project URL** and the **anon / publishable** key.
   ⚠️ Do **not** copy the `service_role` / secret key into any file or Vercel setting.

## 2. Local development

```bash
npm install
cp .env.example .env.local   # then fill in the values below
npm run dev                  # http://localhost:5173
npm test                     # Vitest unit tests
```

`.env.local` (git-ignored):

```text
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon or sb_publishable_ key>

# Used only by scripts/verify-rls.ts, never by the app:
TEST_COACH_EMAIL=...
TEST_COACH_PASSWORD=...
TEST_OTHER_EMAIL=test-other@example.com
TEST_OTHER_PASSWORD=...
```

## 3. Vercel deployment (you)

1. Push the repo to GitHub.
2. In Vercel: **Add New → Project → Import** the repo. **Framework Preset: Vite**
   (build `npm run build`, output `dist`, both auto-detected).
3. **Settings → Environment Variables**: add `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY` for Production and Preview. Do not add the `TEST_*`
   variables or any secret key.
4. Deploy. If you add or change variables later, **Redeploy**, because Vite inlines
   them at build time.
5. Optional: in Supabase **Authentication → URL Configuration**, set the **Site URL**
   to the Vercel production URL.
6. Share the production URL in the team's WhatsApp group.

## 4. Verify the app (manual checklist)

Run this against the deployed URL. Use a private/incognito window for the signed-out
checks.

- [ ] **Signed-out view**: the link opens on the current month, in Hebrew and RTL,
  with no sign-in prompt. "כניסת מאמן" is visible, and there are no add, edit, or
  delete controls.
- [ ] **Multiple sessions on one date**: as Ran, add sessions on one date at 18:30,
  16:00, and 17:15. In the signed-out window, refresh and select that date. Confirm
  that a modal opens showing the date, with the order 16:00, 17:15, 18:30, and that the
  date is marked on the calendar.
- [ ] **Day modal**: on phone and desktop, the calendar is visible behind a dimmed,
  blurred backdrop. An empty date shows "אין אימונים בתאריך הזה". Navigate to a later
  month and open a date. The X button, a click/tap on the backdrop, and Escape each
  close the modal, and the calendar stays on that month. With many sessions on a phone,
  the list scrolls inside the modal and the X stays visible.
- [ ] **Stacked form**: as Ran, open the add/edit form from the modal and press Escape.
  Only the form closes, and the day modal is still open.
- [ ] **Optional fields**: a session with an end time and note shows both; one without
  shows no empty placeholders.
- [ ] **Ran saves an edit**: edit one session's venue and start time and save. The list
  re-orders. Refresh the signed-out window and the change is visible.
- [ ] **Delete**: delete the only session on a date and confirm. The modal shows
  "אין אימונים בתאריך הזה", and after closing it the date is no longer marked.
- [ ] **Validation**: saving with an empty venue, or an end time before the start
  time, shows a Hebrew error and saves nothing.
- [ ] **Wrong password** shows "אימייל או סיסמה שגויים". There is no sign-up option
  anywhere.
- [ ] **Month navigation**: next, then back twice, shows the right months, each with
  its own marks.
- [ ] **Time zone**: set the computer's time zone to e.g. New York and reload. The
  times and dates are unchanged.
- [ ] **Responsive**: check at 360 px wide (DevTools device mode, then a real phone
  via the WhatsApp link) and on desktop. Nothing overflows sideways, buttons are easy
  to tap, and the form is usable.
- [ ] **Long / mixed text**: a 100-character venue and "אולם 2B" wrap and read
  correctly.

## 5. Verify database-level write protection

**Automated** (from your machine, with `.env.local` filled in):

```bash
npx tsx scripts/verify-rls.ts
```

The script uses only the anon key, as an outsider would. It prints PASS/FAIL for each
check and exits non-zero on any failure:

1. Anon `select` succeeds.
2. Anon `insert` is rejected (`42501`).
3. Anon `update` and `delete` of an existing row are rejected, and the row is unchanged.
4. The other account signs in. Its insert is rejected, its update and delete affect 0
   rows, and the row is unchanged.
5. Ran signs in. Insert, update, and delete all succeed. The test row is removed at
   the end.

**Backup: SQL Editor check** (no credentials needed, everything is rolled back):

```sql
begin;
set local role anon;
insert into public.training_sessions (session_date, start_time, venue, training_type)
  values ('2027-01-01', '17:00', 'x', 'x');           -- expect: permission denied
rollback;

begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}';
insert into public.training_sessions (session_date, start_time, venue, training_type)
  values ('2027-01-01', '17:00', 'x', 'x');           -- expect: violates row-level security policy
rollback;
```

When everything passes, you can delete the temporary second account in
**Authentication → Users**. If you plan to re-run `verify-rls.ts` later, keep it.
