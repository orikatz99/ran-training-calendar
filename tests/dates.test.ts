import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  addMonths,
  formatDayHeading,
  formatMonthTitle,
  formatTime,
  israelToday,
  monthGrid,
  monthRange,
  sortSessions,
} from '../src/lib/dates'

// Simulate a viewer whose device is NOT in Israel (spec Story 1 #7).
process.env.TZ = 'America/New_York'

describe('monthGrid (Sunday-first)', () => {
  it('February 2027 starts on Monday and pads to whole weeks', () => {
    const cells = monthGrid(2027, 2)
    expect(cells.length % 7).toBe(0)
    expect(cells.length).toBe(35)
    expect(cells[0]).toBeNull() // Sunday 31 Jan is not part of February
    expect(cells[1]).toBe('2027-02-01') // Monday
    expect(cells.filter(Boolean)).toHaveLength(28)
    expect(cells.at(-7)).toBe('2027-02-28') // Sunday of the last row
  })

  it('March 2027 starts on Monday and has 31 days', () => {
    const cells = monthGrid(2027, 3)
    expect(cells.length).toBe(35)
    expect(cells[1]).toBe('2027-03-01')
    expect(cells.filter(Boolean)).toHaveLength(31)
    expect(cells.at(-1)).toBeNull()
  })

  it('a month starting on Sunday has no leading padding (Feb 2026 = exactly 4 weeks)', () => {
    const cells = monthGrid(2026, 2)
    expect(cells.length).toBe(28)
    expect(cells[0]).toBe('2026-02-01')
    expect(cells.at(-1)).toBe('2026-02-28')
  })

  it('a month starting on Saturday needs 6 rows (May 2027)', () => {
    const cells = monthGrid(2027, 5)
    expect(cells.length).toBe(42)
    expect(cells[6]).toBe('2027-05-01')
  })

  it('handles leap-year February (2028)', () => {
    expect(monthGrid(2028, 2).filter(Boolean).at(-1)).toBe('2028-02-29')
  })
})

describe('monthRange', () => {
  it('returns first and last dates of the month', () => {
    expect(monthRange(2027, 2)).toEqual({ first: '2027-02-01', last: '2027-02-28' })
    expect(monthRange(2026, 12)).toEqual({ first: '2026-12-01', last: '2026-12-31' })
  })
})

describe('addMonths', () => {
  it('wraps December → January', () => {
    expect(addMonths(2026, 12, 1)).toEqual({ year: 2027, month: 1 })
  })
  it('wraps January → December', () => {
    expect(addMonths(2027, 1, -1)).toEqual({ year: 2026, month: 12 })
  })
  it('moves within a year and across several years', () => {
    expect(addMonths(2027, 3, -2)).toEqual({ year: 2027, month: 1 })
    expect(addMonths(2027, 3, 25)).toEqual({ year: 2029, month: 4 })
  })
})

describe('israelToday', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns the Israeli date when the device (New York) is still on the previous day', () => {
    vi.useFakeTimers()
    // 23:30 UTC on 9 March = 18:30 in New York (9 March) = 01:30 in Israel (10 March, UTC+2).
    vi.setSystemTime(new Date('2027-03-09T23:30:00Z'))
    expect(new Date().getDate()).toBe(9) // the device thinks it is the 9th
    expect(israelToday()).toBe('2027-03-10')
  })

  it('respects Israeli summer time (UTC+3)', () => {
    vi.useFakeTimers()
    // 21:30 UTC on 1 July = 00:30 in Israel on 2 July.
    vi.setSystemTime(new Date('2027-07-01T21:30:00Z'))
    expect(israelToday()).toBe('2027-07-02')
  })

  it('accepts an explicit instant', () => {
    expect(israelToday(new Date('2026-12-14T10:00:00Z'))).toBe('2026-12-14')
  })
})

describe('sortSessions', () => {
  it('orders 18:30, 16:00, 17:15 as 16:00, 17:15, 18:30 without mutating the input', () => {
    const input = [
      { id: 'a', start_time: '18:30:00', created_at: '2026-12-01T10:00:00Z' },
      { id: 'b', start_time: '16:00:00', created_at: '2026-12-01T10:00:00Z' },
      { id: 'c', start_time: '17:15:00', created_at: '2026-12-01T10:00:00Z' },
    ]
    expect(sortSessions(input).map((s) => s.start_time)).toEqual([
      '16:00:00',
      '17:15:00',
      '18:30:00',
    ])
    expect(input[0].id).toBe('a')
  })

  it('breaks ties by creation time and mixes HH:MM with HH:MM:SS', () => {
    const sorted = sortSessions([
      { id: 'late', start_time: '17:00', created_at: '2026-12-02T00:00:00Z' },
      { id: 'early', start_time: '17:00:00', created_at: '2026-12-01T00:00:00Z' },
    ])
    expect(sorted.map((s) => s.id)).toEqual(['early', 'late'])
  })
})

describe('formatting', () => {
  it('formatTime trims seconds', () => {
    expect(formatTime('18:00:00')).toBe('18:00')
    expect(formatTime('07:05')).toBe('07:05')
  })

  it('formatMonthTitle is Hebrew and device-time-zone independent', () => {
    const title = formatMonthTitle(2027, 3)
    expect(title).toContain('מרץ')
    expect(title).toContain('2027')
    expect(formatMonthTitle(2027, 1)).toContain('ינואר')
  })

  it('formatDayHeading shows the Hebrew weekday, day, month and year', () => {
    const heading = formatDayHeading('2027-03-10') // a Wednesday
    expect(heading).toContain('רביעי')
    expect(heading).toContain('10')
    expect(heading).toContain('מרץ')
    expect(heading).toContain('2027')
  })
})
