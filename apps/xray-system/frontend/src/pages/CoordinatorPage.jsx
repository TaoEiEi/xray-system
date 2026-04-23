import { useCases } from '../hooks/useCases'
import CasesTable from '../components/CasesTable'
import SummaryHeader from '../components/SummaryHeader'

// Task 11: data source switched from the CASES mock to the real API.
// Coordinator sees every doctor's cases across the clinic — no
// doctor_code filter.

// SLA urgency sort per Task 6 Q2 (b): Overdue first, then Warning,
// then On Track, then Completed. Within the same bucket, oldest
// registed_date first — the coordinator's primary job is workflow
// supervision, so the oldest overdue case is the most urgent item
// to surface at the top of the list.
const SLA_ORDER = { Overdue: 0, Warning: 1, 'On Track': 2, Completed: 3 }

function sortBySlaUrgency(cases) {
  return [...cases].sort((a, b) => {
    const diff = (SLA_ORDER[a.sla_status] ?? 99) - (SLA_ORDER[b.sla_status] ?? 99)
    if (diff !== 0) return diff
    return (a.registed_date ?? '').localeCompare(b.registed_date ?? '')
  })
}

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
  const sorted = sortBySlaUrgency(data)
  const counts = countBySla(data)
  const subtitle = loading
    ? 'กำลังโหลด...'
    : `รวม ${data.length} รายการ · ล่าช้า ${counts.overdue} · เตือน ${counts.warning} · ปกติ ${counts.onTrack} · เสร็จสิ้น ${counts.completed}`

  return (
    <section>
      <SummaryHeader title="ทุกเคส" subtitle={subtitle} />
      <CasesTable
        cases={sorted}
        loading={loading}
        error={error}
        onRetry={retry}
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
        emptyMessage="ไม่มีรายการที่ไม่ตรงกัน"
      />
    </section>
  )
}
