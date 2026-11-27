import type { DatePrecision } from '../lib/types'

// The row's calendar column: "Nov 24" over the year, as a contents page sets
// dates. Year-only and undated books get a single line.
export function ReleaseDate({ date, precision }: { date: string | null; precision: DatePrecision }) {
  if (!date) return <span className="release-date">TBA</span>
  const d = new Date(date + 'T00:00:00')
  const year = String(d.getFullYear())
  if (precision === 'year') return <span className="release-date">{year}</span>
  const top = d.toLocaleDateString('en-US', precision === 'month' ? { month: 'short' } : { month: 'short', day: 'numeric' })
  return (
    <span className="release-date">
      {top} <span className="release-year">{year}</span>
    </span>
  )
}
