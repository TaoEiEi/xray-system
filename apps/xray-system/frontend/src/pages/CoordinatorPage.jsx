import { useCases } from '../hooks/useCases'
import CasesTable from '../components/CasesTable'
import SummaryHeader from '../components/SummaryHeader'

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
  const { data, loading, error, retry } = useCases('all')
  const counts = countBySla(data)
  const subtitle = loading
    ? 'กำลังโหลด...'
    : `รวม ${data.length} รายการ · ล่าช้า ${counts.overdue} · เตือน ${counts.warning} · ปกติ ${counts.onTrack} · เสร็จสิ้น ${counts.completed}`

  return (
    <section>
      <SummaryHeader title="ทุกเคส" subtitle={subtitle} />
      <CasesTable
        cases={data}
        loading={loading}
        error={error}
        onRetry={retry}
        searchable
        defaultSort={{ col: 'sla', dir: 'asc' }}
        emptyMessage="ไม่มีเคส"
      />
    </section>
  )
}

export function CoordinatorUnmatched() {
  const { data, loading, error, retry } = useCases('unmatched_all')
  const sorted = sortUnmatched(data)
  const morOnly = data.filter((c) => c.unmatched_source === 'MOR only').length
  const pccOnly = data.filter((c) => c.unmatched_source === 'PCC only').length
  const subtitle = loading
    ? 'กำลังโหลด...'
    : `รวม ${data.length} รายการที่ไม่ตรงกัน · MOR only: ${morOnly} · PCC only: ${pccOnly}`

  return (
    <section>
      <SummaryHeader title="รายการที่ไม่ตรงกัน" subtitle={subtitle} />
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
