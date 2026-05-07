import { useEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react'
import CasesTable from '../components/CasesTable'
import SummaryHeader from '../components/SummaryHeader'
import PaymentModal from '../components/PaymentModal'
import PaginationBar from '../components/PaginationBar'
import ExportButton from '../components/ExportButton'
import KpiCards from '../components/KpiCards'
import MonthCombobox from '../components/MonthCombobox'
import { apiPost } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { usePaymentPreview } from '../hooks/usePaymentPreview'
import { usePaymentHistory } from '../hooks/usePaymentHistory'
import { usePagination } from '../hooks/usePagination'
import { useBillingMonths } from '../hooks/useBillingMonths'
import { formatBillingMonth } from '../utils/labels'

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
  const [selected, setSelected] = useState(() => new Set())
  const { data, loading, error, refetch } = usePaymentPreview(billingMonth)

  const canExecute = user?.role === 'manager'
  const canExport = user?.role === 'manager' || user?.role === 'admin'

  const records = useMemo(() => data?.cases ?? [], [data])

  // Default "select all" whenever the underlying record set changes.
  // Managers pay everyone by default; deselection is the exception path.
  // Uses the "reset state during render" pattern so we don't cascade
  // renders through an effect — React rebundles the render in one pass.
  const [lastData, setLastData] = useState(data)
  if (data !== lastData) {
    setLastData(data)
    setSelected(new Set(records.map((r) => r.match_key).filter(Boolean)))
  }

  const selectedRecords = useMemo(
    () => records.filter((r) => selected.has(r.match_key)),
    [records, selected],
  )
  const selectedTotalAmount = selectedRecords.reduce(
    (acc, r) => acc + (Number(r.price) || 0),
    0,
  )
  const selectedTotalFee = selectedRecords.reduce(
    (acc, r) => acc + (Number(r.doctor_fee_20) || 0),
    0,
  )

  // Per-doctor grouping for the quick-deselect chips above the table.
  const doctorGroups = useMemo(() => {
    const m = new Map()
    for (const r of records) {
      const code = r.doctor_xray_code || r.doctor_name || '—'
      if (!m.has(code)) {
        m.set(code, {
          code,
          name: r.doctor_name || code,
          all: [],
        })
      }
      m.get(code).all.push(r.match_key)
    }
    return Array.from(m.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [records])

  const toggleOne = (matchKey) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(matchKey)) next.delete(matchKey)
      else next.add(matchKey)
      return next
    })
  }
  const toggleAll = (visibleKeys) => {
    setSelected((prev) => {
      const next = new Set(prev)
      const allOn = visibleKeys.every((k) => next.has(k))
      if (allOn) visibleKeys.forEach((k) => next.delete(k))
      else visibleKeys.forEach((k) => next.add(k))
      return next
    })
  }
  const excludeDoctor = (keys) => {
    setSelected((prev) => {
      const next = new Set(prev)
      keys.forEach((k) => next.delete(k))
      return next
    })
  }
  const includeDoctor = (keys) => {
    setSelected((prev) => {
      const next = new Set(prev)
      keys.forEach((k) => next.add(k))
      return next
    })
  }

  const subtitle = loading
    ? 'กำลังโหลด...'
    : `รอบบิล ${formatBillingMonth(billingMonth)} · X-Ray ที่ตรวจแล้วแต่ยังไม่ได้จ่ายค่าตอบแทน (รวมรายการตกค้าง)`

  return (
    <section>
      <div className="flex items-start justify-between gap-4">
        <SummaryHeader title="เงินเดือนแพทย์" subtitle={subtitle} />
        <div className="flex items-center gap-2">
          {canExecute && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              disabled={selectedRecords.length === 0}
              className="cursor-pointer rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
            >
              ดำเนินการจ่ายเงิน ({selectedRecords.length} จาก {records.length} รายการ)
            </button>
          )}
          {canExport && (
            <ExportButton
              path={`/api/export/payment-preview.csv?billing_month=${encodeURIComponent(billingMonth)}`}
              label={`บันทึกเป็น CSV (รอบ ${formatBillingMonth(billingMonth)})`}
            />
          )}
        </div>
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

      {/* KPI row — reflects current selection */}
      {!loading && !error && records.length > 0 && (
        <div className="mb-6 grid grid-cols-3 gap-4">
          <div className="rounded-md border border-border bg-background p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              รายการที่เลือก
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-foreground">
              {selectedRecords.length}
              <span className="ml-2 text-base font-normal text-muted-foreground">
                / {records.length}
              </span>
            </p>
          </div>
          <div className="rounded-md border border-border bg-background p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              ยอดรวมที่เรียกเก็บ
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-foreground">
              ฿{thaiNumber.format(selectedTotalAmount)}
            </p>
          </div>
          <div className="rounded-md border border-border bg-muted p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              ค่าตอบแทนแพทย์ (20%)
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-primary">
              ฿{thaiNumber.format(selectedTotalFee)}
            </p>
          </div>
        </div>
      )}

      {/* Per-doctor quick (de)select — only when multiple doctors */}
      {!loading && !error && canExecute && doctorGroups.length > 1 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            ลัด:
          </span>
          {doctorGroups.map((g) => {
            const pickedCount = g.all.filter((k) => selected.has(k)).length
            const allOn = pickedCount === g.all.length
            return (
              <button
                key={g.code}
                type="button"
                onClick={() => (allOn ? excludeDoctor(g.all) : includeDoctor(g.all))}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-200 ${
                  allOn
                    ? 'border-primary/30 bg-primary/10 text-primary hover:bg-primary/20'
                    : 'border-border bg-muted text-muted-foreground hover:bg-muted/70'
                }`}
                title={allOn ? `ยกเลิก ${g.name} ทั้งหมด` : `เลือก ${g.name} ทั้งหมด`}
              >
                {allOn ? <X className="h-3 w-3" /> : null}
                {g.name}
                <span className="opacity-70">
                  ({pickedCount}/{g.all.length})
                </span>
              </button>
            )
          })}
        </div>
      )}

      <CasesTable
        cases={records}
        loading={loading}
        error={error}
        onRetry={refetch}
        searchable
        emptyMessage="ไม่มีรายการรอจ่าย — จ่ายครบแล้วสำหรับรอบบิลนี้"
        selection={
          canExecute
            ? { selected, onToggle: toggleOne, onToggleAll: toggleAll }
            : null
        }
      />

      {modalOpen && (
        <PaymentModal
          onClose={() => setModalOpen(false)}
          onSuccess={() => refetch()}
          records={selectedRecords}
          billingMonth={billingMonth}
          billingMonths={billingMonths}
          totalAmount={selectedTotalAmount}
          totalFee={selectedTotalFee}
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
  const canVoid = user?.role === 'manager'
  const [voidingBatch, setVoidingBatch] = useState(null)

  const columnCount = canVoid ? 9 : 8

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
                {canVoid && <th className="px-4 py-3 text-right">การดำเนินการ</th>}
              </tr>
            </thead>
            <tbody>
              {paginated.length > 0 ? (
                paginated.map((b) => {
                  const voided = b.status === 'VOIDED'
                  return (
                    <tr
                      key={b.batch_id}
                      className={`border-t border-border transition-colors duration-200 hover:bg-muted/50 ${
                        voided ? 'bg-muted/30 text-muted-foreground' : ''
                      }`}
                    >
                      <td className="px-4 py-3">
                        <code
                          className={`rounded bg-muted px-1.5 py-0.5 text-xs ${
                            voided ? 'line-through opacity-70' : 'text-foreground'
                          }`}
                        >
                          {b.batch_id}
                        </code>
                      </td>
                      <td className={`px-4 py-3 text-muted-foreground ${voided ? 'line-through' : ''}`}>
                        {formatBillingMonth(b.billing_month)}
                      </td>
                      <td className={`px-4 py-3 text-right font-semibold ${voided ? 'line-through' : 'text-foreground'}`}>
                        {b.total_records}
                      </td>
                      <td className={`px-4 py-3 text-right text-muted-foreground ${voided ? 'line-through' : ''}`}>
                        ฿{thaiNumber.format(b.total_amount)}
                      </td>
                      <td className={`px-4 py-3 text-right font-semibold ${voided ? 'line-through text-muted-foreground' : 'text-primary'}`}>
                        ฿{thaiNumber.format(b.total_fee)}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {formatTimestamp(b.executed_at)}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{b.executed_by}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            voided
                              ? 'bg-destructive/15 text-destructive'
                              : 'bg-success text-white'
                          }`}
                        >
                          {voided ? 'ยกเลิกแล้ว' : 'สำเร็จ'}
                        </span>
                        {voided && (
                          <div className="mt-1 text-xs text-muted-foreground">
                            <div>
                              {formatTimestamp(b.voided_at)} · {b.voided_by}
                            </div>
                            {b.void_reason && (
                              <div className="italic">"{b.void_reason}"</div>
                            )}
                          </div>
                        )}
                      </td>
                      {canVoid && (
                        <td className="px-4 py-3 text-right">
                          {!voided && (
                            <button
                              type="button"
                              onClick={() => setVoidingBatch(b)}
                              className="cursor-pointer rounded-md border border-destructive/40 bg-background px-3 py-1 text-xs font-semibold text-destructive transition-colors duration-200 hover:bg-destructive/10"
                            >
                              ยกเลิกรายการ
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={columnCount} className="px-4 py-12 text-center text-muted-foreground">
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

      {voidingBatch && (
        <VoidBatchModal
          batch={voidingBatch}
          onClose={() => setVoidingBatch(null)}
          onSuccess={() => {
            setVoidingBatch(null)
            retry()
          }}
        />
      )}
    </section>
  )
}

function VoidBatchModal({ batch, onClose, onSuccess }) {
  const [reason, setReason] = useState('')
  const [phase, setPhase] = useState('confirm') // confirm | executing | error
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && phase !== 'executing') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [phase, onClose])

  const reasonValid = reason.trim().length >= 5

  const handleConfirm = async () => {
    if (!reasonValid) return
    setPhase('executing')
    setErrorMsg('')
    try {
      await apiPost(`/api/payment/batches/${batch.batch_id}/void`, {
        reason: reason.trim(),
      })
      onSuccess()
    } catch (err) {
      setErrorMsg(err.message || 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ')
      setPhase('error')
    }
  }

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget && phase !== 'executing') onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={handleOverlayClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="void-modal-title"
        className="w-full max-w-lg rounded-lg border border-border bg-background p-8 shadow-xl"
      >
        <h2
          id="void-modal-title"
          className="mb-2 font-display text-xl font-semibold text-foreground"
        >
          ยกเลิกรายการจ่าย
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">
          การยกเลิกจะคืนรายการทั้งหมดกลับเข้ากองรอจ่าย และสามารถเลือกจ่ายใหม่ได้ในรอบถัดไป — ประวัติรายการจะคงไว้พร้อมเหตุผลเพื่อการตรวจสอบ
        </p>

        <div className="mb-4 rounded-md bg-muted p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">รหัสรายการ</span>
            <code className="rounded bg-background px-1.5 py-0.5 text-xs text-foreground">
              {batch.batch_id}
            </code>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-muted-foreground">รอบบิล</span>
            <span className="font-semibold text-foreground">{formatBillingMonth(batch.billing_month)}</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-muted-foreground">จำนวนรายการ</span>
            <span className="font-semibold text-foreground">{batch.total_records}</span>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
            <span className="text-muted-foreground">ค่าตอบแทนรวม</span>
            <span className="font-display text-lg font-bold text-primary">
              ฿{thaiNumber.format(batch.total_fee)}
            </span>
          </div>
        </div>

        <div className="mb-6">
          <label
            htmlFor="void-reason"
            className="mb-1 block text-sm font-medium text-foreground"
          >
            เหตุผล <span className="text-destructive">*</span>
          </label>
          <textarea
            id="void-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            disabled={phase === 'executing'}
            placeholder="เช่น กดผิดรอบบิล / พบข้อมูลผิดพลาดในรายการ"
            className="block w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            อย่างน้อย 5 ตัวอักษร — จะบันทึกในประวัติถาวร
          </p>
        </div>

        {phase === 'error' && (
          <p className="mb-4 rounded-md border border-destructive/50 bg-background p-3 text-sm text-destructive">
            {errorMsg}
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={phase === 'executing'}
            className="flex-1 cursor-pointer rounded-md border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors duration-200 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            ปิด
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!reasonValid || phase === 'executing'}
            className="flex-1 cursor-pointer rounded-md bg-destructive px-4 py-2 text-sm font-semibold text-white transition-colors duration-200 hover:bg-destructive/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/40 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
          >
            {phase === 'executing' ? 'กำลังยกเลิก...' : 'ยืนยันการยกเลิก'}
          </button>
        </div>
      </div>
    </div>
  )
}
