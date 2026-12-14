import { monthRange } from './dates'
import { EMPTY_WRITE_RESULT, toHebrewError } from './errors'
import { supabase } from './supabase'
import type { SessionInput, TrainingSession } from './types'

/** Either data or a Hebrew error message, never both. */
export type Result<T> = { data: T; error: null } | { data: null; error: string }

const TABLE = 'training_sessions'

/** All sessions in a month, ordered by date, start time, then creation time. Public read. */
export async function listMonth(year: number, month: number): Promise<Result<TrainingSession[]>> {
  const { first, last } = monthRange(year, month)
  try {
    const { data, error } = await supabase
      .from(TABLE)
      .select('*')
      .gte('session_date', first)
      .lte('session_date', last)
      .order('session_date')
      .order('start_time')
      .order('created_at')
    if (error) return { data: null, error: toHebrewError(error) }
    return { data: (data ?? []) as TrainingSession[], error: null }
  } catch (e) {
    return { data: null, error: toHebrewError(e) }
  }
}

// ---------- Coach writes ----------
// Row Level Security is the authority: only Ran's account may write. For UPDATE and
// DELETE, RLS silently filters rows instead of raising an error, so each write asks for
// the affected rows back (.select()) and treats an empty result as "not allowed".

const notAllowed = () => ({ data: null, error: toHebrewError({ code: EMPTY_WRITE_RESULT }) })

/** Insert a session. Requires Ran to be signed in. */
export async function createSession(input: SessionInput): Promise<Result<TrainingSession>> {
  try {
    const { data, error } = await supabase.from(TABLE).insert(input).select()
    if (error) return { data: null, error: toHebrewError(error) }
    if (!data?.length) return notAllowed()
    return { data: data[0] as TrainingSession, error: null }
  } catch (e) {
    return { data: null, error: toHebrewError(e) }
  }
}

/** Update any field of a session (including its date). Requires Ran to be signed in. */
export async function updateSession(
  id: string,
  input: SessionInput,
): Promise<Result<TrainingSession>> {
  try {
    const { data, error } = await supabase.from(TABLE).update(input).eq('id', id).select()
    if (error) return { data: null, error: toHebrewError(error) }
    if (!data?.length) return notAllowed()
    return { data: data[0] as TrainingSession, error: null }
  } catch (e) {
    return { data: null, error: toHebrewError(e) }
  }
}

/** Delete a session. Requires Ran to be signed in. */
export async function deleteSession(id: string): Promise<Result<true>> {
  try {
    const { data, error } = await supabase.from(TABLE).delete().eq('id', id).select('id')
    if (error) return { data: null, error: toHebrewError(error) }
    if (!data?.length) return notAllowed()
    return { data: true, error: null }
  } catch (e) {
    return { data: null, error: toHebrewError(e) }
  }
}
