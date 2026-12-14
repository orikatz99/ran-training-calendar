// Client-side mirror of the database constraints in
// supabase/migrations/0001_training_sessions.sql. The database stays the authority;
// this only gives Ran Hebrew messages before a round trip.
import type { SessionInput } from './types'

/** Raw form values: every field is a string; empty string = not filled in. */
export interface SessionFormValues {
  session_date: string
  start_time: string
  end_time: string
  venue: string
  training_type: string
  note: string
}

export type FieldErrors = Partial<Record<keyof SessionFormValues, string>>

export const VALIDATION_MESSAGES = {
  dateRequired: 'יש לבחור תאריך',
  startRequired: 'יש להזין שעת התחלה',
  venueRequired: 'יש להזין מקום',
  typeRequired: 'יש להזין סוג אימון',
  endAfterStart: 'שעת הסיום חייבת להיות אחרי שעת ההתחלה',
  tooLong100: 'הטקסט ארוך מדי (עד 100 תווים)',
  tooLong500: 'הטקסט ארוך מדי (עד 500 תווים)',
  invalidTime: 'שעה לא תקינה',
  invalidDate: 'תאריך לא תקין',
} as const

const M = VALIDATION_MESSAGES
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/

/** Characters as Postgres char_length counts them (code points, not UTF-16 units). */
const charLength = (s: string) => [...s].length

const isRealDate = (iso: string) => {
  if (!DATE_RE.test(iso)) return false
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

export type ValidationResult = { ok: true; input: SessionInput } | { ok: false; errors: FieldErrors }

export function validateSession(values: SessionFormValues): ValidationResult {
  const errors: FieldErrors = {}

  const date = values.session_date.trim()
  if (!date) errors.session_date = M.dateRequired
  else if (!isRealDate(date)) errors.session_date = M.invalidDate

  const start = values.start_time.trim()
  if (!start) errors.start_time = M.startRequired
  else if (!TIME_RE.test(start)) errors.start_time = M.invalidTime

  const end = values.end_time.trim()
  if (end && !TIME_RE.test(end)) errors.end_time = M.invalidTime
  else if (end && start && TIME_RE.test(start) && end.slice(0, 5) <= start.slice(0, 5)) {
    errors.end_time = M.endAfterStart
  }

  const venue = values.venue.trim()
  if (!venue) errors.venue = M.venueRequired
  else if (charLength(venue) > 100) errors.venue = M.tooLong100

  const trainingType = values.training_type.trim()
  if (!trainingType) errors.training_type = M.typeRequired
  else if (charLength(trainingType) > 100) errors.training_type = M.tooLong100

  const note = values.note.trim()
  if (charLength(note) > 500) errors.note = M.tooLong500

  if (Object.keys(errors).length > 0) return { ok: false, errors }

  return {
    ok: true,
    input: {
      session_date: date,
      start_time: start.slice(0, 5),
      end_time: end ? end.slice(0, 5) : null,
      venue,
      training_type: trainingType,
      note: note || null,
    },
  }
}
