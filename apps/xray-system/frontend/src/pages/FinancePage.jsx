import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { usePayment } from '../context/PaymentContext'
import CasesTable from '../components/CasesTable'
import SummaryHeader from '../components/SummaryHeader'
import PaymentModal from '../components/PaymentModal'

// Finance screens for Phase 1: Payroll Preview (trigger for the
// PaymentModal) and Payment History (static + runtime batches).
// The Finance "All Cases" and "Unmatched" routes reuse the
// Coordinator components directly — mounted at finance routes in
// App.jsx per Task 7 Q4 (a) — so this file contains only the 2
// Finance-specific screens.
//
// Billing month is hardcoded to '2026-04' per Task 7 Q3 (a). The
// cases.js fixture is anchored to TODAY='2026-04-10', which places
// the current payroll cycle in April 2026 (covering cases verified
// in March 2026 plus carry-forward from earlier months).

const CURRENT_BILLING_MONTH = '2026-04'

const thaiNumber = new Intl.NumberFormat('th-TH')

function formatTimestamp(iso) {
  if (!iso) return '—'
  // Phase 1 demo uses a simple ISO string slice; Phase 3 polish may
  // add Intl.DateTimeFormat('th-TH') for proper localized formatting.
  return iso.replace('T', ' ').slice(0, 16)
}

export function FinancePayroll() {
  const { user } = useAuth()
  const { getUnpaidVerifiedCases } = usePayment()
  const [modalOpen, setModalOpen] = useState(false)

  // Re-read on every render so the list empties after a successful
  // payment (the context state updates trigger re-render).
  const records = getUnpaidVerifiedCases()
  const totalAmount = records.reduce((sum, r) => sum + r.price, 0)
  const totalFee = records.reduce((sum, r) => sum + r.doctor_fee_20, 0)

  const subtitle = `รอบบิล ${CURRENT_BILLING_MONTH} · X-Ray ที่ตรวจแล้วแต่ยังไม่ได้จ่ายค่าตอบแทน (รวมรายการที่ตกค้าง)`

  return (
    <section>
      <SummaryHeader title="เงินเดือนแพทย์" subtitle={subtitle} />

      {/* KPI row — hidden on empty state so we don't show 0/0/0 after
          a successful payment; the table's empty-state message carries
          the "done" signal on its own. */}
      {records.length > 0 && (
        <div className="mb-6 grid grid-cols-3 gap-4">
          <div className="rounded-md border border-border bg-background p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              จำนวนรายการ
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-foreground">
              {records.length}
            </p>
          </div>
          <div className="rounded-md border border-border bg-background p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              ยอดรวมที่เรียกเก็บ
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-foreground">
              ฿{thaiNumber.format(totalAmount)}
            </p>
          </div>
          <div className="rounded-md border border-border bg-muted p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              ค่าตอบแทนแพทย์ (20%)
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-primary">
              ฿{thaiNumber.format(totalFee)}
            </p>
          </div>
        </div>
      )}

      <CasesTable
        cases={records}
        emptyMessage="ไม่มีรายการรอจ่าย — จ่ายครบแล้วสำหรับรอบบิลนี้"
      />

      {records.length > 0 && (
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="cursor-pointer rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            ดำเนินการจ่ายเงิน ({CURRENT_BILLING_MONTH})
          </button>
        </div>
      )}

      {/* Conditionally mounted so each open is a fresh component
          instance — no explicit state-reset effect needed. */}
      {modalOpen && (
        <PaymentModal
          onClose={() => setModalOpen(false)}
          records={records}
          billingMonth={CURRENT_BILLING_MONTH}
          executedBy={user?.email ?? 'unknown'}
        />
      )}
    </section>
  )
}

export function FinanceHistory() {
  const { getAllBatches } = usePayment()
  const batches = getAllBatches()
  const subtitle = `รวม ${batches.length} รอบการจ่าย`

  return (
    <section>
      <SummaryHeader title="ประวัติการจ่าย" subtitle={subtitle} />
      <div className="overflow-hidden rounded-md border border-border bg-background shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-3 text-left">Batch ID</th>
              <th className="px-4 py-3 text-left">รอบบิล</th>
              <th className="px-4 py-3 text-right">จำนวน</th>
              <th className="px-4 py-3 text-right">ยอดรวม</th>
              <th className="px-4 py-3 text-right">ค่าตอบแทน</th>
              <th className="px-4 py-3 text-left">เวลาดำเนินการ</th>
              <th className="px-4 py-3 text-left">ดำเนินการโดย</th>
              <th className="px-4 py-3 text-left">สถานะ</th>
            </tr>
          </thead>
          <tbody>
            {batches.length > 0 ? (
              batches.map((b) => (
                <tr
                  key={b.batch_id}
                  className="border-t border-border transition-colors duration-200 hover:bg-muted/50"
                >
                  <td className="px-4 py-3">
                    <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">
                      {b.batch_id}
                    </code>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{b.billing_month}</td>
                  <td className="px-4 py-3 text-right font-semibold text-foreground">
                    {b.total_records}
                  </td>
                  <td className="px-4 py-3 text-right text-muted-foreground">
                    ฿{thaiNumber.format(b.total_amount)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-primary">
                    ฿{thaiNumber.format(b.total_fee)}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {formatTimestamp(b.executed_at)}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{b.executed_by}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        b.status === 'SUCCESS'
                          ? 'bg-success text-white'
                          : 'bg-destructive text-white'
                      }`}
                    >
                      {b.status}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                  ยังไม่มีประวัติการจ่าย
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
