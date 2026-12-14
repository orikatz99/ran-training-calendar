import { useState, type FormEvent } from 'react'
import { formatTime } from '../lib/dates'
import { createSession, updateSession } from '../lib/sessions'
import type { TrainingSession } from '../lib/types'
import { validateSession, type FieldErrors, type SessionFormValues } from '../lib/validation'
import { ModalDialog } from './ModalDialog'

/** What the form is doing: adding on a date, or editing an existing session. */
export type SessionFormTarget = { mode: 'add'; date: string } | { mode: 'edit'; session: TrainingSession }

interface Props {
  target: SessionFormTarget | null
  onClose: () => void
  /** Called after a successful save, before the form closes. */
  onSaved: () => void
}

const TRAINING_TYPE_SUGGESTIONS = ['אימון כדורסל', 'אימון כושר', 'אימון קליעות']

/**
 * Add/edit form in a dialog stacked above the day modal. Escape / backdrop / X close
 * only this form (returning to the day modal), and are ignored while saving.
 */
export function SessionForm({ target, onClose, onSaved }: Props) {
  const [saving, setSaving] = useState(false)
  const title = target?.mode === 'edit' ? 'עריכת אימון' : 'הוספת אימון'

  return (
    <ModalDialog
      open={target !== null}
      onClose={() => {
        setSaving(false)
        onClose()
      }}
      titleId="session-form-title"
      title={title}
      closeDisabled={saving}
    >
      {target && (
        <SessionFormBody
          target={target}
          onSavingChange={setSaving}
          onDone={() => {
            onSaved()
            onClose()
          }}
          onCancel={onClose}
        />
      )}
    </ModalDialog>
  )
}

function initialValues(target: SessionFormTarget): SessionFormValues {
  if (target.mode === 'add') {
    return { session_date: target.date, start_time: '', end_time: '', venue: '', training_type: '', note: '' }
  }
  const s = target.session
  return {
    session_date: s.session_date,
    start_time: formatTime(s.start_time),
    end_time: s.end_time ? formatTime(s.end_time) : '',
    venue: s.venue,
    training_type: s.training_type,
    note: s.note ?? '',
  }
}

function SessionFormBody({
  target,
  onSavingChange,
  onDone,
  onCancel,
}: {
  target: SessionFormTarget
  onSavingChange: (saving: boolean) => void
  onDone: () => void
  onCancel: () => void
}) {
  const [values, setValues] = useState<SessionFormValues>(() => initialValues(target))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const set = (field: keyof SessionFormValues) => (value: string) => {
    setValues((v) => ({ ...v, [field]: value }))
    setErrors((e) => ({ ...e, [field]: undefined }))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setServerError(null)
    const result = validateSession(values)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    setSaving(true)
    onSavingChange(true)
    const saved =
      target.mode === 'edit'
        ? await updateSession(target.session.id, result.input)
        : await createSession(result.input)
    setSaving(false)
    onSavingChange(false)
    if (saved.error !== null) {
      setServerError(saved.error)
      return
    }
    onDone()
  }

  const fieldProps = (field: keyof SessionFormValues) => ({
    id: `sf-${field}`,
    value: values[field],
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `sf-${field}-error` : undefined,
    disabled: saving,
  })

  const fieldError = (field: keyof SessionFormValues) =>
    errors[field] ? (
      <p id={`sf-${field}-error`} className="error-text field-error">
        {errors[field]}
      </p>
    ) : null

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="sf-session_date">תאריך</label>
        <input type="date" dir="ltr" {...fieldProps('session_date')} onChange={(e) => set('session_date')(e.target.value)} />
        {fieldError('session_date')}
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="sf-start_time">שעת התחלה</label>
          <input type="time" dir="ltr" {...fieldProps('start_time')} onChange={(e) => set('start_time')(e.target.value)} />
          {fieldError('start_time')}
        </div>
        <div className="field">
          <label htmlFor="sf-end_time">
            שעת סיום <span className="muted">(לא חובה)</span>
          </label>
          <input type="time" dir="ltr" {...fieldProps('end_time')} onChange={(e) => set('end_time')(e.target.value)} />
          {fieldError('end_time')}
        </div>
      </div>

      <div className="field">
        <label htmlFor="sf-training_type">סוג אימון</label>
        <input
          type="text"
          dir="auto"
          list="training-type-suggestions"
          maxLength={100}
          {...fieldProps('training_type')}
          onChange={(e) => set('training_type')(e.target.value)}
        />
        <datalist id="training-type-suggestions">
          {TRAINING_TYPE_SUGGESTIONS.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        {fieldError('training_type')}
      </div>

      <div className="field">
        <label htmlFor="sf-venue">מקום</label>
        <input type="text" dir="auto" maxLength={100} {...fieldProps('venue')} onChange={(e) => set('venue')(e.target.value)} />
        {fieldError('venue')}
      </div>

      <div className="field">
        <label htmlFor="sf-note">
          הערה <span className="muted">(לא חובה)</span>
        </label>
        <textarea dir="auto" rows={3} maxLength={500} {...fieldProps('note')} onChange={(e) => set('note')(e.target.value)} />
        {fieldError('note')}
      </div>

      {serverError && (
        <p className="error-text form-error" role="alert">
          {serverError}
        </p>
      )}

      <div className="form-buttons">
        <button type="submit" className="primary" disabled={saving}>
          {saving ? 'שומר…' : 'שמירה'}
        </button>
        <button type="button" onClick={onCancel} disabled={saving}>
          ביטול
        </button>
      </div>
    </form>
  )
}
