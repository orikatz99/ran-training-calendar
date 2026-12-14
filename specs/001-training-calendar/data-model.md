# Data Model: Team Training Calendar

## Entity: Training Session → `public.training_sessions`

| Column | Type | Null | Rule | Spec |
|--------|------|------|------|------|
| `id` | `uuid` | no | default `gen_random_uuid()`, PK | — |
| `session_date` | `date` | no | Israel calendar date | FR-008 |
| `start_time` | `time` | no | Israel wall-clock time | FR-007, FR-013 |
| `end_time` | `time` | yes | if set, must be `> start_time` (no crossing midnight) | FR-013 |
| `venue` | `text` | no | trimmed, 1–100 chars | FR-013 |
| `training_type` | `text` | no | trimmed, 1–100 chars, free text | FR-013 |
| `note` | `text` | yes | at most 500 chars | FR-007 |
| `created_at` | `timestamptz` | no | default `now()` | — |

- **Index**: `(session_date, start_time)`, which serves the month range query and the
  per-day ordering.
- **Ordering**: within a day, sessions are ordered by `start_time`, then `created_at`
  as a tie-break.
- **State transitions**: none. A session is created, edited (any field, including its
  date), or deleted.

## Entity: Coach Account → Supabase `auth.users`

Ran's single row in `auth.users`, created in the dashboard. It is referenced only by
its UUID in the RLS policies. There is no app-side profile table.

## Migration: `supabase/migrations/0001_training_sessions.sql`

Replace `<RAN_USER_UUID>` (4 places) with Ran's User UID before running it.

```sql
create table public.training_sessions (
  id            uuid primary key default gen_random_uuid(),
  session_date  date not null,
  start_time    time not null,
  end_time      time,
  venue         text not null,
  training_type text not null,
  note          text,
  created_at    timestamptz not null default now(),

  constraint venue_not_blank
    check (char_length(btrim(venue)) between 1 and 100),
  constraint training_type_not_blank
    check (char_length(btrim(training_type)) between 1 and 100),
  constraint note_length
    check (note is null or char_length(note) <= 500),
  constraint end_after_start
    check (end_time is null or end_time > start_time)
);

create index training_sessions_date_time_idx
  on public.training_sessions (session_date, start_time);

-- Privileges: reads for everyone, writes only possible for signed-in users
revoke all on public.training_sessions from anon, authenticated;
grant select on public.training_sessions to anon, authenticated;
grant insert, update, delete on public.training_sessions to authenticated;

-- Row Level Security
alter table public.training_sessions enable row level security;

create policy "public read"
  on public.training_sessions for select
  to anon, authenticated
  using (true);

create policy "coach insert"
  on public.training_sessions for insert
  to authenticated
  with check ((select auth.uid()) = '<RAN_USER_UUID>'::uuid);

create policy "coach update"
  on public.training_sessions for update
  to authenticated
  using      ((select auth.uid()) = '<RAN_USER_UUID>'::uuid)
  with check ((select auth.uid()) = '<RAN_USER_UUID>'::uuid);

create policy "coach delete"
  on public.training_sessions for delete
  to authenticated
  using ((select auth.uid()) = '<RAN_USER_UUID>'::uuid);
```

## Client-side mirror (`src/lib/validation.ts`)

`validateSession()` applies the same rules before saving, so Ran sees Hebrew messages
without a round trip:

- "יש להזין שעת התחלה"
- "יש להזין מקום"
- "יש להזין סוג אימון"
- "שעת הסיום חייבת להיות אחרי שעת ההתחלה"
- "הטקסט ארוך מדי"

The database constraints remain the authority.
