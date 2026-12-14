// Maps Supabase / network errors to the Hebrew messages in
// specs/001-training-calendar/contracts/sessions-access.md.

export const HEBREW_ERRORS = {
  invalidCredentials: 'אימייל או סיסמה שגויים',
  notAllowed: 'אין הרשאה לבצע פעולה זו',
  sessionExpired: 'פג תוקף ההתחברות, יש להתחבר מחדש',
  invalidData: 'הנתונים אינם תקינים',
  loadFailed: 'לא ניתן לטעון את האימונים. נסו לרענן.',
  generic: 'אירעה שגיאה, נסו שוב',
} as const

/** Code used by src/lib/sessions.ts when a write returns zero rows (RLS filtered it). */
export const EMPTY_WRITE_RESULT = 'EMPTY_WRITE_RESULT'

interface ErrorLike {
  code?: unknown
  message?: unknown
  name?: unknown
  status?: unknown
}

export function toHebrewError(error: unknown): string {
  const e = (typeof error === 'object' && error !== null ? error : {}) as ErrorLike
  const code = typeof e.code === 'string' ? e.code : ''
  const message = typeof e.message === 'string' ? e.message.toLowerCase() : ''

  if (code === 'invalid_credentials' || message.includes('invalid login credentials')) {
    return HEBREW_ERRORS.invalidCredentials
  }
  if (
    code === 'PGRST301' ||
    code === 'PGRST303' ||
    code === 'session_not_found' ||
    code === 'refresh_token_not_found' ||
    message.includes('jwt expired') ||
    message.includes('auth session missing')
  ) {
    return HEBREW_ERRORS.sessionExpired
  }
  if (code === '42501' || code === EMPTY_WRITE_RESULT) {
    return HEBREW_ERRORS.notAllowed
  }
  if (code === '23514' || code === '22007' || code === '22P02') {
    return HEBREW_ERRORS.invalidData
  }
  if (
    e.name === 'AuthRetryableFetchError' ||
    (error instanceof TypeError && message.includes('fetch')) ||
    message.includes('failed to fetch') ||
    message.includes('networkerror') ||
    message.includes('load failed')
  ) {
    return HEBREW_ERRORS.loadFailed
  }
  return HEBREW_ERRORS.generic
}
