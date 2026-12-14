import { useEffect, useMemo, useState } from 'react'
import { DayModal } from './components/DayModal'
import { Header } from './components/Header'
import { LoginDialog } from './components/LoginDialog'
import { MonthCalendar } from './components/MonthCalendar'
import { SessionForm, type SessionFormTarget } from './components/SessionForm'
import { useAuth } from './hooks/useAuth'
import { addMonths, israelToday, sortSessions, yearMonthOf, type YearMonth } from './lib/dates'
import { HEBREW_ERRORS } from './lib/errors'
import { deleteSession, listMonth } from './lib/sessions'
import type { TrainingSession } from './lib/types'

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; sessions: TrainingSession[] }
  | { status: 'error' }

const NO_SESSIONS: TrainingSession[] = []

export default function App() {
  const today = israelToday()
  const { user, signIn, signOut } = useAuth()
  const isCoach = user !== null // cosmetic only: RLS decides who may actually write

  // The visible month. Only the month arrows change it; closing a modal never does.
  const [viewMonth, setViewMonth] = useState<YearMonth>(() => yearMonthOf(today))
  // null = no day modal. Nothing is selected on first load.
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [load, setLoad] = useState<LoadState>({ status: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)

  const [loginOpen, setLoginOpen] = useState(false)
  const [formTarget, setFormTarget] = useState<SessionFormTarget | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false // ignore stale responses when the month changes quickly
    listMonth(viewMonth.year, viewMonth.month).then((result) => {
      if (cancelled) return
      setLoad(
        result.error === null ? { status: 'ready', sessions: result.data } : { status: 'error' },
      )
    })
    return () => {
      cancelled = true
    }
  }, [viewMonth.year, viewMonth.month, reloadKey])

  const sessions = useMemo(
    () => (load.status === 'ready' ? load.sessions : NO_SESSIONS),
    [load],
  )

  const sessionCountByDate = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const s of sessions) counts[s.session_date] = (counts[s.session_date] ?? 0) + 1
    return counts
  }, [sessions])

  const selectedSessions = useMemo(
    () => (selectedDate ? sortSessions(sessions.filter((s) => s.session_date === selectedDate)) : []),
    [sessions, selectedDate],
  )

  const changeMonth = (delta: number) => {
    setLoad({ status: 'loading' })
    setViewMonth((m) => addMonths(m.year, m.month, delta))
  }

  const retry = () => {
    setLoad({ status: 'loading' })
    setReloadKey((k) => k + 1)
  }

  /** Refetch the visible month after a write, keeping the month and the open day. */
  const refresh = () => setReloadKey((k) => k + 1)

  const selectDate = (date: string) => {
    setActionError(null)
    setSelectedDate(date)
  }

  const handleDelete = async (session: TrainingSession) => {
    if (!window.confirm('למחוק את האימון?')) return
    setActionError(null)
    setDeletingId(session.id)
    const result = await deleteSession(session.id)
    setDeletingId(null)
    if (result.error !== null) {
      setActionError(result.error)
      return
    }
    refresh()
  }

  return (
    <main className="app">
      <Header
        signedIn={isCoach}
        onLoginClick={() => setLoginOpen(true)}
        onLogoutClick={() => void signOut()}
      />

      <MonthCalendar
        year={viewMonth.year}
        month={viewMonth.month}
        today={today}
        sessionCountByDate={sessionCountByDate}
        onPrev={() => changeMonth(-1)}
        onNext={() => changeMonth(1)}
        onSelectDate={selectDate}
      />

      {load.status === 'loading' && (
        <p className="status muted" role="status">
          טוען אימונים…
        </p>
      )}
      {load.status === 'error' && (
        <div className="status error-text" role="alert">
          <p>{HEBREW_ERRORS.loadFailed}</p>
          <button type="button" onClick={retry}>
            נסו שוב
          </button>
        </div>
      )}

      <DayModal
        date={selectedDate}
        sessions={selectedSessions}
        loading={load.status === 'loading'}
        onClose={() => {
          setSelectedDate(null)
          setActionError(null)
        }}
        headerActions={
          isCoach && selectedDate ? (
            <>
              <button
                type="button"
                className="primary"
                onClick={() => {
                  setActionError(null)
                  setFormTarget({ mode: 'add', date: selectedDate })
                }}
              >
                הוספת אימון
              </button>
              {actionError && (
                <p className="error-text form-error" role="alert">
                  {actionError}
                </p>
              )}
            </>
          ) : undefined
        }
        renderSessionActions={
          isCoach
            ? (s) => (
                <>
                  <button
                    type="button"
                    disabled={deletingId !== null}
                    onClick={() => {
                      setActionError(null)
                      setFormTarget({ mode: 'edit', session: s })
                    }}
                  >
                    עריכה
                  </button>
                  <button
                    type="button"
                    className="danger"
                    disabled={deletingId !== null}
                    onClick={() => void handleDelete(s)}
                  >
                    {deletingId === s.id ? 'מוחק…' : 'מחיקה'}
                  </button>
                </>
              )
            : undefined
        }
      />

      <SessionForm target={formTarget} onClose={() => setFormTarget(null)} onSaved={refresh} />

      <LoginDialog open={loginOpen} onClose={() => setLoginOpen(false)} signIn={signIn} />
    </main>
  )
}
