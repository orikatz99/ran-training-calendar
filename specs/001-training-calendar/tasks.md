---
description: "Task list for the Team Training Calendar (v1)"
---

# Tasks: Team Training Calendar

**Input**: Design documents from `specs/001-training-calendar/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/sessions-access.md, quickstart.md

**Tests**: Included because the plan's verification section requires them:
- Vitest for pure date and validation logic.
- `scripts/verify-rls.ts` for database-enforced write protection.
- The manual UI checklist in quickstart §4.

**Organization**: Tasks are grouped by user story. Story phases follow priority order:
US1 (P1, public view), US3 (P1, write protection), US2 (P2, coach editing).

**Manual tasks**: tasks marked **(you)** happen in the Supabase or Vercel dashboard and
cannot be done from code.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 / US2 / US3, from spec.md
- Paths are relative to the repo root (single Vite project, per plan.md)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: The project skeleton and the Supabase project.

- [X] T001 Scaffold a Vite React + TypeScript app at the repo root (`npm create vite@latest . -- --template react-ts`), remove the demo assets/CSS, and add `@supabase/supabase-js` (dependency) plus `vitest` and `tsx` (dev dependencies) in package.json, with scripts `dev`, `build`, `preview`, `test` (`vitest run`)
- [X] T002 [P] Set `<html lang="he" dir="rtl">`, `<meta name="viewport" content="width=device-width, initial-scale=1">`, and `<title>לוח אימונים</title>` in index.html
- [X] T003 [P] Create .env.example with `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `TEST_COACH_EMAIL`, `TEST_COACH_PASSWORD`, `TEST_OTHER_EMAIL`, `TEST_OTHER_PASSWORD` (empty values, with a comment that the service_role/secret key must never be added), and make sure `.env.local` and `.env*.local` are listed in .gitignore
- [ ] T004 [P] **(you)** Create the Supabase project, turn off "Allow new users to sign up", create Ran's user and the temporary second test user (Auto Confirm), and copy Ran's User UID (see specs/001-training-calendar/quickstart.md §1 steps 1–4)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The table, RLS, the Supabase client, and the shared pure helpers. Every
story depends on these.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T005 Write supabase/migrations/0001_training_sessions.sql exactly as in specs/001-training-calendar/data-model.md: table, check constraints, `(session_date, start_time)` index, `revoke all` then grants, `enable row level security`, and the 4 policies, keeping the `<RAN_USER_UUID>` placeholder in all 4 places
- [ ] T006 **(you)** Replace `<RAN_USER_UUID>` with Ran's UID in a local copy of supabase/migrations/0001_training_sessions.sql, run it in the Supabase SQL Editor, confirm "RLS enabled" on `training_sessions`, then copy the Project URL and anon/publishable key into `.env.local` (quickstart §1 steps 5–6, §2)
- [ ] T007 [P] Create src/lib/supabase.ts: read `import.meta.env.VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, throw a clear error if either is missing, and export a single `createClient` instance. Also add a typed `TrainingSession` / `SessionInput` interface (per contracts/sessions-access.md) in src/lib/types.ts
- [ ] T008 [P] Create src/lib/dates.ts with pure functions:
  - `israelToday(): string` (YYYY-MM-DD via `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' })`)
  - `monthGrid(year, month): (string | null)[]` (Sunday-first, padded to whole weeks)
  - `monthRange(year, month)` returning `{ first, last }`
  - `addMonths(year, month, delta)`
  - `formatMonthTitle(year, month)` (he-IL long month + year)
  - `formatDayHeading(isoDate)` (he-IL weekday, day, month, year)
  - `formatTime('HH:MM:SS') → 'HH:MM'`
  - `sortSessions(sessions)` (by start_time, then created_at)
- [ ] T009 [P] Create src/lib/errors.ts with `toHebrewError(error): string`, mapping invalid credentials, `42501` / empty write result, expired JWT, `23514`, network failure, and the fallback to the exact Hebrew messages in contracts/sessions-access.md
- [ ] T010 [P] Create src/styles.css base: system font stack, CSS custom properties for colours/spacing, logical properties only (no left/right), a mobile-first single centred column (`max-width: 40rem`), buttons at least 44px tall, and `body:has(dialog[open]) { overflow: hidden; }`
- [ ] T011 [P] Write tests/dates.test.ts (Vitest):
  - `monthGrid` starts on Sunday and has the correct length for Feb 2027 and Mar 2027
  - `addMonths` wraps December→January and January→December
  - `israelToday` returns the Israeli date when the system TZ differs (use `vi.setSystemTime` at 23:30 UTC)
  - `sortSessions` orders 18:30, 16:00, 17:15 as 16:00, 17:15, 18:30

**Checkpoint**: The table exists with RLS, `npm test` passes, and the app boots to a
blank RTL page.

---

## Phase 3: User Story 1 - Player views the schedule without signing in (Priority: P1) 🎯 MVP

**Goal**: A signed-out visitor sees the current month in Hebrew RTL with training days
marked. Tapping a day opens a modal over the dimmed, blurred calendar with that day's
sessions sorted by start time, and the modal closes via X, backdrop, or Escape without
changing the month.

**Independent Test**: Insert 3–4 sample rows on one date via the Supabase Table
Editor, open the app in a private window at 360px and at desktop width, and walk
through spec Story 1 scenarios 1–9 (quickstart §4: "Signed-out view", "Multiple
sessions on one date", "Day modal", "Month navigation", "Time zone").

- [ ] T012 [US1] Implement `listMonth(year, month)` in src/lib/sessions.ts: select `*` from `training_sessions` between `monthRange` first/last, ordered by session_date, start_time, created_at. Return `{ data, error }` with the error converted by `toHebrewError`
- [ ] T013 [P] [US1] Create src/components/MonthCalendar.tsx:
  - Month title plus "החודש הקודם" / "החודש הבא" buttons with RTL-correct chevrons
  - Weekday header row א׳–ש׳
  - 7-column grid of day `<button>`s from `monthGrid`
  - Today outlined; days with sessions get a dot and bold number
  - `aria-label` with the date and session count
  - Props: `year`, `month`, `sessionCountByDate`, `onPrev`, `onNext`, `onSelectDate`
- [ ] T014 [P] [US1] Create src/components/DayModal.tsx, a native `<dialog>` opened with `showModal()` when `date` is non-null:
  - Header: `formatDayHeading(date)` plus an X button (`aria-label="סגירה"`) at the inline-end
  - Scrollable list of the day's sessions: start–end time, training type, venue, note when present; free text with `dir="auto"`; no empty placeholders
  - Empty state: exactly "אין אימונים בתאריך הזה"
  - Close paths all call `onClose`: X click; backdrop click (`event.target === dialogEl`, content inside an inner wrapper); Escape via the `cancel` event with `preventDefault()` then `onClose`
  - Restores focus to the opener
  - Accepts an optional `coachActions` render slot (used by US2)
- [ ] T015 [P] [US1] Add calendar and modal styles to src/styles.css:
  - Grid cells, the session dot, and today's outline
  - `dialog` sized `width: min(100% - 2rem, 32rem)`, `max-height: 85dvh`, `padding: 0`, with a sticky header and a scrolling list
  - `dialog::backdrop { background: rgb(0 0 0 / 0.45); backdrop-filter: blur(4px); }`
  - Long text wraps (`overflow-wrap: anywhere`)
- [ ] T016 [P] [US1] Create src/components/Header.tsx with the title "לוח אימונים" and a slot for the auth button (US1 renders the "כניסת מאמן" button with no action yet, using the exact string `'כניסת מאמן'`)
- [ ] T017 [US1] Wire src/App.tsx (depends on T012–T016):
  - State: `viewMonth` (initialised from `israelToday()`), `sessions`, `loadError`, `selectedDate` (initially `null`, so no modal on load)
  - Fetch with `listMonth` on mount and on month change
  - Derive `sessionCountByDate`
  - Pass the selected day's `sortSessions(...)` result to `DayModal`
  - `onClose` sets only `selectedDate = null`, so `viewMonth` is untouched
  - Show "לא ניתן לטעון את האימונים. נסו לרענן." instead of the grid when loading fails
  - Import styles.css in src/main.tsx
- [ ] T018 [US1] Run the US1 manual checks from quickstart §4 against `npm run dev` at 360px and at desktop width (private window, sample rows in the Table Editor), and fix any RTL, overflow, or modal-close issues found in src/components/DayModal.tsx, src/components/MonthCalendar.tsx, or src/styles.css

**Checkpoint**: The public calendar works end to end without signing in. This is the
MVP and could be deployed with sessions entered in the Table Editor.

---

## Phase 4: User Story 3 - Only Ran's account can change the schedule (Priority: P1)

**Goal**: Prove, against the live database and using only the public key, that
signed-out visitors and other accounts cannot create, update, or delete sessions, and
that Ran can.

**Independent Test**: `npx tsx scripts/verify-rls.ts` prints PASS for every check and
exits 0 (spec Story 3 scenarios 1–5, SC-004).

- [ ] T019 [US3] Write scripts/verify-rls.ts:
  - Load `.env.local` with `node:process.loadEnvFile` (Node 20.12+, or a tiny parser)
  - Use only `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`, and refuse to run if any env var looks like a service_role/secret key
  - (1) As Ran: insert a fixture row dated `2099-01-01`
  - (2) Anon: `select` succeeds; `insert` fails with `42501`; `update` / `delete` of the fixture fail or affect 0 rows, and a re-read shows it unchanged
  - (3) Sign in as `TEST_OTHER_*`: `insert` fails with `42501`; `update` / `delete` with `.select()` return 0 rows; re-read unchanged; then sign out
  - (4) As Ran: `update` the fixture succeeds and the change is visible; `delete` succeeds
  - Print PASS/FAIL per check, always clean up the fixture in `finally`, and `process.exit(1)` on any FAIL
- [ ] T020 [US3] **(you)** Fill in the `TEST_*` credentials in `.env.local`, run `npx tsx scripts/verify-rls.ts`, and confirm every line is PASS. Optionally also run the SQL Editor backup check in quickstart §5

**Checkpoint**: Database-level write protection is verified independently of any UI.

---

## Phase 5: User Story 2 - Ran signs in and manages sessions (Priority: P2)

**Goal**: Ran signs in via "כניסת מאמן", adds, edits, and deletes sessions from the day
modal, and changes show on the public link after a refresh.

**Independent Test**: As Ran, add a session, edit its venue and start time, and delete
another session. After each step, refresh a signed-out window and confirm it matches
(spec Story 2 scenarios 1–8; quickstart §4 "Ran saves an edit", "Delete", "Validation",
"Wrong password", "Stacked form").

- [ ] T021 [P] [US2] Create src/lib/validation.ts with `validateSession(input)`, returning per-field Hebrew errors that mirror the DB constraints: start time required; venue and training type trimmed, 1–100 chars; note at most 500; end time later than start time. Also normalise blank optional strings to `null`
- [ ] T022 [P] [US2] Write tests/validation.test.ts covering:
  - Missing start time, blank venue, and blank training type
  - A 101-character venue and a 501-character note
  - End time equal to and earlier than start time
  - A valid input, including null end time and note
- [ ] T023 [P] [US2] Add `createSession`, `updateSession`, and `deleteSession` to src/lib/sessions.ts per contracts/sessions-access.md. Each calls `.select()`; an empty result is treated as "אין הרשאה לבצע פעולה זו"
- [ ] T024 [P] [US2] Create src/hooks/useAuth.ts: `getSession()` on mount plus an `onAuthStateChange` subscription, exposing `{ user, signIn(email, password), signOut() }`. There is no signUp
- [ ] T025 [P] [US2] Create src/components/LoginDialog.tsx: a `<dialog>` with email and password fields and a "התחברות" button that calls `signIn`. On failure it shows "אימייל או סיסמה שגויים". It closes with X, backdrop, or Escape like DayModal, and has no sign-up link
- [ ] T026 [P] [US2] Create src/components/SessionForm.tsx as a stacked `<dialog>` for add/edit:
  - Fields:
    - date (`type="date"`, prefilled)
    - start and end time (`type="time"`)
    - venue
    - training type, with a `<datalist>` offering "אימון כדורסל", "אימון כושר", "אימון קליעות"
    - note (textarea)
  - Runs `validateSession` and shows Hebrew errors next to the fields
  - "שמירה" calls create or update
  - Shows server errors via `toHebrewError`
  - Ignores Escape and backdrop clicks while saving; otherwise closing returns to the day modal
- [ ] T027 [US2] Wire coach mode (depends on T021–T026):
  - In src/components/Header.tsx: "כניסת מאמן" opens LoginDialog when signed out; "יציאה" calls `signOut` when signed in
  - In src/App.tsx: when `user` is set, pass `coachActions` to DayModal: "הוספת אימון", plus "עריכה" (opens SessionForm prefilled) and "מחיקה" on each session (`confirm('למחוק את האימון?')` → `deleteSession`)
  - After any successful write, refetch the visible month, keeping `viewMonth` and `selectedDate`
  - If an expired session makes a write fail, show "פג תוקף ההתחברות, יש להתחבר מחדש"
- [ ] T028 [US2] Run the US2 manual checks from quickstart §4 at 360px and desktop: add, edit (with re-ordering), delete (empty message and the mark removed), validation errors, wrong password, Escape closing only the form, and sign-out hiding the controls. Fix any issues found

**Checkpoint**: All three stories work. Ran can maintain the calendar from his phone.

---

## Phase 6: Polish & Deployment

**Purpose**: Ship to Vercel and do the final verification on the real link.

- [ ] T029 [P] Add a short README.md: what the app is, `npm install` / `dev` / `test`, the env vars, the pointer to specs/001-training-calendar/quickstart.md for Supabase and Vercel setup, and the warning never to use the service_role key
- [ ] T030 Run `npm run build` and `npm test`, fix any TypeScript or test failures, and check that the gzipped JS in dist/ is under about 150 KB
- [ ] T031 **(you)** Push to GitHub, import the repo in Vercel (Vite preset), add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for Production and Preview, and deploy. Optionally set the Supabase Site URL (quickstart §3)
- [ ] T032 **(you)** Run the full quickstart §4 checklist on the production URL, including opening it from WhatsApp on a real phone, then share the link with the team. Delete or keep the test account per quickstart §5

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (Phase 1)**: no dependencies. T004 (you) can be done at any time before T006.
- **Foundational (Phase 2)**: needs T001. T006 needs T004 and T005. It blocks all stories.
- **US1 (Phase 3)**: needs Phase 2.
- **US3 (Phase 4)**: needs Phase 2 only (T005/T006), not US1. It can run in parallel
  with US1.
- **US2 (Phase 5)**: needs Phase 2. It reuses US1's DayModal, Header, and App wiring,
  so it starts after T017.
- **Polish (Phase 6)**: after the stories you intend to ship.

### Within stories

- US1: T012–T016 in parallel, then T017, then T018.
- US3: T019, then T020.
- US2: T021–T026 in parallel, then T027, then T028.

## Parallel Example: User Story 1

```text
After T012:
  T013 MonthCalendar.tsx  |  T014 DayModal.tsx  |  T015 styles.css  |  T016 Header.tsx
Then T017 App.tsx wiring.
```

## Parallel Example: User Story 2

```text
T021 validation.ts | T022 validation.test.ts | T023 sessions.ts writes
T024 useAuth.ts    | T025 LoginDialog.tsx    | T026 SessionForm.tsx
Then T027 wiring.
```

## Implementation Strategy

1. **MVP**: Phases 1–3 give a working public calendar with the day modal, and data can
   be entered in the Table Editor.
2. **Security proof**: Phase 4. Write protection is verified before any editing UI
   exists.
3. **Coach editing**: Phase 5.
4. **Ship**: Phase 6.

The estimate is about 4–5 hours of build time in total, plus about 30 minutes of your
dashboard steps.
