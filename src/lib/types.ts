/** A row of public.training_sessions (see specs/001-training-calendar/data-model.md). */
export interface TrainingSession {
  id: string
  /** Israel calendar date, 'YYYY-MM-DD'. */
  session_date: string
  /** Israel wall-clock time, 'HH:MM' or 'HH:MM:SS' as returned by Postgres. */
  start_time: string
  end_time: string | null
  venue: string
  training_type: string
  note: string | null
  created_at: string
}

/** Fields the coach sends when creating or updating a session. */
export type SessionInput = Omit<TrainingSession, 'id' | 'created_at'>
