import logoUrl from '../assets/ramat-hasharon-logo.jpg'

/** Exact label required by spec FR-010 (letters כ־נ־י־ס־ת מ־א־מ־ן in logical order). */
export const COACH_LOGIN_LABEL = 'כניסת מאמן'

/** Page heading, exactly as requested (ASCII apostrophe after ב). */
export const APP_TITLE = "לוח אימונים נערות ב' על"

interface Props {
  signedIn: boolean
  onLoginClick: () => void
  onLogoutClick: () => void
}

export function Header({ signedIn, onLoginClick, onLogoutClick }: Props) {
  return (
    <header className="app-header">
      <div className="app-brand">
        {/* Square 447×447 source; width/height reserve the space and keep the 1:1 ratio. */}
        <img className="app-logo" src={logoUrl} alt="רמת השרון" width={447} height={447} />
        <h1 className="app-title">{APP_TITLE}</h1>
      </div>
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
