/**
 * Live check of database-enforced write protection (spec User Story 3, FR-016/FR-017, SC-004).
 *
 *   npx tsx scripts/verify-rls.ts
 *
 * Uses ONLY the public anon/publishable key plus real sign-ins, i.e. exactly what an
 * outsider could do. It never uses a service_role/secret key and refuses to run if one
 * is configured. Credentials are read from .env.local and are never printed.
 *
 * Every write targets a single test row that this script creates (dated 2099-01-01 and
 * tagged with a unique run id). Cleanup deletes only that row (and, if RLS were broken,
 * any row the script itself managed to create). No other rows are touched.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// ---------- configuration ----------

const envPath = fileURLToPath(new URL('../.env.local', import.meta.url))
if (existsSync(envPath)) process.loadEnvFile(envPath) // does not override variables already set

const REQUIRED = [
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_ANON_KEY',
  'TEST_COACH_EMAIL',
  'TEST_COACH_PASSWORD',
  'TEST_OTHER_EMAIL',
  'TEST_OTHER_PASSWORD',
] as const

const missing = REQUIRED.filter((name) => !process.env[name]?.trim())
if (missing.length) {
  console.error(`Missing values in .env.local: ${missing.join(', ')}`)
  console.error('Fill them in (see .env.example) and run again. Nothing was checked.')
  process.exit(2)
}

function looksSecret(value: string): boolean {
  if (value.startsWith('sb_secret_')) return true
  const parts = value.split('.')
  if (parts.length !== 3) return false
  try {
    return JSON.parse(Buffer.from(parts[1], 'base64url').toString()).role === 'service_role'
  } catch {
    return false
  }
}

const secretVars = Object.entries(process.env)
  .filter(([name, value]) => /SERVICE_ROLE|SECRET_KEY/i.test(name) || (value && looksSecret(value)))
  .map(([name]) => name)
if (secretVars.length) {
  console.error(
    `Refusing to run: these environment variables look like a Supabase secret/service_role key: ` +
      `${secretVars.join(', ')}. This check must use only the public anon/publishable key.`,
  )
  process.exit(2)
}

const url = process.env.VITE_SUPABASE_URL!.trim()
const anonKey = process.env.VITE_SUPABASE_ANON_KEY!.trim()
const coach = { email: process.env.TEST_COACH_EMAIL!.trim(), password: process.env.TEST_COACH_PASSWORD! }
const other = { email: process.env.TEST_OTHER_EMAIL!.trim(), password: process.env.TEST_OTHER_PASSWORD! }

if (coach.email.toLowerCase() === other.email.toLowerCase()) {
  console.error('TEST_COACH_EMAIL and TEST_OTHER_EMAIL must be different accounts.')
  process.exit(2)
}

// ---------- helpers ----------

const TABLE = 'training_sessions'
const RUN_ID = `rls-check-${Date.now().toString(36)}`
const FIXTURE = {
  session_date: '2099-01-01',
  start_time: '10:00',
  end_time: null,
  venue: `RLS TEST ${RUN_ID}`,
  training_type: 'RLS verification',
  note: 'Created by scripts/verify-rls.ts; deleted automatically at the end of the run.',
}

/** A separate client per role, with no persisted session, so identities never mix. */
const newClient = () =>
  createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })

let failures = 0
function check(name: string, ok: boolean, detail = '') {
  if (!ok) failures++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`)
}

type PgError = { code?: string; message?: string } | null
const describe = (error: PgError, rows: unknown[] | null) =>
  error ? `error ${error.code ?? ''} ${error.message ?? ''}`.trim() : `${rows?.length ?? 0} row(s) affected`

/** Ids of rows this run created, so cleanup can remove exactly those. */
const createdIds = new Set<string>()

async function signIn(client: SupabaseClient, who: 'coach' | 'other') {
  const creds = who === 'coach' ? coach : other
  const { data, error } = await client.auth.signInWithPassword(creds)
  // Never print the email or password; the Supabase error message contains neither.
  if (error || !data.user) {
    throw new Error(
      `Could not sign in as the ${who === 'coach' ? 'coach (TEST_COACH_*)' : 'other test account (TEST_OTHER_*)'}: ` +
        `${error?.message ?? 'no user returned'}. Check the values in .env.local.`,
    )
  }
  return data.user.id
}

async function readFixture(client: SupabaseClient, id: string) {
  const { data, error } = await client.from(TABLE).select('*').eq('id', id)
  return { row: data?.[0] ?? null, count: data?.length ?? 0, error }
}

/** Run a write that should be denied; record any row it unexpectedly created. */
async function deniedInsert(client: SupabaseClient, label: string) {
  const { data, error } = await client
    .from(TABLE)
    .insert({ ...FIXTURE, venue: `${FIXTURE.venue} ${label}` })
    .select('id')
  const rows: { id: string }[] = data ?? []
  for (const r of rows) createdIds.add(r.id)
  return { ok: error?.code === '42501' && rows.length === 0, detail: describe(error, rows) }
}

async function deniedUpdate(client: SupabaseClient, id: string) {
  const { data, error } = await client
    .from(TABLE)
    .update({ venue: 'HACKED' })
    .eq('id', id)
    .select('id')
  return { ok: !!error || data?.length === 0, detail: describe(error, data) }
}

async function deniedDelete(client: SupabaseClient, id: string) {
  const { data, error } = await client.from(TABLE).delete().eq('id', id).select('id')
  return { ok: !!error || data?.length === 0, detail: describe(error, data) }
}

// ---------- the checks ----------

const anon = newClient()
const coachClient = newClient()
const otherClient = newClient()
let fixtureId: string | null = null

try {
  console.log('\n— Signed-out visitor (anon key, no sign-in)')
  {
    const { error } = await anon.from(TABLE).select('id').limit(1)
    check('signed-out visitor can read sessions', !error, error ? describe(error, null) : '')
    const ins = await deniedInsert(anon, 'anon')
    check('signed-out visitor cannot insert', ins.ok, ins.detail)
  }

  console.log('\n— Ran (coach account)')
  const coachId = await signIn(coachClient, 'coach')
  {
    const { data, error } = await coachClient.from(TABLE).insert(FIXTURE).select('*').single()
    if (data?.id) {
      fixtureId = data.id
      createdIds.add(data.id)
    }
    check('Ran can insert (creates the test row dated 2099-01-01)', !error && !!data?.id, describe(error, data ? [data] : null))
  }
  if (!fixtureId) throw new Error('Cannot continue without the test row; is <RAN_USER_UUID> in the policies set to Ran\'s UID?')

  console.log('\n— Signed-out visitor vs. the test row')
  {
    const read = await readFixture(anon, fixtureId)
    check('signed-out visitor can read the test row', read.count === 1, read.error ? describe(read.error, null) : '')
    const upd = await deniedUpdate(anon, fixtureId)
    check('signed-out visitor cannot update', upd.ok, upd.detail)
    const del = await deniedDelete(anon, fixtureId)
    check('signed-out visitor cannot delete', del.ok, del.detail)
    const after = await readFixture(coachClient, fixtureId)
    check('test row unchanged after signed-out attempts', after.count === 1 && after.row?.venue === FIXTURE.venue)
  }

  console.log('\n— Other signed-in account (TEST_OTHER_*)')
  {
    const otherId = await signIn(otherClient, 'other')
    check('other account is a different user than Ran', otherId !== coachId)
    const read = await readFixture(otherClient, fixtureId)
    check('other account can read the test row', read.count === 1, read.error ? describe(read.error, null) : '')
    const ins = await deniedInsert(otherClient, 'other')
    check('other account cannot insert', ins.ok, ins.detail)
    const upd = await deniedUpdate(otherClient, fixtureId)
    check('other account cannot update', upd.ok, upd.detail)
    const del = await deniedDelete(otherClient, fixtureId)
    check('other account cannot delete', del.ok, del.detail)
    const after = await readFixture(coachClient, fixtureId)
    check('test row unchanged after other-account attempts', after.count === 1 && after.row?.venue === FIXTURE.venue)
    await otherClient.auth.signOut()
  }

  console.log('\n— Ran updates and deletes the test row')
  {
    const newVenue = `${FIXTURE.venue} (updated)`
    const { data, error } = await coachClient
      .from(TABLE)
      .update({ venue: newVenue, start_time: '11:00' })
      .eq('id', fixtureId)
      .select('*')
    check('Ran can update', !error && data?.length === 1, describe(error, data))
    const seen = await readFixture(anon, fixtureId)
    check(
      'update is visible to a signed-out visitor',
      seen.row?.venue === newVenue && String(seen.row?.start_time).startsWith('11:00'),
    )

    const del = await coachClient.from(TABLE).delete().eq('id', fixtureId).select('id')
    check('Ran can delete', !del.error && del.data?.length === 1, describe(del.error, del.data))
    if (!del.error && del.data?.length === 1) createdIds.delete(fixtureId)
    const gone = await readFixture(anon, fixtureId)
    check('deleted row is gone for a signed-out visitor', gone.count === 0)
  }
} catch (e) {
  failures++
  console.log(`FAIL  ${(e as Error).message}`)
} finally {
  // Remove only rows this run created (normally none are left by now).
  if (createdIds.size) {
    const ids = [...createdIds]
    const { data, error } = await coachClient.from(TABLE).delete().in('id', ids).select('id')
    const removed = data?.length ?? 0
    if (error || removed !== ids.length) {
      failures++
      console.log(
        `FAIL  cleanup: could not delete ${ids.length - removed} test row(s). ` +
          `Delete rows with venue starting "RLS TEST ${RUN_ID}" in the Supabase Table Editor.`,
      )
    } else {
      console.log(`\n(cleanup: removed ${removed} test row(s) created by this run)`)
    }
  }
  await coachClient.auth.signOut()
}

console.log(
  failures === 0
    ? '\nALL CHECKS PASSED: only Ran can create, update, or delete sessions; everyone can read.'
    : `\n${failures} CHECK(S) FAILED. Do not deploy until this passes.`,
)
process.exit(failures === 0 ? 0 : 1)
