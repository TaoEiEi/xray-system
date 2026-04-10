import { useAuth } from '../context/AuthContext'
import { CASES } from '../mocks/cases'
import CasesTable from '../components/CasesTable'

// Three route-driven components sharing the doctor data slice.
// File-local selector functions keep the filtering logic auditable
// next to the components that consume it, per Task 4's rabbit-hole
// rule ("each screen task adds its own selectors when needed").
// Extraction to src/mocks/selectors.js will happen only when Tasks
// 6-7 reveal real duplication across roles.

function getDoctorTodoCases(cases, doctorCode) {
  return cases.filter(
    (c) => c.doctor_xray_code === doctorCode && !c.verify_date && !c.unmatched_source
  )
}

function getDoctorVerifiedCases(cases, doctorCode) {
  return cases.filter(
    (c) => c.doctor_xray_code === doctorCode && c.verify_date && !c.unmatched_source
  )
}

function getDoctorUnmatchedCases(cases, doctorCode) {
  return cases.filter((c) => c.doctor_xray_code === doctorCode && c.unmatched_source)
}

function SummaryHeader({ title, subtitle }) {
  return (
    <header className="mb-6">
      <h1 className="font-display text-2xl font-semibold text-foreground">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
    </header>
  )
}

export function DoctorTodo() {
  const { user } = useAuth()
  const cases = getDoctorTodoCases(CASES, user?.doctor_code ?? '')

  const counts = cases.reduce(
    (acc, c) => {
      if (c.sla_status === 'On Track') acc.onTrack += 1
      else if (c.sla_status === 'Warning') acc.warning += 1
      else if (c.sla_status === 'Overdue') acc.overdue += 1
      return acc
    },
    { onTrack: 0, warning: 0, overdue: 0 }
  )

  const subtitle = `รวม ${cases.length} รายการ · ตรงเวลา ${counts.onTrack} · เตือน ${counts.warning} · เกินกำหนด ${counts.overdue}`

  return (
    <section>
      <SummaryHeader title="งานที่รอการตรวจ" subtitle={subtitle} />
      <CasesTable
        cases={cases}
        showDoctorColumn={false}
        emptyMessage="ไม่มีงานที่รอการตรวจ"
      />
    </section>
  )
}

export function DoctorVerified() {
  const { user } = useAuth()
  const cases = getDoctorVerifiedCases(CASES, user?.doctor_code ?? '')
  const subtitle = `รวม ${cases.length} รายการที่ตรวจแล้ว`

  return (
    <section>
      <SummaryHeader title="X-Ray ที่ตรวจแล้ว" subtitle={subtitle} />
      <CasesTable
        cases={cases}
        showDoctorColumn={false}
        emptyMessage="ยังไม่มี X-Ray ที่ตรวจแล้ว"
      />
    </section>
  )
}

export function DoctorUnmatched() {
  const { user } = useAuth()
  const cases = getDoctorUnmatchedCases(CASES, user?.doctor_code ?? '')
  const subtitle = `รวม ${cases.length} รายการที่ไม่ตรงกัน`

  return (
    <section>
      <SummaryHeader title="รายการที่ไม่ตรงกัน" subtitle={subtitle} />
      <CasesTable
        cases={cases}
        showDoctorColumn={false}
        showUnmatchedSourceColumn
        emptyMessage="ไม่มีรายการที่ไม่ตรงกัน"
      />
    </section>
  )
}
