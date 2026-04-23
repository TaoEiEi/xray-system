import { useAuth } from '../context/AuthContext'
import { useCases } from '../hooks/useCases'
import CasesTable from '../components/CasesTable'
import SummaryHeader from '../components/SummaryHeader'

// Task 11: data source switched from the Phase 1 CASES mock to the
// real API via `useCases`. File-local selectors were removed — the
// backend now handles doctor/verify/unmatched filtering per endpoint.
// Loading + error states render inside CasesTable.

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
  const subtitle = loading
    ? 'กำลังโหลด...'
    : `รวม ${data.length} รายการ · ปกติ ${counts.onTrack} · เตือน ${counts.warning} · ล่าช้า ${counts.overdue}`

  return (
    <section>
      <SummaryHeader title="งานที่รอการตรวจ" subtitle={subtitle} />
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
  const subtitle = loading ? 'กำลังโหลด...' : `รวม ${data.length} รายการที่ตรวจแล้ว`

  return (
    <section>
      <SummaryHeader title="X-Ray ที่ตรวจแล้ว" subtitle={subtitle} />
      <CasesTable
        cases={data}
        loading={loading}
        error={error}
        onRetry={retry}
        showDoctorColumn={false}
        searchable
        emptyMessage="ยังไม่มี X-Ray ที่ตรวจแล้ว"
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
