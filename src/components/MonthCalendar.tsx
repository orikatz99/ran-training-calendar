import { formatDayHeading, formatMonthTitle, monthGrid } from '../lib/dates'

const WEEKDAYS = [
  { short: 'א׳', long: 'ראשון' },
  { short: 'ב׳', long: 'שני' },
  { short: 'ג׳', long: 'שלישי' },
  { short: 'ד׳', long: 'רביעי' },
  { short: 'ה׳', long: 'חמישי' },
  { short: 'ו׳', long: 'שישי' },
  { short: 'ש׳', long: 'שבת' },
]

function countLabel(n: number): string {
  if (n === 0) return 'אין אימונים'
  if (n === 1) return 'אימון אחד'
  return `${n} אימונים`
}

interface Props {
  year: number
  month: number
  /** Israel "today" as YYYY-MM-DD. */
  today: string
  sessionCountByDate: Record<string, number>
  onPrev: () => void
  onNext: () => void
  onSelectDate: (isoDate: string) => void
}

/**
 * Sunday-first month grid. The page is dir="rtl", so the CSS grid flows right-to-left:
 * Sunday is the rightmost column and "previous month" sits on the right.
 */
export function MonthCalendar({
  year,
  month,
  today,
  sessionCountByDate,
  onPrev,
  onNext,
  onSelectDate,
}: Props) {
  const title = formatMonthTitle(year, month)
  const cells = monthGrid(year, month)

  return (
    <section className="calendar" aria-labelledby="calendar-title">
      <div className="calendar-nav">
        {/* Arrows are U+2192/U+2190, which are not bidi-mirrored, so they point as drawn. */}
        <button
          type="button"
          className="icon-button"
          onClick={onPrev}
          aria-label="החודש הקודם"
          title="החודש הקודם"
        >
          <span aria-hidden="true">→</span>
        </button>
        <h2 id="calendar-title" className="calendar-title" aria-live="polite">
          {title}
        </h2>
        <button
          type="button"
          className="icon-button"
          onClick={onNext}
          aria-label="החודש הבא"
          title="החודש הבא"
        >
          <span aria-hidden="true">←</span>
        </button>
      </div>

      <div className="calendar-grid">
        {WEEKDAYS.map((d) => (
          <div key={d.short} className="weekday" aria-hidden="true" title={d.long}>
            {d.short}
          </div>
        ))}

        {cells.map((iso, i) => {
          if (!iso) return <div key={`pad-${i}`} className="day day-pad" aria-hidden="true" />
          const count = sessionCountByDate[iso] ?? 0
          const isToday = iso === today
          const classes = ['day', count > 0 && 'has-sessions', isToday && 'is-today']
            .filter(Boolean)
            .join(' ')
          return (
            <button
              key={iso}
              type="button"
              className={classes}
              onClick={() => onSelectDate(iso)}
              aria-label={`${formatDayHeading(iso)}, ${countLabel(count)}${isToday ? ', היום' : ''}`}
              aria-current={isToday ? 'date' : undefined}
            >
              <span className="day-number">{Number(iso.slice(8))}</span>
              {count > 0 && <span className="day-dot" aria-hidden="true" />}
            </button>
          )
        })}
      </div>
    </section>
  )
}
