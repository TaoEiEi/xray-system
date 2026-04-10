import { CASES } from '../mocks/cases'
import CasesTable from '../components/CasesTable'

// Coordinator sees ALL doctors' cases — no doctor_code filter.
// File-local selectors follow Task 4's rule: each screen task adds
// its own selectors until real duplication shows up. The Doctor's
// selectors filter by doctor_code; these do not. No duplication yet.

function getCoordinatorCases(cases) {
  return cases.filter((c) => !c.unmatched_source)
}

function getCoordinatorUnmatched(cases) {
  return cases.filter((c) => c.unmatched_source !== null)
}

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
    return a.registed_date.localeCompare(b.registed_date)
  })
}

// Unmatched cases have no SLA urgency signal (verify_date is null for
// MOR-only; the row itself is a data-quality artifact). Sort by source
// group alphabetically ('MOR only' before 'PCC only') then by
// registed_date DESC so the newest data-quality issue is first within
// each group — coordinators can triage today's failures quickly.
function sortUnmatched(cases) {
  return [...cases].sort((a, b) => {
    if (a.unmatched_source !== b.unmatched_source) {
      return (a.unmatched_source ?? '').localeCompare(b.unmatched_source ?? '')
    }
    return b.registed_date.localeCompare(a.registed_date)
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
    { onTrack: 0, warning: 0, overdue: 0, completed: 0 }
  )
}

// File-local SummaryHeader duplicated from DoctorPage.jsx. Extraction
// to src/components/SummaryHeader.jsx is deferred until Task 7's
// FinancePage.jsx becomes a third consumer — at that point the
// three-strikes rule justifies moving it to a shared component.
function SummaryHeader({ title, subtitle }) {
  return (
    <header className="mb-6">
      <h1 className="font-display text-2xl font-semibold text-foreground">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
    </header>
  )
}

export function CoordinatorCases() {
  const filtered = getCoordinatorCases(CASES)
  const sorted = sortBySlaUrgency(filtered)
  const counts = countBySla(filtered)
  const subtitle = `รวม ${filtered.length} รายการ · เกินกำหนด ${counts.overdue} · เตือน ${counts.warning} · ตรงเวลา ${counts.onTrack} · เสร็จสิ้น ${counts.completed}`

  return (
    <section>
      <SummaryHeader title="ทุกเคส" subtitle={subtitle} />
      <CasesTable cases={sorted} emptyMessage="ไม่มีเคส" />
    </section>
  )
}

export function CoordinatorUnmatched() {
  const filtered = getCoordinatorUnmatched(CASES)
  const sorted = sortUnmatched(filtered)
  const morOnly = filtered.filter((c) => c.unmatched_source === 'MOR only').length
  const pccOnly = filtered.filter((c) => c.unmatched_source === 'PCC only').length
  const subtitle = `รวม ${filtered.length} รายการที่ไม่ตรงกัน · MOR only: ${morOnly} · PCC only: ${pccOnly}`

  return (
    <section>
      <SummaryHeader title="รายการที่ไม่ตรงกัน" subtitle={subtitle} />
      <CasesTable
        cases={sorted}
        showUnmatchedSourceColumn
        emptyMessage="ไม่มีรายการที่ไม่ตรงกัน"
      />
    </section>
  )
}
