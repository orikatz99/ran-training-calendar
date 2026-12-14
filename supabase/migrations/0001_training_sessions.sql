-- 0001_training_sessions.sql
-- Training sessions table, constraints, privileges, and Row Level Security.
--
-- BEFORE RUNNING: replace <RAN_USER_UUID> (4 places) with Ran's Supabase User UID in a
-- LOCAL COPY of this file (see specs/001-training-calendar/quickstart.md §1 step 5).
-- The committed file keeps the placeholder on purpose.
--
-- Access rules (constitution Principle II, spec FR-016/FR-017):
--   * everyone (anon + authenticated) may SELECT
--   * only Ran's user id may INSERT / UPDATE / DELETE
--   * anon has no write privileges at all (defense in depth)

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
