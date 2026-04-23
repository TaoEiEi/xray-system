import SLABadge from './SLABadge'

// Reusable data table for case lists. Configurable via two boolean
// props so the same component serves both the "cases" and "unmatched"
// views across all three role screens.
//
// Deviation from cusdc-xray-spec-v1.md: the spec lists CasesTable and
// UnmatchedTable as separate components, but the difference was small
// enough (one extra column + different empty message) to justify a
// single configurable component instead. Approved as Q4 (a) of Task 5
// shaping — documented here and in the commit message for auditability.
//
// Phase 2 addition (Task 11): loading/error/retry props so the same
// component renders the three async states. `xray_category` and
// `xray_sub_type` are optional — real API data doesn't classify yet;
// pricing_code is shown as a fallback so the X-Ray column is never
// blank.

const thaiNumber = new Intl.NumberFormat('th-TH')

export default function CasesTable({
  cases = [],
  showDoctorColumn = true,
  showUnmatchedSourceColumn = false,
  emptyMessage = 'ไม่มีข้อมูล',
  loading = false,
  error = null,
  onRetry = null,
}) {
  if (loading) {
    return (
      <div className="rounded-md border border-border bg-background p-12 text-center text-sm text-muted-foreground shadow-sm">
        กำลังโหลด...
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-md border border-destructive/50 bg-background p-6 shadow-sm">
        <p className="font-semibold text-destructive">เกิดข้อผิดพลาด</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {error.message || String(error)}
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 rounded-md bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            ลองใหม่
          </button>
        )}
      </div>
    )
  }

  const hasCases = cases.length > 0
  const columnCount =
    6 + (showDoctorColumn ? 1 : 0) + (showUnmatchedSourceColumn ? 1 : 0)

  return (
    <div className="overflow-hidden rounded-md border border-border bg-background shadow-sm">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <th className="px-4 py-3 text-left">Patient</th>
            <th className="px-4 py-3 text-left">X-Ray</th>
            <th className="px-4 py-3 text-left">Pricing</th>
            <th className="px-4 py-3 text-right">Price</th>
            <th className="px-4 py-3 text-left">Registered</th>
            {showDoctorColumn && <th className="px-4 py-3 text-left">Doctor</th>}
            {showUnmatchedSourceColumn && <th className="px-4 py-3 text-left">Source</th>}
            <th className="px-4 py-3 text-left">SLA</th>
          </tr>
        </thead>
        <tbody>
          {hasCases ? (
            cases.map((c) => (
              <tr
                key={c.match_key}
                className="border-t border-border transition-colors duration-200 hover:bg-muted/50"
              >
                <td className="px-4 py-3">
                  <div className="font-semibold text-foreground">{c.patient_name || '—'}</div>
                  <div className="text-xs text-muted-foreground">{c.hn || ''}</div>
                </td>
                <td className="px-4 py-3">
                  {c.xray_category ? (
                    <>
                      <div className="font-medium capitalize text-foreground">
                        {c.xray_category.replace('_', ' ')}
                      </div>
                      <div className="text-xs text-muted-foreground">{c.xray_sub_type}</div>
                    </>
                  ) : (
                    <div className="font-medium text-foreground">{c.pricing_code || '—'}</div>
                  )}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{c.pricing_name || ''}</td>
                <td className="px-4 py-3 text-right font-semibold text-foreground">
                  {c.price != null ? `฿${thaiNumber.format(c.price)}` : '—'}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{c.registed_date || ''}</td>
                {showDoctorColumn && (
                  <td className="px-4 py-3 text-muted-foreground">{c.doctor_name || ''}</td>
                )}
                {showUnmatchedSourceColumn && (
                  <td className="px-4 py-3 text-xs font-medium text-muted-foreground">
                    {c.unmatched_source || ''}
                  </td>
                )}
                <td className="px-4 py-3">
                  {c.sla_status && <SLABadge sla_status={c.sla_status} />}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={columnCount}
                className="px-4 py-12 text-center text-muted-foreground"
              >
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
