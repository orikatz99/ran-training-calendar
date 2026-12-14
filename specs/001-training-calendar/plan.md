# Implementation Plan: Team Training Calendar

**Branch**: `001-training-calendar` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/001-training-calendar/spec.md`

## Summary

A single-page web app that shows the team's training sessions in a Hebrew,
right-to-left month calendar that anyone with the link can view, and that lets Ran
sign in to add, edit, and delete sessions. The frontend is a static React + Vite +
TypeScript build hosted on Vercel. It talks directly to Supabase, using only the public
(anon/publishable) key. Supabase Auth holds Ran's single pre-created email/password
account, with sign-ups disabled. One Postgres table, `training_sessions`, is protected
by Row Level Security: everyone can read, and only Ran's user ID can insert, update, or
delete. Session dates and times are stored as Israel wall-clock values (`date` +
`time`), so the app never converts time zones.

## Technical Context

**Language/Version**: TypeScript 5.x, React 19, Vite 6 (Node 20+ for tooling)
**Primary Dependencies**: `@supabase/supabase-js` v2 (no calendar, date, UI, or router library)
**Storage**: Supabase Postgres, one table `public.training_sessions` with RLS
**Testing**: Vitest (date/calendar utilities); `scripts/verify-rls.ts` (live RLS checks against Supabase); manual phone/desktop checklist
**Target Platform**: Mobile and desktop browsers (WhatsApp in-app browser, iOS Safari, Android Chrome, desktop Chrome/Edge/Firefox)
**Project Type**: Static single-page web app talking directly to Supabase (no Express or other custom backend)
**Performance Goals**: Current month visible within 3 s on a typical mobile connection (SC-001); JS bundle under ~150 KB gzipped
**Constraints**: Hebrew RTL; usable from 360 px wide; no admin/service-role key in the frontend or in Vercel; buildable in a few hours
**Scale/Scope**: One team, one coach, about 20 players; fewer than 30 sessions/month; 5 small components

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Status |
|-----------|------|--------|
| I. Hebrew, RTL & Responsive | `<html lang="he" dir="rtl">`; all strings in Hebrew; CSS logical properties; layout checked at 360 px and desktop (quickstart §4) | ✅ Pass |
| II. Public Read, Coach-Only Write (DB-enforced) | RLS `SELECT` for `anon` + `authenticated`; `INSERT/UPDATE/DELETE` only when `auth.uid()` = Ran's UUID; table grants also revoke writes from `anon`; only the anon/publishable key reaches the browser; `verify-rls.ts` proves denial | ✅ Pass |
| III. Small Scope, Spec-Driven | One table, one page, no router, no state library, no calendar library; nothing beyond spec FRs; application code waits for plan + tasks approval | ✅ Pass |

**Post-design re-check (after Phase 1)**: ✅ Still passes. The design adds no
services, no server code, and no dependency besides `supabase-js`. The access matrix
in `contracts/sessions-access.md` covers every role.

## How the key parts work

### 1. Hebrew RTL month calendar and coach controls (phones + desktop)

- **RTL foundation**: `index.html` sets `<html lang="he" dir="rtl">`. CSS uses only
  logical properties (`margin-inline-start`, `padding-inline`, `text-align: start`), so
  nothing is mirrored by hand. Free-text values (venue, training type, note) are
  rendered with `dir="auto"` so mixed text like "אולם 2B" reads correctly. The font is
  the system stack, which supports Hebrew on all target platforms.
- **Month grid** (`MonthCalendar`): a 7-column CSS grid. In RTL the grid flows
  right-to-left automatically, so Sunday is the rightmost column, as in Israeli
  calendars. Weekday headers are א׳–ש׳, and the month title comes from
  `Intl.DateTimeFormat('he-IL', { month: 'long', year: 'numeric' })`. Days with
  sessions get a dot and a bold number. Today is outlined. No date is selected and no
  modal is open on load. Each day is a `<button>` at least 44 px tall, with an
  `aria-label` that includes the date and session count. Tapping a day opens the day
  modal.
- **Month navigation**: "החודש הקודם" / "החודש הבא" buttons. In RTL the "previous"
  chevron sits on the right and points right, and "next" sits on the left and points
  left. Changing month fetches that month's sessions.
- **Day modal** (`DayModal`), which replaces any inline day panel:
  - It is a native `<dialog>` opened with `showModal()`, the same on phones and
    desktop. The heading is the selected date in Hebrew (e.g. "יום שלישי, 10 במרץ
    2027", via `Intl.DateTimeFormat('he-IL', { weekday, day, month, year })`).
  - It lists the day's sessions sorted by `start_time` (then `created_at`). Each one
    shows start–end time, training type, venue, and note when present. An empty day
    shows exactly "אין אימונים בתאריך הזה".
  - **Backdrop**: `dialog::backdrop { background: rgb(0 0 0 / 0.45);
    backdrop-filter: blur(4px); }`, so the calendar stays visible behind it, dimmed and
    blurred. `body:has(dialog[open]) { overflow: hidden; }` stops the page behind from
    scrolling.
  - **Size**: centred, `width: min(100% - 2rem, 32rem)`, `max-height: 85dvh`. The
    session list scrolls inside the modal, and the header with the X button stays
    fixed. On a 360 px phone this leaves a visible strip of calendar around the modal.
  - **Closing** (three ways, all calling the same `onClose`):
    1. The X button (`aria-label="סגירה"`), placed at the inline-end of the header,
       which is the top-left in RTL.
    2. A click on the backdrop. The dialog element has no padding, and its content
       sits in an inner wrapper, so `event.target === dialogEl` only when the backdrop
       is clicked.
    3. Escape, using the dialog's native `cancel` event, which is routed to `onClose`
       so React state stays in sync.
  - **Same month after closing**: the visible month lives in `App` state
    (`viewMonth`). The modal only owns `selectedDate`, and closing sets it to `null`
    without touching `viewMonth`. Focus returns to the day button that opened it.
- **Layout**: a single centred column (`max-width` about 40rem) on every screen size:
  header, month navigation, then the grid. On desktop the grid cells simply grow.
  There is no side panel.
- **Coach controls** (shown only while signed in, inside the day modal):
  - In the modal: a "הוספת אימון" button, plus "עריכה" and "מחיקה" on each session.
  - `SessionForm` opens as a second `<dialog>`, stacked on top of the day modal (the
    browser's top layer handles the stacking). Escape and backdrop clicks close only
    the topmost dialog, so closing the form returns Ran to the day modal. While a save
    is in flight the form ignores close requests. It uses the same size and backdrop
    rules as the day modal. Fields: date (`type="date"`, prefilled with the modal's
    date), start time and end time (`type="time"`), venue, training type, and note.
    Training type has a `<datalist>` suggesting "אימון כדורסל", "אימון כושר", and
    "אימון קליעות", but any text can be typed.
  - Client-side validation mirrors the database constraints. Errors appear in Hebrew
    next to the field.
  - Delete asks first with `confirm('למחוק את האימון?')`.
  - After any successful write the visible month is refetched, and the day modal
    re-renders from the refreshed data. If Ran moved a session to another date, it
    leaves this day's list.
- **Header**: the title is "לוח אימונים". Signed out, it shows a "כניסת מאמן" button
  (exact string `'כניסת מאמן'`, letters כ־נ־י־ס־ת מ־א־מ־ן in logical order; see spec
  FR-010) that opens `LoginDialog` (email + password; a wrong password shows "אימייל או סיסמה
  שגויים"). Signed in, it shows "יציאה" instead.
- **Errors**: a small `toHebrewError()` maps network, auth, RLS (`42501`), and
  constraint (`23514`) errors to Hebrew messages. A failed load shows "לא ניתן לטעון
  את האימונים. נסו לרענן." instead of an empty calendar.

### 2. Ran's account with public sign-up disabled

- The project maintainer (you) turns off **Allow new users to sign up** in Supabase
  Auth. After that, `signUp()` is rejected by the server, whatever the client sends.
  The app has no sign-up screen anyway.
- Ran's account is created by hand in the Supabase dashboard (**Add user → Create new
  user**, with **Auto Confirm User** on). Creating it there works even with sign-ups
  disabled.
- His user UUID is copied into the RLS migration (see §3) before it is run.
- Password resets in v1: you set a new password for him in the dashboard (per the
  spec's assumptions).

### 3. Row Level Security and key handling

The full SQL is in [data-model.md](./data-model.md). In summary:

```sql
alter table public.training_sessions enable row level security;

-- Table privileges (defense in depth: anon cannot even attempt writes)
revoke all on public.training_sessions from anon, authenticated;
grant select on public.training_sessions to anon, authenticated;
grant insert, update, delete on public.training_sessions to authenticated;

create policy "public read" on public.training_sessions
  for select to anon, authenticated using (true);

create policy "coach insert" on public.training_sessions
  for insert to authenticated
  with check ((select auth.uid()) = '<RAN_USER_UUID>'::uuid);

create policy "coach update" on public.training_sessions
  for update to authenticated
  using      ((select auth.uid()) = '<RAN_USER_UUID>'::uuid)
  with check ((select auth.uid()) = '<RAN_USER_UUID>'::uuid);

create policy "coach delete" on public.training_sessions
  for delete to authenticated
  using ((select auth.uid()) = '<RAN_USER_UUID>'::uuid);
```

- The rule depends on the JWT signed by Supabase. A signed-out visitor (`anon` role)
  has no write grants at all. Any other signed-in account fails the `auth.uid()` check.
- **Key handling**: the browser gets only `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_ANON_KEY` (the anon or `sb_publishable_…` key). This key is designed
  to be public, and RLS is what protects the data.
- The `service_role` / `sb_secret_…` key is never put in a `VITE_*` variable, in
  Vercel, or in the repo. `.env.local` is git-ignored. `verify-rls.ts` uses only the
  anon key plus real sign-ins, so it tests exactly what an attacker could do.
- The UUID in the policy is not a secret. Hard-coding it in a migration is the
  simplest way to bind writes to Ran's identity (see research.md R3).

### 4. Verification

| What | How | Covers |
|------|-----|--------|
| Calendar logic (month grid, Sunday start, Israel "today", sorting, validation) | Vitest unit tests in `tests/` | FR-004–FR-008, FR-013 |
| Signed-out visitors can read | `verify-rls.ts`: anon `select` returns rows | FR-003, FR-017, Story 3 #4 |
| Signed-out visitors cannot write | `verify-rls.ts`: anon insert → error `42501`; anon update/delete → error, row unchanged on re-read | FR-016, Story 3 #1–2, SC-004 |
| Another account cannot write | `verify-rls.ts` signs in as a second test user: insert → `42501`; update/delete affect 0 rows, row unchanged | FR-016, Story 3 #3, SC-004 |
| Ran can save changes | `verify-rls.ts` signs in as Ran: insert, update, delete succeed (the script cleans up after itself); plus the manual UI edit flow | FR-012, Story 2 #4–5, 7 |
| Public view, day modal, RTL, phone + desktop | Manual checklist in quickstart §4: private window, 360 px + desktop, multiple sessions on one day, modal backdrop + X / backdrop / Escape close keeps month | FR-001–FR-002, FR-006–FR-006b, Story 1, SC-001/2/5/6 |

The test credentials (Ran's and the second test user's) live only in `.env.local`
on your machine and are never committed.

## Project Structure

### Documentation (this feature)

```text
specs/001-training-calendar/
├── plan.md               # This file
├── research.md           # Phase 0: decisions and alternatives
├── data-model.md         # Phase 1: table, constraints, full SQL migration
├── quickstart.md         # Phase 1: manual Supabase/Vercel setup + verification
├── contracts/
│   └── sessions-access.md  # Role × operation access matrix and data API calls
└── tasks.md              # Phase 2 (/speckit-tasks, not created here)
```

### Source Code (repository root)

```text
index.html                  # <html lang="he" dir="rtl">, viewport meta
package.json / tsconfig.json / vite.config.ts
.env.example                # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (+ test-only vars)
supabase/
└── migrations/
    └── 0001_training_sessions.sql   # table + constraints + grants + RLS
src/
├── main.tsx
├── App.tsx                 # layout, selected month/day state, auth state
├── styles.css              # RTL-safe, mobile-first CSS
├── lib/
│   ├── supabase.ts         # createClient(url, anonKey)
│   ├── dates.ts            # israelToday(), monthGrid(), formatting (pure functions)
│   ├── sessions.ts         # listMonth(), createSession(), updateSession(), deleteSession()
│   ├── validation.ts       # validateSession() mirroring DB constraints
│   └── errors.ts           # toHebrewError()
└── components/
    ├── Header.tsx          # title + "כניסת מאמן" / "יציאה"
    ├── LoginDialog.tsx
    ├── MonthCalendar.tsx
    ├── DayModal.tsx        # <dialog> with date, sorted sessions, X / backdrop / Escape close
    └── SessionForm.tsx     # stacked <dialog> for add/edit (coach only)
scripts/
└── verify-rls.ts           # live RLS checks (run with: npx tsx scripts/verify-rls.ts)
tests/
├── dates.test.ts
└── validation.test.ts
```

**Structure Decision**: A single Vite project at the repo root. There is no backend
folder, because Supabase is the backend and its only code is the SQL migration in
`supabase/migrations/`. The migration is run by pasting it into the Supabase SQL
Editor, so the Supabase CLI isn't needed.

## Manual setup steps (you)

Full step-by-step instructions are in [quickstart.md](./quickstart.md). In short:

**Supabase**
1. Create a project, choosing an EU region (e.g. Frankfurt) for lower latency from
   Israel.
2. Turn off public sign-ups: **Authentication → Sign In / Providers → turn off "Allow
   new users to sign up"**.
3. Create Ran's user: **Authentication → Users → Add user → Create new user**, enter
   his email and password, tick **Auto Confirm User**, and copy his **User UID**.
4. Create a second test user the same way (e.g. `test-other@…`) for the "other
   account" check. You can delete it after verifying.
5. Put Ran's UUID into `0001_training_sessions.sql` and run it in the **SQL Editor**.
6. Copy the **Project URL** and the **anon / publishable key** from **Project Settings
   → API Keys**. Do not copy the secret/service_role key anywhere.

**Vercel**
1. Push the repo to GitHub and use **Add New → Project → Import** in Vercel. The
   framework preset is **Vite** (build `npm run build`, output `dist`).
2. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for
   Production and Preview.
3. Deploy, then share the production URL in the team's WhatsApp group.
4. Optional: in Supabase **Authentication → URL Configuration**, set the Site URL to
   the Vercel URL. Password sign-in doesn't need it, but it keeps the Auth settings
   tidy.

## Complexity Tracking

No constitution violations, so this table is empty.
