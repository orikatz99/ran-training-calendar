# Contract: Training Sessions Access

The app has no custom API. The browser calls the Supabase Data API (PostgREST) with
`@supabase/supabase-js`, using the anon/publishable key. This contract defines who may
do what, and the exact calls the frontend makes.

## Access matrix (enforced by Postgres grants + RLS)

| Caller | Role / identity | SELECT | INSERT | UPDATE | DELETE |
|--------|-----------------|:------:|:------:|:------:|:------:|
| Signed-out visitor | `anon` | ✅ all rows | ❌ no grant (`42501`) | ❌ no grant (`42501`) | ❌ no grant (`42501`) |
| Other signed-in account | `authenticated`, uid ≠ Ran | ✅ all rows | ❌ RLS (`42501`) | ❌ 0 rows affected | ❌ 0 rows affected |
| Ran | `authenticated`, uid = Ran | ✅ all rows | ✅ | ✅ | ✅ |

Notes:

- For UPDATE and DELETE, RLS filters the target rows instead of raising an error, so a
  denied call by another account "succeeds" with zero rows changed. The frontend
  requests `.select()` on writes and treats an empty result as "not allowed".
- `verify-rls.ts` re-reads the row after each denied write to prove it is unchanged.

## Frontend calls (`src/lib/sessions.ts`)

| Function | supabase-js call | Used by |
|----------|------------------|---------|
| `listMonth(year, month)` | `from('training_sessions').select('*').gte('session_date', first).lte('session_date', last).order('session_date').order('start_time').order('created_at')` | Public calendar |
| `createSession(input)` | `.insert(input).select().single()` | Coach: add |
| `updateSession(id, input)` | `.update(input).eq('id', id).select().single()` | Coach: edit |
| `deleteSession(id)` | `.delete().eq('id', id).select()` (expects 1 row) | Coach: delete |

`input` = `{ session_date: 'YYYY-MM-DD', start_time: 'HH:MM', end_time: 'HH:MM' | null,
venue, training_type, note: string | null }`. Blank optional strings are sent as `null`.

## Auth calls (`supabase.auth`)

| Action | Call |
|--------|------|
| Coach sign-in ("כניסת מאמן") | `signInWithPassword({ email, password })` |
| Sign out ("יציאה") | `signOut()` |
| Track state | `getSession()` on load + `onAuthStateChange` |

There is no `signUp`, OAuth, or magic link. Sign-ups are also disabled on the server.

## Error → Hebrew message (`src/lib/errors.ts`)

| Condition | Message |
|-----------|---------|
| Invalid credentials | אימייל או סיסמה שגויים |
| `42501` / empty write result | אין הרשאה לבצע פעולה זו |
| JWT expired / no session on write | פג תוקף ההתחברות, יש להתחבר מחדש |
| `23514` check violation | הנתונים אינם תקינים |
| Network / load failure | לא ניתן לטעון את האימונים. נסו לרענן. |
| Anything else | אירעה שגיאה, נסו שוב |
