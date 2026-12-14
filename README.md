# לוח אימונים: Team Training Calendar

A Hebrew, right-to-left training calendar for the girls' basketball team that Ran coaches.

- **Players** open the shared link (e.g. from WhatsApp) and see the month calendar
  without signing in. Tapping a day opens a window with that day's sessions.
- **Ran** taps "כניסת מאמן", signs in, and can add, edit, and delete sessions.
- **Only Ran's account can write.** This is enforced by the database itself (Supabase
  Row Level Security), not just by hiding buttons.

Stack: React + Vite + TypeScript, Supabase (Auth + Postgres + RLS), hosted on Vercel.
There is no custom backend.

## Run locally

Requires Node 20.12 or newer.

```bash
npm install
cp .env.example .env.local   # then fill in the two VITE_ values
npm run dev                  # http://localhost:5173
npm run dev -- --host        # also reachable from a phone on the same Wi-Fi
```

Other commands:

| Command | What it does |
|---------|--------------|
| `npm test` | Unit tests (dates, validation) with Vitest |
| `npm run build` | Type-check and build to `dist/` |
| `npm run lint` | Lint with oxlint |
| `npx tsx scripts/verify-rls.ts` | Live check that only Ran can write (needs the `TEST_*` values in `.env.local`) |

## Environment variables

| Variable | Where | Notes |
|----------|-------|-------|
| `VITE_SUPABASE_URL` | `.env.local`, Vercel | Project URL, `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `.env.local`, Vercel | The **publishable** (`sb_publishable_…`) or legacy **anon** key. Public by design. |
| `TEST_COACH_EMAIL`, `TEST_COACH_PASSWORD`, `TEST_OTHER_EMAIL`, `TEST_OTHER_PASSWORD` | `.env.local` only | Used only by `scripts/verify-rls.ts`. Never add them to Vercel. |

> ⚠️ **Never use the Supabase `service_role` / `sb_secret_…` key in this project**: not in
> `.env.local`, not in Vercel, not in the repo. `VITE_*` values are baked into the public
> JavaScript bundle. The app refuses to start if it detects a secret key.

`.env.local` is git-ignored.

## Supabase and Vercel setup

Step-by-step instructions (creating the project, disabling sign-up, creating Ran's
account, running the migration, deploying to Vercel) are in
[`specs/001-training-calendar/quickstart.md`](specs/001-training-calendar/quickstart.md).

The database schema and access rules are in
[`supabase/migrations/0001_training_sessions.sql`](supabase/migrations/0001_training_sessions.sql).
That file contains a `<RAN_USER_UUID>` placeholder; replace it with Ran's User UID in a
local copy before running it. If Ran's account is ever replaced, update the three
`coach …` policies to the new UID (see the plan's research notes) and re-run
`scripts/verify-rls.ts`.

## Project layout

```text
src/
  App.tsx              page: calendar, day modal, coach mode
  components/          MonthCalendar, DayModal, ModalDialog, Header, LoginDialog, SessionForm
  hooks/useAuth.ts     sign-in state (no sign-up)
  lib/                 supabase client, dates, sessions (data access), validation, errors
supabase/migrations/   table, constraints, grants, RLS policies
scripts/verify-rls.ts  live permission check
tests/                 Vitest unit tests
specs/001-training-calendar/  spec, plan, tasks, quickstart
```
