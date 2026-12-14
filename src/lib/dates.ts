// Pure date helpers. Session dates/times are stored as Israel wall-clock values
// ('YYYY-MM-DD' and 'HH:MM[:SS]'), so nothing here converts time zones except
// israelToday(), which asks what today's date is in Asia/Jerusalem.
// Calendar maths uses UTC Date objects purely as a date calculator, never the
// device's local time zone, so results are identical on every device.

export const ISRAEL_TZ = 'Asia/Jerusalem'

/** Month is 1–12 throughout this module. */
export interface YearMonth {
  year: number
  month: number
}

const pad2 = (n: number) => String(n).padStart(2, '0')

export function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`
}

/** Today's date in Israel as 'YYYY-MM-DD', regardless of the device time zone. */
export function israelToday(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ISRAEL_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/** The year and month of an ISO date string. */
export function yearMonthOf(isoDate: string): YearMonth {
  const [year, month] = isoDate.split('-').map(Number)
  return { year, month }
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/**
 * Cells for a Sunday-first month grid: leading/trailing `null`s pad the month to
 * whole weeks, and each day is an ISO date string. Length is always a multiple of 7.
 */
export function monthGrid(year: number, month: number): (string | null)[] {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay() // 0 = Sunday
  const cells: (string | null)[] = Array(firstWeekday).fill(null)
  for (let day = 1; day <= daysInMonth(year, month); day++) {
    cells.push(toIsoDate(year, month, day))
  }
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

/** First and last ISO dates of a month, for range queries. */
export function monthRange(year: number, month: number): { first: string; last: string } {
  return {
    first: toIsoDate(year, month, 1),
    last: toIsoDate(year, month, daysInMonth(year, month)),
  }
}

/** Move by `delta` months, wrapping years. */
export function addMonths(year: number, month: number, delta: number): YearMonth {
  const index = year * 12 + (month - 1) + delta
  return { year: Math.floor(index / 12), month: (index % 12 + 12) % 12 + 1 }
}

/** Hebrew month title, e.g. "מרץ 2027". */
export function formatMonthTitle(year: number, month: number): string {
  return new Intl.DateTimeFormat('he-IL', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(year, month - 1, 1)))
}

/** Hebrew day heading, e.g. "יום רביעי, 10 במרץ 2027". */
export function formatDayHeading(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Intl.DateTimeFormat('he-IL', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(year, month - 1, day)))
}

/** 'HH:MM:SS' or 'HH:MM' → 'HH:MM'. */
export function formatTime(time: string): string {
  return time.slice(0, 5)
}

/** Sort by start time, then creation time; returns a new array. */
export function sortSessions<T extends { start_time: string; created_at: string }>(
  sessions: readonly T[],
): T[] {
  return [...sessions].sort(
    (a, b) =>
      formatTime(a.start_time).localeCompare(formatTime(b.start_time)) ||
      a.created_at.localeCompare(b.created_at),
  )
}
