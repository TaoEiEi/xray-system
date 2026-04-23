import { useCases } from '../hooks/useCases'
import CasesTable from '../components/CasesTable'
import SummaryHeader from '../components/SummaryHeader'
import ExportButton from '../components/ExportButton'
import KpiCards from '../components/KpiCards'
import { useAuth } from '../context/AuthContext'

// Task 11: data source switched from the CASES mock to the real API.
// Coordinator sees every doctor's cases across the clinic — no
// doctor_code filter.
//
// Task 15 (UX polish): urgency sort moved into CasesTable itself
// via defaultSort prop, so the SLA header can show an active
// indicator on mount. Unmatched view still uses its own source-based
// sort since SLA doesn't apply there.

// Unmatched cases: group alphabetically by source, then newest first
// within each group.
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
  const counts = countBySla(data)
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
        <KpiCards
          items={[
            { label: 'ทั้งหมด', value: data.length },
            { label: 'ล่าช้า', value: counts.overdue },
            { label: 'เตือน', value: counts.warning },
            { label: 'ปกติ', value: counts.onTrack },
            { label: 'เสร็จสิ้น', value: counts.completed },
          ]}
        />
      )}
      <CasesTable
        cases={data}
        loading={loading}
        error={error}
        onRetry={retry}
        searchable
        showPaidColumn
        defaultSort={{ col: 'sla', dir: 'asc' }}
        emptyMessage="ไม่มีเคส"
      />
    </section>
  )
}

export function CoordinatorUnmatched() {
  const { user } = useAuth()
  const { data, loading, error, retry } = useCases('unmatched_all')
  const sorted = sortUnmatched(data)
  const morOnly = data.filter((c) => c.unmatched_source === 'MOR only').length
  const pccOnly = data.filter((c) => c.unmatched_source === 'PCC only').length
  const canExport = user?.role === 'manager' || user?.role === 'admin'

  return (
    <section>
      <div className="flex items-start justify-between gap-4">
        <SummaryHeader title="รายการที่ไม่ตรงกัน" />
        {canExport && !loading && !error && (
          <ExportButton
            path="/api/export/cases.csv?kind=unmatched_all"
            label="บันทึกเป็น CSV (รายการไม่ตรงกัน)"
          />
        )}
      </div>
      {!loading && !error && (
        <KpiCards
          items={[
            { label: 'ทั้งหมด', value: data.length },
            { label: 'MOR only', value: morOnly },
            { label: 'PCC only', value: pccOnly },
          ]}
        />
      )}
      <CasesTable
        cases={sorted}
        loading={loading}
        error={error}
        onRetry={retry}
        showUnmatchedSourceColumn
        searchable
        emptyMessage="ไม่มีรายการที่ไม่ตรงกัน"
      />
    </section>
  )
}
