import { useState } from 'react'
import CasesTable from '../components/CasesTable'
import SummaryHeader from '../components/SummaryHeader'
import PaymentModal from '../components/PaymentModal'
import PaginationBar from '../components/PaginationBar'
import ExportButton from '../components/ExportButton'
import KpiCards from '../components/KpiCards'
import MonthCombobox from '../components/MonthCombobox'
import { useAuth } from '../context/AuthContext'
import { useBillingMonths } from '../hooks/useBillingMonths'
import { formatBillingMonth } from '../utils/labels'
import { usePaymentPreview } from '../hooks/usePaymentPreview'
import { usePaymentHistory } from '../hooks/usePaymentHistory'
import { usePagination } from '../hooks/usePagination'

// Task 13: Finance screens backed by real payment endpoints.
// - FinancePayroll calls GET /api/payment/preview and POST /api/payment/execute
// - FinanceHistory calls GET /api/payment/history
// PaymentContext + Phase 1 mocks deleted — no more state overlay.

const thaiNumber = new Intl.NumberFormat('th-TH')

function currentMonthIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function formatTimestamp(iso) {
  if (!iso) return '—'
  return String(iso).replace('T', ' ').slice(0, 16)
}

export function FinancePayroll() {
  const { user } = useAuth()
  const { months: billingMonths } = useBillingMonths()
  const [billingMonth, setBillingMonth] = useState(currentMonthIso)
  const [modalOpen, setModalOpen] = useState(false)
  const { data, loading, error, refetch } = usePaymentPreview(billingMonth)

  const canExecute = user?.role === 'manager'
  const canExport = user?.role === 'manager' || user?.role === 'admin'

  const records = data?.cases ?? []
  const totalAmount = data?.total_amount ?? 0
  const totalFee = data?.total_fee ?? 0

  const subtitle = loading
    ? 'กำลังโหลด...'
    : `รอบบิล ${formatBillingMonth(billingMonth)} · X-Ray ที่ตรวจแล้วแต่ยังไม่ได้จ่ายค่าตอบแทน (รวมรายการตกค้าง)`

  return (
    <section>
      <div className="flex items-start justify-between gap-4">
        <SummaryHeader title="เงินเดือนแพทย์" subtitle={subtitle} />
        {canExport && (
          <ExportButton
            path={`/api/export/payment-preview.csv?billing_month=${encodeURIComponent(billingMonth)}`}
            label={`บันทึกเป็น CSV (รอบ ${formatBillingMonth(billingMonth)})`}
          />
        )}
      </div>

      {/* Billing month picker */}
      <div className="mb-6 flex items-center gap-3">
        <label
          htmlFor="billing-month"
          className="text-sm font-medium text-foreground"
        >
          รอบบิล
        </label>
        <div className="w-60">
          <MonthCombobox
            id="billing-month"
            value={billingMonth}
            onChange={setBillingMonth}
            months={billingMonths}
            includeAll={false}
          />
        </div>
      </div>

      {/* KPI row — shown only when there's something to pay */}
      {!loading && !error && records.length > 0 && (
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
        loading={loading}
        error={error}
        onRetry={refetch}
        searchable
        emptyMessage="ไม่มีรายการรอจ่าย — จ่ายครบแล้วสำหรับรอบบิลนี้"
      />

      {!loading && !error && records.length > 0 && canExecute && (
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="cursor-pointer rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            ดำเนินการจ่ายเงิน ({formatBillingMonth(billingMonth)})
          </button>
        </div>
      )}

      {modalOpen && (
        <PaymentModal
          onClose={() => setModalOpen(false)}
          onSuccess={() => refetch()}
          records={records}
          billingMonth={billingMonth}
          totalAmount={totalAmount}
          totalFee={totalFee}
        />
      )}
    </section>
  )
}

export function FinanceHistory() {
  const { user } = useAuth()
  const { data: batches, loading, error, retry } = usePaymentHistory()
  const { paginated, page, setPage, totalPages, start, end, total } =
    usePagination(batches, 25)
  const canExport = user?.role === 'manager' || user?.role === 'admin'

  return (
    <section>
      <div className="flex items-start justify-between gap-4">
        <SummaryHeader title="ประวัติการจ่าย" />
        {canExport && !loading && !error && (
          <ExportButton
            path="/api/export/payment-history.csv"
            label="บันทึกเป็น CSV (ประวัติการจ่ายทั้งหมด)"
          />
        )}
      </div>
      {!loading && !error && batches.length > 0 && (
        <KpiCards
          items={[{ label: 'รอบการจ่าย', value: batches.length }]}
          cols={3}
        />
      )}

      {loading ? (
        <div className="rounded-md border border-border bg-background p-12 text-center text-sm text-muted-foreground shadow-sm">
          กำลังโหลด...
        </div>
      ) : error ? (
        <div className="rounded-md border border-destructive/50 bg-background p-6 shadow-sm">
          <p className="font-semibold text-destructive">เกิดข้อผิดพลาด</p>
          <p className="mt-1 text-sm text-muted-foreground">{error.message}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-3 rounded-md bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            ลองใหม่
          </button>
        </div>
      ) : (
        <>
        <div className="overflow-hidden rounded-md border border-border bg-background shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3 text-left">รหัสรายการ</th>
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
              {paginated.length > 0 ? (
                paginated.map((b) => (
                  <tr
                    key={b.batch_id}
                    className="border-t border-border transition-colors duration-200 hover:bg-muted/50"
                  >
                    <td className="px-4 py-3">
                      <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">
                        {b.batch_id}
                      </code>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{formatBillingMonth(b.billing_month)}</td>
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
        <PaginationBar
          page={page}
          totalPages={totalPages}
          setPage={setPage}
          total={total}
          start={start}
          end={end}
        />
        </>
      )}
    </section>
  )
}
