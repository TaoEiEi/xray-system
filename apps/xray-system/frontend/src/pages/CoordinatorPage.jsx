import { useMemo, useState } from 'react'
import { Info } from 'lucide-react'
import { useCases } from '../hooks/useCases'
import CasesTable from '../components/CasesTable'
import CaseFilters from '../components/CaseFilters'
import SummaryHeader from '../components/SummaryHeader'
import ExportButton from '../components/ExportButton'
import KpiCards from '../components/KpiCards'
import { ResolveModal, UnresolveModal } from '../components/ResolveModals'
import { useAuth } from '../context/AuthContext'
import { DEFAULT_FILTERS, filterCases } from '../utils/filterCases'

function sortUnmatched(cases) {
  return [...cases].sort((a, b) => {
    if (a.unmatched_source !== b.unmatched_source) {
      return (a.unmatched_source ?? '').localeCompare(b.unmatched_source ?? '')
    }
    return (b.registed_date ?? '').localeCompare(a.registed_date ?? '')
  })
}

function countBySla(cases) {
  return cases.reduce(
    (acc, c) => {
      if (c.sla_status === 'On Track') acc.onTrack += 1
      else if (c.sla_status === 'Warning') acc.warning += 1
      else if (c.sla_status === 'Overdue') acc.overdue += 1
      else if (c.sla_status === 'Completed') acc.completed += 1
      return acc
    },
    { onTrack: 0, warning: 0, overdue: 0, completed: 0 },
  )
}

export function CoordinatorCases() {
  const { user } = useAuth()
  const { data, loading, error, retry } = useCases('all')
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [unresolveTarget, setUnresolveTarget] = useState(null)

  // Derive doctor list from raw data (not filtered) so dropdown always shows all.
  const doctors = useMemo(() => {
    const seen = new Map()
    data.forEach((c) => {
      if (c.doctor_xray_code && !seen.has(c.doctor_xray_code)) {
        seen.set(c.doctor_xray_code, c.doctor_name || c.doctor_xray_code)
      }
    })
    return [...seen.entries()]
      .map(([code, name]) => ({ code, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'th'))
  }, [data])

  const filteredCases = useMemo(() => filterCases(data, filters), [data, filters])
  const counts = countBySla(filteredCases)
  const canExport = user?.role === 'manager' || user?.role === 'admin'

  return (
    <section>
      <div className="flex items-start justify-between gap-4">
        <SummaryHeader title="ทุกเคส" />
        {canExport && !loading && !error && (
          <ExportButton
            path="/api/export/cases.csv?kind=all"
            label="บันทึกเป็น CSV (ทุกเคส)"
          />
        )}
      </div>
      {!loading && !error && (
        <>
          <KpiCards
            items={[
              { label: 'ทั้งหมด', value: filteredCases.length },
              { label: 'ล่าช้า', value: counts.overdue },
              { label: 'เตือน', value: counts.warning },
              { label: 'ปกติ', value: counts.onTrack },
              { label: 'เสร็จสิ้น', value: counts.completed },
            ]}
          />
          <CaseFilters
            filters={filters}
            onChange={setFilters}
            showSlaFilter
            showDoctorFilter
            doctors={doctors}
          />
        </>
      )}

      {(() => {
        const hasManualResolve = filteredCases.some((c) => c.is_manual_resolve)
        return (
          <CasesTable
            cases={filteredCases}
            loading={loading}
            error={error}
            onRetry={retry}
            searchable
            showPaidColumn
            defaultSort={{ col: 'sla', dir: 'asc' }}
            emptyMessage="ไม่มีเคส"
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

export function CoordinatorUnmatched() {
  const { user } = useAuth()
  const { data, loading, error, retry } = useCases('unmatched_all')
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [resolveTarget, setResolveTarget] = useState(null)

  const filteredCases = useMemo(() => filterCases(data, filters), [data, filters])
  const sorted = sortUnmatched(filteredCases)
  const morOnly = filteredCases.filter((c) => c.unmatched_source === 'MOR only').length
  const canExport = user?.role === 'manager' || user?.role === 'admin'

  return (
    <section>
      <div className="flex items-start justify-between gap-4">
        <SummaryHeader title="รายการที่ไม่ตรงกัน (MOR only)" />
        {canExport && !loading && !error && (
          <ExportButton
            path="/api/export/cases.csv?kind=unmatched_all"
            label="บันทึกเป็น CSV (รายการไม่ตรงกัน)"
          />
        )}
      </div>
      <div className="mb-4 flex items-start gap-2 rounded-md border border-border bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <span>
          รายการเหล่านี้ถูกบันทึกใน <strong className="text-foreground">MOR</strong> แต่ไม่พบข้อมูลที่ตรงกันใน PCC
          — อาจเป็นรายการที่ยังไม่ได้ส่งตรวจ หรือบันทึกภายใต้รหัสอื่น
        </span>
      </div>
      {!loading && !error && (
        <>
          <KpiCards
            items={[
              { label: 'ทั้งหมด', value: filteredCases.length },
              { label: 'MOR only', value: morOnly },
            ]}
          />
          <CaseFilters filters={filters} onChange={setFilters} />
        </>
      )}
      <CasesTable
        cases={sorted}
        loading={loading}
        error={error}
        onRetry={retry}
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
