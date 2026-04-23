import { useMemo, useState } from 'react'
import { UserPlus, KeyRound, Copy, CheckCircle2, AlertCircle, ShieldAlert, Shuffle, Search } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useAdminUsers } from '../hooks/useAdminUsers'
import { apiPost } from '../api/client'
import SummaryHeader from '../components/SummaryHeader'
import PaginationBar from '../components/PaginationBar'
import KpiCards from '../components/KpiCards'
import { usePagination } from '../hooks/usePagination'
import { roleLabel } from '../utils/labels'

// Task 14 — admin UI for user management. Wraps Task 12's /api/admin/users
// CRUD in a clickable interface so the clinic admin doesn't need the CLI.
//
// Inline Create + Reset modals. Reset success deliberately shows the new
// temp password large + copyable so the admin can relay it verbatim.
//
// Task 14 polish: "สุ่ม" button generates a cryptographically-random
// 12-char temp password so admin doesn't have to memorize it — removes
// the "admin retains doctor's temp password in their head" concern.

const PASSWORD_MIN = 8

// Generates a 12-char password from the URL-safe alphanumeric set using
// crypto.getRandomValues. Good enough entropy for a temp password.
function generateTempPassword(length = 12) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  const buf = new Uint32Array(length)
  crypto.getRandomValues(buf)
  let out = ''
  for (let i = 0; i < length; i += 1) {
    out += alphabet[buf[i] % alphabet.length]
  }
  return out
}

function formatTimestamp(iso) {
  if (!iso) return '—'
  return String(iso).replace('T', ' ').slice(0, 16)
}

function passwordStateBadge(mustChange) {
  if (mustChange) {
    return (
      <span className="inline-flex items-center rounded-full bg-warning px-2.5 py-0.5 text-xs font-semibold text-white">
        ต้องเปลี่ยนรหัสผ่าน
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-full bg-success px-2.5 py-0.5 text-xs font-semibold text-white">
      ใช้งานได้
    </span>
  )
}

export default function AdminUsersPage() {
  const { user } = useAuth()
  const { data: users, loading, error, refetch } = useAdminUsers()
  const [createOpen, setCreateOpen] = useState(false)
  const [resetTarget, setResetTarget] = useState(null) // identifier string or null
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return users
    return users.filter(
      (u) =>
        u.identifier.toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q),
    )
  }, [users, query])

  const { paginated, page, setPage, totalPages, start, end, total } =
    usePagination(filtered, 25)

  if (user && user.role !== 'admin') {
    return (
      <section>
        <div className="flex flex-col items-center gap-4 rounded-md border border-destructive/50 bg-background p-12 text-center shadow-sm">
          <ShieldAlert className="h-10 w-10 text-destructive" />
          <h2 className="font-display text-xl font-semibold text-foreground">
            ต้องเป็นผู้ดูแลระบบเท่านั้น
          </h2>
          <p className="text-sm text-muted-foreground">
            หน้านี้สงวนไว้สำหรับบัญชีที่มีสิทธิ์ระดับผู้ดูแลระบบ
          </p>
        </div>
      </section>
    )
  }

  const doctorCount = users.filter((u) => u.role === 'doctor').length
  const managerCount = users.filter((u) => u.role === 'manager').length
  const adminCount = users.filter((u) => u.role === 'admin').length

  return (
    <section>
      <div className="flex items-start justify-between gap-4">
        <SummaryHeader title="จัดการผู้ใช้" />
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <UserPlus className="h-4 w-4" />
          สร้างผู้ใช้ใหม่
        </button>
      </div>
      {!loading && !error && (
        <KpiCards
          items={[
            { label: 'ทั้งหมด', value: users.length },
            { label: 'แพทย์', value: doctorCount },
            { label: 'ผู้จัดการ', value: managerCount },
            { label: 'ผู้ดูแลระบบ', value: adminCount },
          ]}
        />
      )}

      {!loading && !error && (
        <div className="mb-3 flex items-center gap-2">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหา: ชื่อผู้ใช้ / บทบาท"
              className="block w-full rounded-md border border-border bg-background py-1.5 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="cursor-pointer text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              ล้าง
            </button>
          )}
        </div>
      )}

      {error ? (
        <div className="rounded-md border border-destructive/50 bg-background p-6 shadow-sm">
          <p className="font-semibold text-destructive">เกิดข้อผิดพลาด</p>
          <p className="mt-1 text-sm text-muted-foreground">{error.message}</p>
          <button
            type="button"
            onClick={refetch}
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
                <th className="px-4 py-3 text-left">ชื่อผู้ใช้</th>
                <th className="px-4 py-3 text-left">บทบาท</th>
                <th className="px-4 py-3 text-left">สถานะรหัสผ่าน</th>
                <th className="px-4 py-3 text-left">เข้าสู่ระบบล่าสุด</th>
                <th className="px-4 py-3 text-left">สร้างเมื่อ</th>
                <th className="px-4 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    กำลังโหลด...
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    {query.trim()
                      ? 'ไม่พบผู้ใช้ที่ตรงกับคำค้นหา'
                      : 'ยังไม่มีผู้ใช้'}
                  </td>
                </tr>
              ) : (
                paginated.map((u) => (
                  <tr
                    key={u.identifier}
                    className="border-t border-border transition-colors duration-200 hover:bg-muted/50"
                  >
                    <td className="px-4 py-3">
                      <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">
                        {u.identifier}
                      </code>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                        {roleLabel(u.role)}
                      </span>
                    </td>
                    <td className="px-4 py-3">{passwordStateBadge(u.must_change)}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {formatTimestamp(u.last_login_at)}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {formatTimestamp(u.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setResetTarget(u.identifier)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border px-3 py-1 text-xs font-medium text-foreground transition-colors duration-200 hover:bg-muted"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        รีเซ็ตรหัสผ่าน
                      </button>
                    </td>
                  </tr>
                ))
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

      {createOpen && (
        <CreateUserModal
          onClose={() => setCreateOpen(false)}
          onSuccess={() => {
            setCreateOpen(false)
            refetch()
          }}
        />
      )}

      {resetTarget && (
        <ResetPasswordModal
          identifier={resetTarget}
          onClose={() => setResetTarget(null)}
          onDone={() => {
            setResetTarget(null)
            refetch()
          }}
        />
      )}
    </section>
  )
}

// ── Create User modal ──────────────────────────────────────────────

function CreateUserModal({ onClose, onSuccess }) {
  const [identifier, setIdentifier] = useState('')
  const [role, setRole] = useState('doctor')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!identifier.trim()) {
      setError('กรุณากรอกชื่อผู้ใช้')
      return
    }
    if (password.length < PASSWORD_MIN) {
      setError(`รหัสผ่านต้องมีอย่างน้อย ${PASSWORD_MIN} ตัวอักษร`)
      return
    }
    if (password !== confirm) {
      setError('รหัสผ่านทั้งสองช่องไม่ตรงกัน')
      return
    }

    setSubmitting(true)
    try {
      await apiPost('/api/admin/users', {
        identifier: identifier.trim(),
        initial_password: password,
        role,
      })
      onSuccess()
    } catch (err) {
      setError(err.message || 'สร้างผู้ใช้ล้มเหลว')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalShell
      title="สร้างผู้ใช้ใหม่"
      onClose={onClose}
      allowOverlayClose={!submitting}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label className="block text-sm font-medium text-foreground">
            ชื่อผู้ใช้ / รหัสแพทย์
          </label>
          <input
            type="text"
            required
            autoFocus
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            placeholder="เช่น 5376305732"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground">บทบาท</label>
          <div className="mt-2 flex flex-wrap gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="radio"
                name="role"
                value="doctor"
                checked={role === 'doctor'}
                onChange={(e) => setRole(e.target.value)}
              />
              แพทย์
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="radio"
                name="role"
                value="manager"
                checked={role === 'manager'}
                onChange={(e) => setRole(e.target.value)}
              />
              ผู้จัดการ
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="radio"
                name="role"
                value="admin"
                checked={role === 'admin'}
                onChange={(e) => setRole(e.target.value)}
              />
              ผู้ดูแลระบบ
            </label>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground">
            รหัสผ่านเริ่มต้น
          </label>
          <div className="mt-1 flex gap-2">
            <input
              type="text"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="block w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="อย่างน้อย 8 ตัวอักษร"
            />
            <button
              type="button"
              onClick={() => {
                const p = generateTempPassword()
                setPassword(p)
                setConfirm(p)
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border px-3 py-2 text-xs font-medium text-foreground transition-colors duration-200 hover:bg-muted"
              title="สุ่มรหัสผ่าน 12 ตัวอักษร"
            >
              <Shuffle className="h-3.5 w-3.5" />
              สุ่ม
            </button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            ผู้ใช้จะถูกบังคับให้เปลี่ยนรหัสผ่านนี้เมื่อเข้าสู่ระบบครั้งแรก
          </p>
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground">
            ยืนยันรหัสผ่านเริ่มต้น
          </label>
          <input
            type="text"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        {error && (
          <p className="flex items-start gap-1.5 text-sm text-destructive" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
            <span>{error}</span>
          </p>
        )}
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex-1 cursor-pointer rounded-md border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors duration-200 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 cursor-pointer rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors duration-200 hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'กำลังสร้าง...' : 'สร้างผู้ใช้'}
          </button>
        </div>
      </form>
    </ModalShell>
  )
}

// ── Reset Password modal ───────────────────────────────────────────

function ResetPasswordModal({ identifier, onClose, onDone }) {
  const [phase, setPhase] = useState('form') // 'form' | 'submitting' | 'success'
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [savedPassword, setSavedPassword] = useState('')
  const [copied, setCopied] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (password.length < PASSWORD_MIN) {
      setError(`รหัสผ่านต้องมีอย่างน้อย ${PASSWORD_MIN} ตัวอักษร`)
      return
    }
    if (password !== confirm) {
      setError('รหัสผ่านทั้งสองช่องไม่ตรงกัน')
      return
    }

    setPhase('submitting')
    try {
      await apiPost(`/api/admin/users/${encodeURIComponent(identifier)}/reset`, {
        new_temp_password: password,
      })
      setSavedPassword(password)
      setPhase('success')
    } catch (err) {
      setError(err.message || 'รีเซ็ตรหัสผ่านล้มเหลว')
      setPhase('form')
    }
  }

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(savedPassword)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // clipboard API not available — fall back to select-all hint
      setCopied(false)
    }
  }

  return (
    <ModalShell
      title={phase === 'success' ? 'รีเซ็ตรหัสผ่านสำเร็จ' : 'รีเซ็ตรหัสผ่าน'}
      onClose={phase === 'success' ? onDone : onClose}
      allowOverlayClose={phase !== 'submitting'}
    >
      {phase === 'success' ? (
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-3">
            <CheckCircle2 className="h-10 w-10 text-success" />
            <p className="text-center text-sm text-muted-foreground">
              ส่งรหัสผ่านชั่วคราวให้ผู้ใช้ <code className="rounded bg-muted px-1 text-foreground">{identifier}</code> ด้วยตนเอง
              <br />ผู้ใช้จะต้องเปลี่ยนรหัสผ่านเมื่อเข้าสู่ระบบครั้งถัดไป
            </p>
          </div>
          <div className="rounded-md border border-border bg-muted p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              รหัสผ่านชั่วคราว
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 select-all break-all rounded bg-background px-3 py-2 font-mono text-sm text-foreground">
                {savedPassword}
              </code>
              <button
                type="button"
                onClick={copyToClipboard}
                className="flex cursor-pointer items-center gap-1 rounded-md border border-border px-3 py-2 text-xs font-medium text-foreground transition-colors duration-200 hover:bg-background"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? 'คัดลอกแล้ว' : 'คัดลอก'}
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onDone}
            className="w-full cursor-pointer rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors duration-200 hover:bg-primary/90"
          >
            เสร็จสิ้น
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <p className="text-sm text-muted-foreground">
            รีเซ็ตรหัสผ่านสำหรับ{' '}
            <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">{identifier}</code>
          </p>
          <div>
            <label className="block text-sm font-medium text-foreground">
              รหัสผ่านชั่วคราวใหม่
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={phase === 'submitting'}
                className="block w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="อย่างน้อย 8 ตัวอักษร"
              />
              <button
                type="button"
                onClick={() => {
                  const p = generateTempPassword()
                  setPassword(p)
                  setConfirm(p)
                }}
                disabled={phase === 'submitting'}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border px-3 py-2 text-xs font-medium text-foreground transition-colors duration-200 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
                title="สุ่มรหัสผ่าน 12 ตัวอักษร"
              >
                <Shuffle className="h-3.5 w-3.5" />
                สุ่ม
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground">
              ยืนยันรหัสผ่านชั่วคราว
            </label>
            <input
              type="text"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              disabled={phase === 'submitting'}
              className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          {error && (
            <p className="flex items-start gap-1.5 text-sm text-destructive" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
              <span>{error}</span>
            </p>
          )}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={phase === 'submitting'}
              className="flex-1 cursor-pointer rounded-md border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors duration-200 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={phase === 'submitting'}
              className="flex-1 cursor-pointer rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors duration-200 hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {phase === 'submitting' ? 'กำลังรีเซ็ต...' : 'รีเซ็ต'}
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  )
}

// ── Modal shell ───────────────────────────────────────────────────

function ModalShell({ title, children, onClose, allowOverlayClose = true }) {
  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget && allowOverlayClose) onClose()
  }
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={handleOverlayClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-lg border border-border bg-background p-8 shadow-xl"
      >
        <h2 className="mb-4 font-display text-xl font-semibold text-foreground">
          {title}
        </h2>
        {children}
      </div>
    </div>
  )
}
