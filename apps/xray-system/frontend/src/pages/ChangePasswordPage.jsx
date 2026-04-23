import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Stethoscope, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { apiPost } from '../api/client'
import { getRoleLanding } from '../utils/routes'

// Task 12 — forced password-change screen shown when login returns
// must_change=true. Also reachable on demand later for users who want
// to rotate their password voluntarily.
//
// Task 14 polish: a logout escape hatch is included so a user who can't
// remember their current/temp password isn't trapped here by the
// AppLayout's must_change redirect. Clicking "ออกจากระบบ" clears the
// token and kicks them back to /login.

export default function ChangePasswordPage() {
  const { user, updateToken, logout } = useAuth()
  const navigate = useNavigate()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!user) return <Navigate to="/login" replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (newPassword !== confirmPassword) {
      setError('รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน')
      return
    }
    if (newPassword.length < 8) {
      setError('รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร')
      return
    }
    if (newPassword === currentPassword) {
      setError('รหัสผ่านใหม่ต้องไม่เหมือนรหัสผ่านเดิม')
      return
    }

    setSubmitting(true)
    try {
      const resp = await apiPost('/api/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
      })
      updateToken(resp.token, resp.must_change)
      navigate(getRoleLanding(user.role), { replace: true })
    } catch (err) {
      setError(err.message || 'เปลี่ยนรหัสผ่านล้มเหลว')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-md border border-border bg-background p-8 shadow-md">
        <div className="mb-6 flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Stethoscope className="h-6 w-6" />
          </div>
          <div className="text-center">
            <h1 className="font-display text-2xl font-semibold text-foreground">
              ตั้งรหัสผ่านใหม่
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {user.mustChange
                ? 'ระบบให้คุณเปลี่ยนรหัสผ่านก่อนใช้งานครั้งแรก'
                : 'ตั้งรหัสผ่านใหม่สำหรับบัญชีของคุณ'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="current-password"
              className="block text-sm font-medium text-foreground"
            >
              รหัสผ่านปัจจุบัน
            </label>
            <input
              id="current-password"
              type="password"
              required
              autoFocus
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground transition-colors duration-200 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="••••••••"
            />
          </div>
          <div>
            <label
              htmlFor="new-password"
              className="block text-sm font-medium text-foreground"
            >
              รหัสผ่านใหม่
            </label>
            <input
              id="new-password"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground transition-colors duration-200 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="อย่างน้อย 8 ตัวอักษร"
            />
          </div>
          <div>
            <label
              htmlFor="confirm-password"
              className="block text-sm font-medium text-foreground"
            >
              ยืนยันรหัสผ่านใหม่
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground transition-colors duration-200 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="พิมพ์รหัสผ่านใหม่อีกครั้ง"
            />
          </div>

          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-md bg-primary py-2.5 font-semibold text-primary-foreground transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'กำลังบันทึก...' : 'บันทึกรหัสผ่านใหม่'}
          </button>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => {
                logout()
                navigate('/login', { replace: true })
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              <LogOut className="h-3.5 w-3.5" />
              ออกจากระบบ
            </button>
          </div>
        </form>
      </div>
    </main>
  )
}
