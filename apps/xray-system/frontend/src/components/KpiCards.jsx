// KPI cards row — muted label, bold number, uniform neutral styling.
// Matches the Finance Payroll pattern so every list page has the same
// visual language for summary numbers. No color coding by default —
// the number itself carries the signal; color variants are saved for
// true emphasis (one per row at most).
//
// Props:
//   items = [{label, value, emphasis?}]
//     value may be a number (auto-formatted with thaiNumber) or any
//     React node for custom formatting (e.g., "฿1,200").
//     emphasis: true → number rendered in primary color (rare).
//   cols (optional) — grid column count; defaults to items.length
//     clamped to [1..5]

const thaiNumber = new Intl.NumberFormat('th-TH')

const GRID_COLS = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-2 md:grid-cols-4',
  5: 'grid-cols-2 md:grid-cols-5',
}

function formatValue(v) {
  if (typeof v === 'number') return thaiNumber.format(v)
  return v
}

export default function KpiCards({ items = [], cols }) {
  if (!items.length) return null
  const effectiveCols = Math.min(Math.max(cols ?? items.length, 1), 5)
  const gridClass = GRID_COLS[effectiveCols] || GRID_COLS[3]
  return (
    <div className={`mb-6 grid gap-4 ${gridClass}`}>
      {items.map((item, idx) => (
        <div
          key={item.label + '-' + idx}
          className="rounded-md border border-border bg-background p-4 shadow-sm"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {item.label}
          </p>
          <p
            className={`mt-1 font-display text-2xl font-semibold ${
              item.emphasis ? 'text-primary' : 'text-foreground'
            }`}
          >
            {formatValue(item.value)}
          </p>
        </div>
      ))}
    </div>
  )
}
