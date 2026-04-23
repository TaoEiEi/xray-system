import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useCases } from '../hooks/useCases'
import CasesTable from '../components/CasesTable'
import SummaryHeader from '../components/SummaryHeader'
import KpiCards from '../components/KpiCards'
import MonthCombobox from '../components/MonthCombobox'
import { useBillingMonths } from '../hooks/useBillingMonths'
import { formatBillingMonth } from '../utils/labels'

// Task 11: data source switched from the Phase 1 CASES mock to the
// real API via `useCases`. File-local selectors were removed — the
// backend now handles doctor/verify/unmatched filtering per endpoint.
// Loading + error states render inside CasesTable.
//
// Task 16 polish: subtitle text replaced with a KPI card row so numbers
// are prominent without competing with the page title or drowning the
// user in color variants.

function countBySla(cases) {
  return cases.reduce(
    (acc, c) => {
      if (c.sla_status === 'On Track') acc.onTrack += 1
      else if (c.sla_status === 'Warning') acc.warning += 1
      else if (c.sla_status === 'Overdue') acc.overdue += 1
      return acc
    },
    { onTrack: 0, warning: 0, overdue: 0 },
  )
}

export function DoctorTodo() {
  const { user } = useAuth()
  const { data, loading, error, retry } = useCases('todo', { doctorCode: user?.doctor_code })
  const counts = countBySla(data)

  return (
    <section>
      <SummaryHeader title="งานที่รอการตรวจ" />
      {!loading && !error && (
        <KpiCards
          items={[
            { label: 'ทั้งหมด', value: data.length },
            { label: 'ล่าช้า', value: counts.overdue },
            { label: 'เตือน', value: counts.warning },
            { label: 'ปกติ', value: counts.onTrack },
          ]}
        />
      )}
      <CasesTable
        cases={data}
        loading={loading}
        error={error}
        onRetry={retry}
        showDoctorColumn={false}
        searchable
        defaultSort={{ col: 'sla', dir: 'asc' }}
        emptyMessage="ไม่มีงานที่รอการตรวจ"
      />
    </section>
  )
}

export function DoctorVerified() {
  const { user } = useAuth()
  const { data, loading, error, retry } = useCases('verified', { doctorCode: user?.doctor_code })
  const { months: billingMonths } = useBillingMonths()
  // Empty string = "ทุกเดือน" (no filter). Specific YYYY-MM = filter
  // paid cases to that billing_month. Unpaid cases always visible.
  const [monthFilter, setMonthFilter] = useState('')

  const thaiNumber = new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
  const sumFee = (list) =>
    list.reduce((acc, c) => acc + (Number(c.doctor_fee_20) || 0), 0)

  // Unpaid cases always included (they're what the doctor is still
  // owed — never filtered by month). Paid cases filtered to selected
  // billing month when monthFilter is set.
  const filtered = monthFilter
    ? data.filter(
        (c) => !c.is_paid || c.paid_billing_month === monthFilter,
      )
    : data

  const paid = filtered.filter((c) => c.is_paid)
  const pending = filtered.filter((c) => !c.is_paid)
  const paidSum = sumFee(paid)
  const pendingSum = sumFee(pending)

  const subtitle = loading
    ? 'กำลังโหลด...'
    : `ตรวจแล้วทั้งหมด ${filtered.length} เคส · จ่ายแล้ว ${paid.length} · รอจ่าย ${pending.length}`

  return (
    <section>
      <SummaryHeader title="X-Ray ที่ตรวจแล้ว" subtitle={subtitle} />

      {/* Billing-month audit filter */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <label
          htmlFor="verified-month-filter"
          className="text-sm font-medium text-foreground"
        >
          ดูรอบการจ่าย
        </label>
        <div className="w-60">
          <MonthCombobox
            id="verified-month-filter"
            value={monthFilter}
            onChange={setMonthFilter}
            months={billingMonths}
            includeAll
          />
        </div>
      </div>

      {!loading && !error && (
        <KpiCards
          items={[
            {
              label: 'ค่าตอบแทนรอจ่าย',
              value: `฿${thaiNumber.format(pendingSum)}`,
              emphasis: pendingSum > 0,
            },
            {
              label: monthFilter
                ? `ค่าตอบแทนในรอบ ${formatBillingMonth(monthFilter)}`
                : 'ค่าตอบแทนที่ได้รับแล้ว (ทั้งหมด)',
              value: `฿${thaiNumber.format(paidSum)}`,
            },
          ]}
          cols={3}
        />
      )}
      <CasesTable
        cases={filtered}
        loading={loading}
        error={error}
        onRetry={retry}
        showDoctorColumn={false}
        showPaidColumn
        searchable
        emptyMessage={
          monthFilter
            ? 'ไม่มีเคสที่ตรงกับรอบที่เลือก'
            : 'ยังไม่มี X-Ray ที่ตรวจแล้ว'
        }
      />
    </section>
  )
}

export function DoctorUnmatched() {
  const { user } = useAuth()
  const { data, loading, error, retry } = useCases('unmatched', { doctorCode: user?.doctor_code })
  const subtitle = loading ? 'กำลังโหลด...' : `รวม ${data.length} รายการที่ไม่ตรงกัน`

  return (
    <section>
      <SummaryHeader title="รายการที่ไม่ตรงกัน" subtitle={subtitle} />
      <CasesTable
        cases={data}
        loading={loading}
        error={error}
        onRetry={retry}
        showDoctorColumn={false}
        showUnmatchedSourceColumn
        searchable
        emptyMessage="ไม่มีรายการที่ไม่ตรงกัน"
      />
    </section>
  )
}
