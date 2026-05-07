import { useState } from 'react'
import { AlertCircle, ShieldCheck, TriangleAlert } from 'lucide-react'
import { apiPost, apiDelete } from '../api/client'

function ModalShell({ title, children, onClose, allowOverlayClose = true }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget && allowOverlayClose) onClose() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-lg border border-border bg-background p-8 shadow-xl"
      >
        <h2 className="mb-4 font-display text-xl font-semibold text-foreground">{title}</h2>
        {children}
      </div>
    </div>
  )
}

function CaseSummary({ c }) {
  return (
    <div className="rounded-md border border-border bg-muted/30 p-3 text-sm space-y-1">
      <div className="flex gap-2">
        <span className="w-24 shrink-0 text-xs text-muted-foreground">ผู้ป่วย</span>
        <span className="font-medium text-foreground">{c.patient_name || '—'}</span>
      </div>
      <div className="flex gap-2">
        <span className="w-24 shrink-0 text-xs text-muted-foreground">HN</span>
        <span className="text-foreground">{c.hn || '—'}</span>
      </div>
      <div className="flex gap-2">
        <span className="w-24 shrink-0 text-xs text-muted-foreground">บริการ</span>
        <span className="text-foreground">{c.pricing_name || c.pricing_code || '—'}</span>
      </div>
      <div className="flex gap-2">
        <span className="w-24 shrink-0 text-xs text-muted-foreground">วันที่</span>
        <span className="text-foreground">{c.registed_date || '—'}</span>
      </div>
    </div>
  )
}

export function ResolveModal({ case: c, onClose, onSuccess }) {
  const [requestId, setRequestId] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleConfirm = async () => {
    if (!requestId.trim()) {
      setError('กรุณากรอก Request ID ก่อนยืนยัน')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await apiPost(
        `/api/cases/unmatched/${encodeURIComponent(c.match_key)}/resolve`,
        { request_id: requestId.trim(), note: note.trim() || null },
      )
      onSuccess()
    } catch (err) {
      setError(err.message || 'เกิดข้อผิดพลาด')
      setSubmitting(false)
    }
  }

  return (
    <ModalShell title="ยืนยันรายการ X-Ray ด้วยตนเอง" onClose={onClose} allowOverlayClose={!submitting}>
      <div className="space-y-4">
        <CaseSummary c={c} />

        <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-3 py-2.5 text-xs text-warning">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            ระบบจะตรวจสอบ Request ID กับ PCC ก่อนยืนยัน
            รายการที่ยืนยันแล้วจะถูกนับรวมในการคำนวณค่าตอบแทน
          </span>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground">
            Request ID (จาก PCC)
            <span className="ml-1 text-xs font-normal text-destructive">*</span>
          </label>
          <input
            type="text"
            autoFocus
            value={requestId}
            onChange={(e) => setRequestId(e.target.value)}
            disabled={submitting}
            placeholder="กรอก Request ID ที่พบใน PCC"
            className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-sm text-foreground placeholder:font-sans placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            ระบบจะตรวจสอบกับ PCC ว่า Request ID นี้มีอยู่จริงและตรงกับรหัสแพทย์ของเคส
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground">
            หมายเหตุ
            <span className="ml-1 text-xs font-normal text-muted-foreground">(ไม่บังคับ)</span>
          </label>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={submitting}
            placeholder="เหตุผลหรือรายละเอียดเพิ่มเติม..."
            className="mt-1 block w-full resize-none rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
        </div>

        {error && (
          <p className="flex items-start gap-1.5 text-sm text-destructive" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        )}

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex-1 cursor-pointer rounded-md border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting || !requestId.trim()}
            className="flex-1 cursor-pointer rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'กำลังตรวจสอบและยืนยัน...' : 'ยืนยันรายการ'}
          </button>
        </div>
      </div>
    </ModalShell>
  )
}

export function UnresolveModal({ case: c, onClose, onSuccess }) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleConfirm = async () => {
    setSubmitting(true)
    setError('')
    try {
      await apiDelete(
        `/api/cases/unmatched/${encodeURIComponent(c.match_key)}/resolve`,
      )
      onSuccess()
    } catch (err) {
      setError(err.message || 'เกิดข้อผิดพลาด')
      setSubmitting(false)
    }
  }

  return (
    <ModalShell title="ยกเลิกการยืนยัน" onClose={onClose} allowOverlayClose={!submitting}>
      <div className="space-y-4">
        <CaseSummary c={c} />

        {(c.manual_resolved_by || c.manual_resolve_note) && (
          <div className="rounded-md border border-border bg-muted/30 p-3 text-xs space-y-1">
            {c.manual_resolved_by && (
              <div className="flex gap-2">
                <span className="w-24 shrink-0 text-muted-foreground">ยืนยันโดย</span>
                <span className="text-foreground">{c.manual_resolved_by}</span>
              </div>
            )}
            {c.manual_resolved_at && (
              <div className="flex gap-2">
                <span className="w-24 shrink-0 text-muted-foreground">เมื่อ</span>
                <span className="text-foreground">{String(c.manual_resolved_at).slice(0, 16).replace('T', ' ')}</span>
              </div>
            )}
            {c.manual_resolve_note && (
              <div className="flex gap-2">
                <span className="w-24 shrink-0 text-muted-foreground">หมายเหตุ</span>
                <span className="text-foreground">{c.manual_resolve_note}</span>
              </div>
            )}
          </div>
        )}

        <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-xs text-destructive">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            การยกเลิกจะทำให้รายการนี้กลับไปยังรายการที่ไม่ตรงกัน
            และถูกตัดออกจากการคำนวณค่าตอบแทน
          </span>
        </div>

        {error && (
          <p className="flex items-start gap-1.5 text-sm text-destructive" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        )}

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex-1 cursor-pointer rounded-md border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
          >
            ไม่ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            className="flex-1 cursor-pointer rounded-md bg-destructive px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'กำลังยกเลิก...' : 'ยืนยันการยกเลิก'}
          </button>
        </div>
      </div>
    </ModalShell>
  )
}
