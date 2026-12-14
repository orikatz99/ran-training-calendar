import type { ReactNode } from 'react'
import { formatDayHeading, formatTime } from '../lib/dates'
import type { TrainingSession } from '../lib/types'
import { ModalDialog } from './ModalDialog'

interface Props {
  /** The selected date (YYYY-MM-DD). The modal is open while this is non-null. */
  date: string | null
  /** That day's sessions, already sorted by start time. */
  sessions: TrainingSession[]
  loading?: boolean
  onClose: () => void
  /** Coach-only content above the list (the "add session" button, errors). */
  headerActions?: ReactNode
  /** Coach-only per-session actions (edit / delete). */
  renderSessionActions?: (session: TrainingSession) => ReactNode
}

/**
 * Day modal over the calendar, the same on phones and desktop. The calendar stays
 * visible behind a dimmed, blurred ::backdrop (styles.css). Closing (X, backdrop,
 * Escape) only clears the selected date; the visible month lives in App.
 */
export function DayModal({
  date,
  sessions,
  loading = false,
  onClose,
  headerActions,
  renderSessionActions,
}: Props) {
  return (
    <ModalDialog
      open={date !== null}
      onClose={onClose}
      titleId="day-modal-title"
      title={date ? formatDayHeading(date) : ''}
    >
      {headerActions && <div className="modal-actions">{headerActions}</div>}

      {loading ? (
        <p className="muted">טוען…</p>
      ) : sessions.length === 0 ? (
        <p className="empty-day">אין אימונים בתאריך הזה</p>
      ) : (
        <ul className="session-list">
          {sessions.map((s) => (
            <li key={s.id} className="session">
              {/* Times are forced LTR so "16:00–17:30" never renders reversed in RTL. */}
              <div className="session-time" dir="ltr">
                {formatTime(s.start_time)}
                {s.end_time && `–${formatTime(s.end_time)}`}
              </div>
              <div className="session-type free-text" dir="auto">
                {s.training_type}
              </div>
              <div className="session-venue">
                <span className="label">מקום: </span>
                <bdi className="free-text">{s.venue}</bdi>
              </div>
              {s.note && (
                <p className="session-note free-text" dir="auto">
                  {s.note}
                </p>
              )}
              {renderSessionActions && (
                <div className="session-actions">{renderSessionActions(s)}</div>
              )}
            </li>
          ))}
        </ul>
      )}
    </ModalDialog>
  )
}
