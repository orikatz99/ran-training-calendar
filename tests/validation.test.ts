import { describe, expect, it } from 'vitest'
import { VALIDATION_MESSAGES as M, validateSession, type SessionFormValues } from '../src/lib/validation'

const valid: SessionFormValues = {
  session_date: '2026-12-20',
  start_time: '17:00',
  end_time: '',
  venue: 'אולם בית ספר',
  training_type: 'אימון קליעות',
  note: '',
}

const errorsOf = (overrides: Partial<SessionFormValues>) => {
  const r = validateSession({ ...valid, ...overrides })
  return r.ok ? {} : r.errors
}

describe('validateSession: required fields', () => {
  it('missing start time', () => {
    expect(errorsOf({ start_time: '' }).start_time).toBe(M.startRequired)
  })
  it('blank venue (spaces only)', () => {
    expect(errorsOf({ venue: '   ' }).venue).toBe(M.venueRequired)
  })
  it('blank training type', () => {
    expect(errorsOf({ training_type: '' }).training_type).toBe(M.typeRequired)
  })
  it('missing date', () => {
    expect(errorsOf({ session_date: '' }).session_date).toBe(M.dateRequired)
  })
  it('reports several errors at once', () => {
    const e = errorsOf({ start_time: '', venue: '', training_type: '' })
    expect(Object.keys(e).sort()).toEqual(['start_time', 'training_type', 'venue'])
  })
})

describe('validateSession: lengths', () => {
  it('101-character venue is too long, 100 is fine', () => {
    expect(errorsOf({ venue: 'א'.repeat(101) }).venue).toBe(M.tooLong100)
    expect(errorsOf({ venue: 'א'.repeat(100) }).venue).toBeUndefined()
  })
  it('101-character training type is too long', () => {
    expect(errorsOf({ training_type: 'x'.repeat(101) }).training_type).toBe(M.tooLong100)
  })
  it('501-character note is too long, 500 is fine', () => {
    expect(errorsOf({ note: 'ה'.repeat(501) }).note).toBe(M.tooLong500)
    expect(errorsOf({ note: 'ה'.repeat(500) }).note).toBeUndefined()
  })
  it('length is measured after trimming', () => {
    expect(errorsOf({ venue: `  ${'א'.repeat(100)}  ` }).venue).toBeUndefined()
  })
})

describe('validateSession: end time', () => {
  it('end time equal to start time is rejected', () => {
    expect(errorsOf({ start_time: '17:00', end_time: '17:00' }).end_time).toBe(M.endAfterStart)
  })
  it('end time earlier than start time is rejected', () => {
    expect(errorsOf({ start_time: '17:00', end_time: '16:30' }).end_time).toBe(M.endAfterStart)
  })
  it('end time later than start time is accepted, with or without seconds', () => {
    expect(errorsOf({ start_time: '17:00', end_time: '18:30' }).end_time).toBeUndefined()
    expect(errorsOf({ start_time: '17:00:00', end_time: '17:30' }).end_time).toBeUndefined()
  })
})

describe('validateSession: valid input and normalisation', () => {
  it('valid input with no end time and no note → nulls', () => {
    const r = validateSession({ ...valid, venue: '  אולם בית ספר ', note: '   ' })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.input).toEqual({
      session_date: '2026-12-20',
      start_time: '17:00',
      end_time: null,
      venue: 'אולם בית ספר',
      training_type: 'אימון קליעות',
      note: null,
    })
  })
  it('valid input with end time and note keeps them (trimmed, HH:MM)', () => {
    const r = validateSession({ ...valid, start_time: '16:00:00', end_time: '17:30', note: ' מים ' })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.input.start_time).toBe('16:00')
    expect(r.input.end_time).toBe('17:30')
    expect(r.input.note).toBe('מים')
  })
})
