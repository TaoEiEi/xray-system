import { useEffect, useState } from 'react'
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { apiPost } from '../api/client'
import { formatBillingMonth } from '../utils/labels'
import MonthCombobox from './MonthCombobox'

// Payment confirmation modal with real atomic execution (Task 13).
//
// Four phases:
//   confirm   — summary + doctor breakdown + confirm/cancel
//   executing — spinner while POST /api/payment/execute is in-flight
//   success   — batch_id + totals + close button
//   error     — shows API error + Retry/Cancel
//
// The server writes the batch + per-case rows in a single SQLite
// transaction protected by UNIQUE(match_key) on payment_history, so the
// only way to observe partial state is to query mid-transaction (we
// don't).

const thaiNumber = new Intl.NumberFormat('th-TH')

function groupByDoctor(records) {
  const map = new Map()
  for (const r of records) {
    const key = r.doctor_name || r.doctor_xray_code || '—'
    if (!map.has(key)) {
      map.set(key, { doctor_name: key, count: 0, total_fee: 0 })
    }
    const entry = map.get(key)
    entry.count += 1
    entry.total_fee += Number(r.doctor_fee_20) || 0
  }
  return Array.from(map.values()).sort((a, b) =>
    a.doctor_name.localeCompare(b.doctor_name),
  )
}

export default function PaymentModal({
  onClose,
  onSuccess,
  records,
  billingMonth,
  billingMonths = [],
  totalAmount,
  totalFee,
}) {
  const [phase, setPhase] = useState('confirm')
  const [batch, setBatch] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [localBillingMonth, setLocalBillingMonth] = useState(billingMonth)

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && (phase === 'confirm' || phase === 'error')) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [phase, onClose])

  const byDoctor = groupByDoctor(records)

  const handleConfirm = async () => {
    setPhase('executing')
    setErrorMsg('')
    try {
      const body = { billing_month: localBillingMonth }
      const matchKeys = records.map((r) => r.match_key).filter(Boolean)
      if (matchKeys.length > 0) body.match_keys = matchKeys
      const result = await apiPost('/api/payment/execute', body)
      setBatch(result)
      setPhase('success')
      if (onSuccess) onSuccess()
    } catch (err) {
      setErrorMsg(err.message || 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ')
      setPhase('error')
    }
  }

  const handleOverlayClick = (e) => {
    if (
      e.target === e.currentTarget &&
      (phase === 'confirm' || phase === 'error')
    ) {
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={handleOverlayClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-modal-title"
        className="w-full max-w-lg rounded-lg border border-border bg-background p-8 shadow-xl"
      >
        {phase === 'confirm' && (
          <>
            <h2
              id="payment-modal-title"
              className="mb-4 font-display text-xl font-semibold text-foreground"
            >
              ยืนยันการจ่ายเงิน
            </h2>
            <div className="mb-4 flex items-center gap-3">
              <label className="text-sm text-muted-foreground whitespace-nowrap">
                รอบบิล
              </label>
              <div className="w-52">
                <MonthCombobox
                  value={localBillingMonth}
                  onChange={setLocalBillingMonth}
                  months={billingMonths}
                  includeAll={false}
                />
              </div>
            </div>

            <div className="mb-4 rounded-md bg-muted p-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">จำนวนรายการ</span>
                <span className="font-semibold text-foreground">{records.length}</span>
              </div>
              <div className="mt-1 flex justify-between text-sm">
                <span className="text-muted-foreground">ยอดรวมที่เรียกเก็บ</span>
                <span className="font-semibold text-foreground">
                  ฿{thaiNumber.format(totalAmount)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
                <span className="text-sm text-muted-foreground">ค่าตอบแทนแพทย์ (20%)</span>
                <span className="font-display text-lg font-bold text-primary">
                  ฿{thaiNumber.format(totalFee)}
                </span>
              </div>
            </div>

            <div className="mb-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                แยกตามแพทย์
              </p>
              <div className="divide-y divide-border rounded-md border border-border">
                {byDoctor.map((d) => (
                  <div
                    key={d.doctor_name}
                    className="flex items-center justify-between px-3 py-2 text-sm"
                  >
                    <span className="font-medium text-foreground">{d.doctor_name}</span>
                    <span className="text-muted-foreground">
                      {d.count} รายการ · ฿{thaiNumber.format(d.total_fee)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 cursor-pointer rounded-md border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors duration-200 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="flex-1 cursor-pointer rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                ยืนยัน
              </button>
            </div>
          </>
        )}

        {phase === 'executing' && (
          <div className="flex flex-col items-center gap-4 py-8">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="text-sm font-medium text-foreground">กำลังดำเนินการ...</p>
          </div>
        )}

        {phase === 'success' && batch && (
          <div className="flex flex-col items-center gap-4">
            <CheckCircle2 className="h-12 w-12 text-success" />
            <h2 className="font-display text-xl font-semibold text-foreground">
              จ่ายเงินเรียบร้อยแล้ว
            </h2>
            <div className="w-full rounded-md bg-muted p-4 text-sm">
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
            <button
              type="button"
              onClick={onClose}
              className="w-full cursor-pointer rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              ปิด
            </button>
          </div>
        )}

        {phase === 'error' && (
          <div className="flex flex-col items-center gap-4">
            <AlertCircle className="h-12 w-12 text-destructive" />
            <h2 className="font-display text-xl font-semibold text-foreground">
              ดำเนินการไม่สำเร็จ
            </h2>
            <p className="w-full rounded-md border border-destructive/50 bg-background p-4 text-sm text-muted-foreground">
              {errorMsg}
            </p>
            <div className="flex w-full gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 cursor-pointer rounded-md border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors duration-200 hover:bg-muted"
              >
                ปิด
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="flex-1 cursor-pointer rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors duration-200 hover:bg-primary/90"
              >
                ลองใหม่
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
