import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Stethoscope, Users, ShieldCheck, UserCog } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { apiGet, apiPost } from '../api/client'
import { getRoleLanding } from '../utils/routes'
import PasswordInput from '../components/PasswordInput'
import Combobox from '../components/Combobox'

// Task 12 — real-auth login page.
//
// Two modes via a tab toggle:
//   - แพทย์ (Doctor): dropdown populated from /api/doctors + password
//   - ผู้ดูแลระบบ (Admin): typed username + password
//
// On successful login we store the JWT via AuthContext and navigate to
// the role's landing route — or /change-password if must_change is set.
// "ลืมรหัสผ่าน?" opens a modal populated from /api/config/public so the
// admin contact info is editable via backend .env without a code change.

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState('doctor')
  const [doctors, setDoctors] = useState([])
  const [doctorsLoading, setDoctorsLoading] = useState(false)
  const [doctorCode, setDoctorCode] = useState('')
  // Manager + admin both use typed identifier; tracked per-mode so
  // switching tabs doesn't stomp the other.
  const [managerUsername, setManagerUsername] = useState('')
  const [adminUsername, setAdminUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showForgot, setShowForgot] = useState(false)
  const [adminContact, setAdminContact] = useState('')

  useEffect(() => {
    // Load admin contact text once (cheap, cached on backend)
    apiGet('/api/config/public', null).then(
      (cfg) => setAdminContact(cfg?.admin_contact_text || ''),
      () => setAdminContact(''),
    )
  }, [])

  useEffect(() => {
    // Fetch doctor list only when doctor mode is active and we don't
    // have it yet. Errors are non-fatal — user can still try admin mode.
    if (mode !== 'doctor' || doctors.length > 0 || doctorsLoading) return
    setDoctorsLoading(true)
    apiGet('/api/doctors', null).then(
      (list) => {
        setDoctors(list)
        if (list.length > 0) setDoctorCode(list[0].doctor_code)
        setDoctorsLoading(false)
      },
      (err) => {
        setError(`โหลดรายชื่อแพทย์ล้มเหลว: ${err.message}`)
        setDoctorsLoading(false)
      },
    )
  }, [mode, doctors.length, doctorsLoading])

  if (user) {
    return (
      <Navigate
        to={user.mustChange ? '/change-password' : getRoleLanding(user.role)}
        replace
      />
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    let identifier = ''
    if (mode === 'doctor') identifier = doctorCode
    else if (mode === 'manager') identifier = managerUsername.trim()
    else if (mode === 'admin') identifier = adminUsername.trim()
    if (!identifier) {
      setError(mode === 'doctor' ? 'กรุณาเลือกแพทย์' : 'กรุณากรอกชื่อผู้ใช้')
      return
    }
    if (!password) {
      setError('กรุณากรอกรหัสผ่าน')
      return
    }

    setSubmitting(true)
    try {
      const resp = await apiPost(
        '/api/auth/login',
        { identifier, password, mode },
        null,
      )

      // Derive the display name client-side:
      // - Doctor: from the dropdown entry we already fetched
      // - Admin: fall back to the username (we don't have a real name)
      let name = resp.identifier
      if (mode === 'doctor') {
        const match = doctors.find((d) => d.doctor_code === resp.identifier)
        if (match) name = match.doctor_name
      }

      login({
        token: resp.token,
        role: resp.role,
        identifier: resp.identifier,
        name,
        must_change: resp.must_change,
      })

      if (resp.must_change) {
        navigate('/change-password', { replace: true })
      } else {
        navigate(getRoleLanding(resp.role), { replace: true })
      }
    } catch (err) {
      setError(err.message || 'เข้าสู่ระบบล้มเหลว')
    } finally {
      setSubmitting(false)
    }
  }

  const tabClasses = (active) =>
    `flex flex-1 cursor-pointer items-center justify-center gap-2 border-b-2 py-2.5 text-sm font-medium transition-colors duration-200 ${
      active
        ? 'border-primary text-primary'
        : 'border-transparent text-muted-foreground hover:text-foreground'
    }`

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-md border border-border bg-background p-8 shadow-md">
        {/* Logo + title */}
        <div className="mb-6 flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Stethoscope className="h-6 w-6" />
          </div>
          <div className="text-center">
            <h1 className="font-display text-2xl font-semibold text-foreground">
              CUSDC X-Ray System
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              ระบบติดตาม X-Ray และคำนวณค่าตอบแทน
            </p>
          </div>
        </div>

        {/* Mode tabs */}
        <div className="mb-6 flex border-b border-border">
          <button
            type="button"
            onClick={() => {
              setMode('doctor')
              setError('')
            }}
            className={tabClasses(mode === 'doctor')}
          >
            <Users className="h-4 w-4" />
            แพทย์
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('manager')
              setError('')
            }}
            className={tabClasses(mode === 'manager')}
          >
            <UserCog className="h-4 w-4" />
            ผู้จัดการ
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('admin')
              setError('')
            }}
            className={tabClasses(mode === 'admin')}
          >
            <ShieldCheck className="h-4 w-4" />
            ผู้ดูแลระบบ
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {mode === 'doctor' ? (
            <div>
              <label
                htmlFor="doctor-select"
                className="block text-sm font-medium text-foreground"
              >
                เลือกแพทย์
              </label>
              <div className="mt-1">
                <Combobox
                  id="doctor-select"
                  options={doctors.map((d) => ({
                    value: d.doctor_code,
                    label: d.doctor_name,
                  }))}
                  value={doctorCode}
                  onChange={setDoctorCode}
                  disabled={doctorsLoading || doctors.length === 0}
                  placeholder={
                    doctorsLoading
                      ? 'กำลังโหลด...'
                      : doctors.length === 0
                        ? 'ยังไม่มีแพทย์ที่เปิดใช้งาน'
                        : 'เลือกแพทย์'
                  }
                />
              </div>
            </div>
          ) : mode === 'manager' ? (
            <div>
              <label
                htmlFor="manager-username"
                className="block text-sm font-medium text-foreground"
              >
                ชื่อผู้ใช้
              </label>
              <input
                id="manager-username"
                type="text"
                required
                autoFocus
                value={managerUsername}
                onChange={(e) => setManagerUsername(e.target.value)}
                className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground transition-colors duration-200 placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          ) : (
            <div>
              <label
                htmlFor="admin-username"
                className="block text-sm font-medium text-foreground"
              >
                ชื่อผู้ใช้
              </label>
              <input
                id="admin-username"
                type="text"
                required
                autoFocus
                value={adminUsername}
                onChange={(e) => setAdminUsername(e.target.value)}
                className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground transition-colors duration-200 placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-foreground"
            >
              รหัสผ่าน
            </label>
            <div className="mt-1">
              <PasswordInput
                id="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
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
            {submitting ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
          </button>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => setShowForgot(true)}
              className="cursor-pointer text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              ลืมรหัสผ่าน?
            </button>
          </div>
        </form>
      </div>

      {/* Forgot-password modal */}
      {showForgot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => setShowForgot(false)}
        >
          <div
            className="w-full max-w-md rounded-md border border-border bg-background p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-semibold text-foreground">
              ลืมรหัสผ่าน?
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">
              {adminContact ||
                'โปรดติดต่อผู้ดูแลระบบเพื่อรีเซ็ตรหัสผ่าน'}
            </p>
            <button
              type="button"
              onClick={() => setShowForgot(false)}
              className="mt-5 w-full cursor-pointer rounded-md border border-border py-2 text-sm font-medium text-foreground transition-colors duration-200 hover:bg-muted"
            >
              ปิด
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
