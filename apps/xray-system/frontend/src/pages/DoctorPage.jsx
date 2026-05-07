import { useMemo, useState } from 'react'
import { Info } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCases } from '../hooks/useCases'
import CasesTable from '../components/CasesTable'
import CaseFilters from '../components/CaseFilters'
import SummaryHeader from '../components/SummaryHeader'
import KpiCards from '../components/KpiCards'
import MonthCombobox from '../components/MonthCombobox'
import { ResolveModal, UnresolveModal } from '../components/ResolveModals'
import { useBillingMonths } from '../hooks/useBillingMonths'
import { formatBillingMonth } from '../utils/labels'
import { DEFAULT_FILTERS, filterCases } from '../utils/filterCases'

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
  const [filters, setFilters] = useState(DEFAULT_FILTERS)

  const filteredCases = useMemo(() => filterCases(data, filters), [data, filters])
  const counts = countBySla(filteredCases)

  return (
    <section>
      <SummaryHeader title="งานที่รอการตรวจ" />
      {!loading && !error && (
        <>
          <KpiCards
            items={[
              { label: 'ทั้งหมด', value: filteredCases.length },
              { label: 'ล่าช้า', value: counts.overdue },
              { label: 'เตือน', value: counts.warning },
              { label: 'ปกติ', value: counts.onTrack },
            ]}
          />
          <CaseFilters filters={filters} onChange={setFilters} showSlaFilter />
        </>
      )}
      <CasesTable
        cases={filteredCases}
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
  const [monthFilter, setMonthFilter] = useState('')
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [unresolveTarget, setUnresolveTarget] = useState(null)

  const thaiNumber = new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
  const sumFee = (list) =>
    list.reduce((acc, c) => acc + (Number(c.doctor_fee_20) || 0), 0)

  // Date + payment filters first, then billing-month audit filter on top.
  const dateFiltered = useMemo(() => filterCases(data, filters), [data, filters])
  const filtered = monthFilter
    ? dateFiltered.filter((c) => !c.is_paid || c.paid_billing_month === monthFilter)
    : dateFiltered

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

      {!loading && !error && (
        <>
          {/* Billing-month audit filter */}
          <div className="mb-4 flex flex-wrap items-center gap-3">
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
          <CaseFilters filters={filters} onChange={setFilters} showPaymentFilter />
        </>
      )}

      {(() => {
        const hasManualResolve = filtered.some((c) => c.is_manual_resolve)
        return (
          <CasesTable
            cases={filtered}
            loading={loading}
            error={error}
            onRetry={retry}
            showDoctorColumn={false}
            showPaidColumn
            searchable
            emptyMessage={monthFilter ? 'ไม่มีเคสที่ตรงกับรอบที่เลือก' : 'ยังไม่มี X-Ray ที่ตรวจแล้ว'}
            rowActions={hasManualResolve ? (c) =>
              c.is_manual_resolve ? (
                <button
                  type="button"
                  onClick={() => setUnresolveTarget(c)}
                  className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-destructive hover:text-destructive"
                >
                  ยกเลิกการยืนยัน
                </button>
              ) : null
            : undefined}
          />
        )
      })()}

      {unresolveTarget && (
        <UnresolveModal
          case={unresolveTarget}
          onClose={() => setUnresolveTarget(null)}
          onSuccess={() => { setUnresolveTarget(null); retry() }}
        />
      )}
    </section>
  )
}

export function DoctorUnmatched() {
  const { user } = useAuth()
  const { data, loading, error, retry } = useCases('unmatched', { doctorCode: user?.doctor_code })
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [resolveTarget, setResolveTarget] = useState(null)

  const filteredCases = useMemo(() => filterCases(data, filters), [data, filters])
  const subtitle = loading
    ? 'กำลังโหลด...'
    : `รวม ${filteredCases.length} รายการที่ไม่ตรงกัน`

  return (
    <section>
      <SummaryHeader title="รายการที่ไม่ตรงกัน" subtitle={subtitle} />
      <div className="mb-4 flex items-start gap-2 rounded-md border border-border bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <span>
          รายการเหล่านี้ถูกบันทึกใน <strong className="text-foreground">MOR</strong> แต่ไม่พบข้อมูลที่ตรงกันใน PCC
          — อาจเป็นรายการที่ยังไม่ได้ส่งตรวจ หรือบันทึกภายใต้รหัสอื่น
          หากแพทย์ยืนยันว่าได้ตรวจจริง สามารถยืนยันรายการเพื่อนับค่าตอบแทนได้
        </span>
      </div>
      {!loading && !error && (
        <CaseFilters filters={filters} onChange={setFilters} />
      )}
      <CasesTable
        cases={filteredCases}
        loading={loading}
        error={error}
        onRetry={retry}
        showDoctorColumn={false}
        searchable
        emptyMessage="ไม่มีรายการที่ไม่ตรงกัน"
        rowActions={(c) => (
          <button
            type="button"
            onClick={() => setResolveTarget(c)}
            className="rounded-md border border-primary px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            ยืนยันรายการ
          </button>
        )}
      />

      {resolveTarget && (
        <ResolveModal
          case={resolveTarget}
          onClose={() => setResolveTarget(null)}
          onSuccess={() => { setResolveTarget(null); retry() }}
        />
      )}
    </section>
  )
}
