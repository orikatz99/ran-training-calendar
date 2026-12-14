# Research: Team Training Calendar

The stack was chosen by the user: React + Vite + TypeScript, Supabase (Auth + Postgres),
and Vercel. The decisions below resolve the remaining design questions. The plan has
no open NEEDS CLARIFICATION items.

## R1. Time zone handling

- **Decision**: Store `session_date` as `date` and `start_time` / `end_time` as `time`
  (no time zone). These are Israel wall-clock values, exactly as Ran entered them.
  Compute "today" in Israel with
  `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' })`.
- **Rationale**: Every session is in Israel and doesn't cross midnight (spec
  assumption). Storing wall-clock values means there is nothing to convert. A device
  set to another time zone still shows 18:00 on the right date (Story 1 #7), and
  daylight-saving changes can't shift times.
- **Alternatives considered**: `timestamptz` plus conversion on display was rejected,
  because it adds DST and time-zone bugs and a date library for no benefit. A date
  library (date-fns-tz, Luxon) was rejected, because `Intl` covers everything needed.

## R2. Calendar UI

- **Decision**: A hand-built month grid (CSS grid, 7 columns, about 80 lines).
- **Rationale**: Full control over RTL, the Sunday start, and tap targets. No extra
  dependency, and a smaller bundle.
- **Alternatives considered**: FullCalendar or react-big-calendar were rejected as
  heavy, with RTL quirks and far more than a month view needs. MUI/Mantine date
  pickers were rejected, because a component library is overkill for v1.

## R3. Binding writes to Ran

- **Decision**: Put Ran's auth UUID directly in the RLS policies as a literal, inserted
  into the migration before it is run.
- **Rationale**: This is the simplest rule that is enforced by the database. The UUID
  isn't secret. Wrapping `auth.uid()` in `(select …)` lets Postgres evaluate it once
  per statement.
- **Alternatives considered**:
  - A `coaches` table plus a `SECURITY DEFINER` helper function: more flexible, but an
    extra table and function for a single coach.
  - Any authenticated user may write, relying on sign-ups being off: rejected because
    the spec requires that other accounts are denied (Story 3 #3).
  - A custom JWT claim or role: needs an Auth hook, which is too much setup.
- **Changing coach later**: create a new migration that drops and recreates the
  policies with the new UUID.

## R4. Defense in depth on grants

- **Decision**: `revoke all` from `anon` and `authenticated`, then grant `select` to
  both and `insert/update/delete` to `authenticated` only.
- **Rationale**: Even if a policy were later misconfigured, signed-out visitors still
  could not write. It also makes the table's exposure independent of the project's
  "auto-expose new tables" default.

## R5. Keys and secrets

- **Decision**: The browser and Vercel get only the project URL and the anon /
  publishable key, as `VITE_*` vars. The service_role / secret key is never used by
  this project.
- **Rationale**: `VITE_*` variables are inlined into the public bundle, so anything
  there is public. The anon key is designed to be public, and RLS protects the data.
  The verification script deliberately uses the anon key with real sign-ins, so it
  tests exactly what an outsider can do.

## R6. Sign-up disabled and account provisioning

- **Decision**: Turn off "Allow new users to sign up" in Supabase Auth, and create Ran
  (and one temporary test user) with "Add user → Create new user (Auto Confirm)" in
  the dashboard.
- **Rationale**: The server rejects `signUp` calls, not just the UI. Users created in
  the dashboard are confirmed immediately, with no email delivery needed.

## R7. Testing approach

- **Decision**:
  - Vitest for pure logic: month grid, Israel today, sorting, validation.
  - A `tsx` script that runs live RLS checks against the real project.
  - A manual responsive/RTL checklist.
- **Rationale**: The RLS script is the only reliable proof that the database denies
  writes, and it is the core security requirement. Browser end-to-end testing with
  Playwright is too much setup for a few-hour v1; a manual check at two widths covers
  the UI.
- **Alternatives considered**:
  - pgTAP / Supabase CLI local stack: needs Docker and the CLI, which is heavy for v1.
  - Running SQL `set role` tests in the SQL Editor: a fine backup, documented in
    quickstart §5.

## R8. State, routing, refresh

- **Decision**:
  - Plain React state (`useState` / `useEffect`) in `App`, with no router.
  - Refetch the visible month after each write, and on month change.
  - `supabase.auth.onAuthStateChange` drives the signed-in UI.
- **Rationale**: There is one page and a handful of rows. The spec only requires
  changes to show after a refresh (FR-009), so no realtime subscription is needed.
