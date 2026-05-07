import { Calendar } from 'lucide-react'
import { DEFAULT_FILTERS, getDateRangeForPeriod } from '../utils/filterCases'

const PERIOD_BUTTONS = [
  { value: 'all', label: 'ทั้งหมด' },
  { value: 'this_month', label: 'เดือนนี้' },
  { value: 'last_month', label: 'เดือนที่แล้ว' },
  { value: '3_months', label: '3 เดือน' },
]

const SLA_OPTIONS = [
  { value: 'Overdue', label: 'ล่าช้า', active: 'bg-destructive text-white' },
  { value: 'Warning', label: 'เตือน', active: 'bg-warning text-white' },
  { value: 'On Track', label: 'ปกติ', active: 'bg-success text-white' },
  { value: 'Completed', label: 'เสร็จสิ้น', active: 'bg-muted-foreground text-background' },
]

const chipBase = 'rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors duration-150 cursor-pointer'
const chipOff = 'border border-border bg-background text-foreground hover:bg-muted'
const chipOn = 'bg-primary text-primary-foreground'

export default function CaseFilters({
  filters,
  onChange,
  showSlaFilter = false,
  showDoctorFilter = false,
  showPaymentFilter = false,
  doctors = [],
}) {
  const set = (patch) => onChange({ ...filters, ...patch })

  const setPeriod = (period) => {
    const range = getDateRangeForPeriod(period)
    set({ period, ...range })
  }

  const toggleSla = (status) => {
    const next = filters.slaStatus.includes(status)
      ? filters.slaStatus.filter((s) => s !== status)
      : [...filters.slaStatus, status]
    set({ slaStatus: next })
  }

  const hasActiveFilters =
    filters.period !== 'all' ||
    filters.dateFrom ||
    filters.dateTo ||
    filters.slaStatus.length > 0 ||
    filters.doctor ||
    filters.paymentStatus !== 'all'

  const hasSecondRow = showSlaFilter || showDoctorFilter || showPaymentFilter

  return (
    <div className="mb-4 space-y-2.5 rounded-md border border-border bg-muted/30 px-3 py-2.5">
      {/* Date row */}
      <div className="flex flex-wrap items-center gap-2">
        <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />

        {/* Quick period buttons */}
        <div className="flex gap-1">
          {PERIOD_BUTTONS.map((b) => (
            <button
              key={b.value}
              type="button"
              onClick={() => setPeriod(b.value)}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                filters.period === b.value
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-background text-foreground hover:bg-muted'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        <span className="text-xs text-muted-foreground">หรือ</span>

        {/* Manual date range */}
        <div className="flex items-center gap-1.5">
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => set({ dateFrom: e.target.value, period: 'custom' })}
            className="rounded border border-border bg-background px-2 py-1 text-xs text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20"
          />
          <span className="text-xs text-muted-foreground">ถึง</span>
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => set({ dateTo: e.target.value, period: 'custom' })}
            className="rounded border border-border bg-background px-2 py-1 text-xs text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20"
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => onChange(DEFAULT_FILTERS)}
            className="ml-auto cursor-pointer text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            ล้างตัวกรอง
          </button>
        )}
      </div>

      {/* Secondary filters row */}
      {hasSecondRow && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {showSlaFilter && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">SLA:</span>
              {SLA_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleSla(opt.value)}
                  className={`${chipBase} ${filters.slaStatus.includes(opt.value) ? opt.active : chipOff}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {showDoctorFilter && doctors.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">แพทย์:</span>
              <select
                value={filters.doctor}
                onChange={(e) => set({ doctor: e.target.value })}
                className="rounded border border-border bg-background px-2 py-1 text-xs text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20"
              >
                <option value="">ทั้งหมด</option>
                {doctors.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name || d.code}
                  </option>
                ))}
              </select>
            </div>
          )}

          {showPaymentFilter && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">สถานะจ่าย:</span>
              {[
                { value: 'all', label: 'ทั้งหมด' },
                { value: 'paid', label: 'จ่ายแล้ว' },
                { value: 'unpaid', label: 'รอจ่าย' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => set({ paymentStatus: opt.value })}
                  className={`${chipBase} ${filters.paymentStatus === opt.value ? chipOn : chipOff}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

        </div>
      )}
    </div>
  )
}
