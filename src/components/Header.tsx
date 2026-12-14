/** Exact label required by spec FR-010 (letters כ־נ־י־ס־ת מ־א־מ־ן in logical order). */
export const COACH_LOGIN_LABEL = 'כניסת מאמן'

interface Props {
  signedIn: boolean
  onLoginClick: () => void
  onLogoutClick: () => void
}

export function Header({ signedIn, onLoginClick, onLogoutClick }: Props) {
  return (
    <header className="app-header">
      <h1 className="app-title">לוח אימונים</h1>
      <div className="app-auth">
        {signedIn ? (
          <>
            <span className="coach-badge">מצב מאמן</span>
            <button type="button" onClick={onLogoutClick}>
              יציאה
            </button>
          </>
        ) : (
          <button type="button" className="primary" onClick={onLoginClick}>
            {COACH_LOGIN_LABEL}
          </button>
        )}
      </div>
    </header>
  )
}
