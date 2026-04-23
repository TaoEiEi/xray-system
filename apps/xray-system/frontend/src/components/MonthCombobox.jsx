// Month picker — custom calendar-style popover matching the app theme.
//
// Clicking the trigger opens a panel with:
//   - optional "ทุกรอบ" button (when includeAll)
//   - year nav (prev / viewYear / next)
//   - 4×3 grid of month buttons (Thai short names)
//
// Data-driven highlighting: months present in the `months` prop get a
// small dot under their label so doctors see which months actually
// have paid batches. Any month is still selectable (to allow future-
// month payroll runs where no batch exists yet).
//
// Props:
//   value         "YYYY-MM" or '' (meaning "ทุกรอบ")
//   onChange      (value) => void
//   months        optional string[] of "YYYY-MM" with data (for dot
//                 indicator)
//   includeAll    include "ทุกรอบ" option (default true)
//   disabled
//   id            applied to trigger button

import { useEffect, useMemo, useRef, useState } from 'react'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { formatBillingMonth, toBuddhistYear } from '../utils/labels'

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
]

function parseYM(value) {
  if (!value) return null
  const [y, m] = value.split('-').map(Number)
  if (!y || !m || m < 1 || m > 12) return null
  return { year: y, month: m }
}

function formatYM(year, month) {
  return `${year}-${String(month).padStart(2, '0')}`
}

function currentYM() {
  const d = new Date()
  return { year: d.getFullYear(), month: d.getMonth() + 1 }
}

export default function MonthCombobox({
  value,
  onChange,
  months,
  includeAll = true,
  disabled = false,
  id,
}) {
  const [open, setOpen] = useState(false)
  const parsed = parseYM(value)
  const today = currentYM()
  const [viewYear, setViewYear] = useState(parsed?.year ?? today.year)
  const containerRef = useRef(null)

  // Reset viewYear to match selection whenever value changes externally
  useEffect(() => {
    if (parsed) setViewYear(parsed.year)
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps

  // Click outside closes
  useEffect(() => {
    if (!open) return
    const onClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  // Escape closes
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const dataMonthsSet = useMemo(
    () => new Set(Array.isArray(months) ? months : []),
    [months],
  )

  const triggerLabel = parsed
    ? formatBillingMonth(formatYM(parsed.year, parsed.month))
    : includeAll
      ? 'ทุกรอบ'
      : 'เลือกเดือน'

  const pick = (year, month) => {
    onChange(formatYM(year, month))
    setOpen(false)
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-sm transition-colors duration-200 hover:border-primary/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className={parsed ? 'text-foreground' : 'text-muted-foreground'}>
          {triggerLabel}
        </span>
        <Calendar className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
      </button>

      {open && !disabled && (
        <div className="absolute left-0 z-20 mt-1 w-72 rounded-md border border-border bg-background p-3 shadow-lg">
          {/* "ทุกรอบ" quick select */}
          {includeAll && (
            <button
              type="button"
              onClick={() => {
                onChange('')
                setOpen(false)
              }}
              className={`mb-2 w-full cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-200 ${
                value === ''
                  ? 'bg-primary/10 text-primary'
                  : 'text-foreground hover:bg-muted'
              }`}
            >
              ทุกรอบ
            </button>
          )}

          {/* Year navigation */}
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setViewYear((y) => y - 1)}
              aria-label="Previous year"
              className="rounded-md p-1 text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-display text-sm font-semibold text-foreground">
              {toBuddhistYear(viewYear)}
            </span>
            <button
              type="button"
              onClick={() => setViewYear((y) => y + 1)}
              aria-label="Next year"
              className="rounded-md p-1 text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Month grid */}
          <div className="grid grid-cols-4 gap-1">
            {THAI_MONTHS_SHORT.map((shortName, idx) => {
              const month = idx + 1
              const ym = formatYM(viewYear, month)
              const isSelected =
                parsed?.year === viewYear && parsed?.month === month
              const isCurrent =
                today.year === viewYear && today.month === month
              const hasData = dataMonthsSet.has(ym)
              return (
                <button
                  key={month}
                  type="button"
                  onClick={() => pick(viewYear, month)}
                  className={`relative rounded-md px-2 py-2 text-xs font-medium transition-colors duration-200 ${
                    isSelected
                      ? 'bg-primary text-primary-foreground'
                      : isCurrent
                        ? 'bg-muted text-foreground ring-1 ring-primary/30 hover:bg-primary/10'
                        : 'text-foreground hover:bg-muted'
                  }`}
                >
                  {shortName}
                  {hasData && (
                    <span
                      className={`absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full ${
                        isSelected ? 'bg-primary-foreground' : 'bg-primary'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
