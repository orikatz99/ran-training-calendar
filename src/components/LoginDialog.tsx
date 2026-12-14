import { useState, type FormEvent } from 'react'
import { ModalDialog } from './ModalDialog'

interface Props {
  open: boolean
  onClose: () => void
  /** Returns null on success or a Hebrew error message. */
  signIn: (email: string, password: string) => Promise<string | null>
}

/** Coach sign-in ("כניסת מאמן"). Email + password only; no sign-up anywhere. */
export function LoginDialog({ open, onClose, signIn }: Props) {
  return (
    <ModalDialog open={open} onClose={onClose} titleId="login-title" title="כניסת מאמן">
      <LoginForm signIn={signIn} onSuccess={onClose} />
    </ModalDialog>
  )
}

function LoginForm({
  signIn,
  onSuccess,
}: {
  signIn: Props['signIn']
  onSuccess: () => void
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const message = await signIn(email, password)
    setBusy(false)
    if (message) {
      setError(message)
      setPassword('')
    } else {
      onSuccess()
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="login-email">אימייל</label>
        <input
          id="login-email"
          type="email"
          dir="ltr"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="login-password">סיסמה</label>
        <input
          id="login-password"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      {error && (
        <p className="error-text form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-buttons">
        <button type="submit" className="primary" disabled={busy || !email || !password}>
          {busy ? 'מתחבר…' : 'התחברות'}
        </button>
      </div>
    </form>
  )
}
