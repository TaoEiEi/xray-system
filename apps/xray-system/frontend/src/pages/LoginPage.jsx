import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Stethoscope } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { MOCK_USERS } from '../mocks/users'
import { getRoleLanding } from '../utils/routes'

// Phase 1 Login screen. Uses a soft-gatekeeper pattern (Q2 resolution):
// the AuthContext default user is still `doctor` so the dashboard loads
// instantly on first visit, but logging out via the sidebar clears the
// user and AppLayout redirects here. Form validation is email-only
// (Q5 (b)): any of the 3 test-account emails works with any password.
//
// Phase 2 will replace the onSubmit handler with a real POST to
// /api/auth/login and process the JWT response via AuthContext.

const DEMO_EMAILS = Object.values(MOCK_USERS).map((u) => u.email)

function getRoleByEmail(email) {
  for (const [role, u] of Object.entries(MOCK_USERS)) {
    if (u.email === email) return role
  }
  return null
}

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  if (user) return <Navigate to={getRoleLanding(user.role)} replace />

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    const role = getRoleByEmail(email.trim().toLowerCase())
    if (!role) {
      setError('อีเมลไม่ถูกต้อง — โปรดใช้บัญชีทดสอบด้านล่าง')
      return
    }
    // Any password works (Q5 (b)) — `password` state is read solely to
    // keep the input controlled; the value is not validated against
    // anything until Phase 2 replaces this with a real backend call.
    void password
    login(role)
    navigate(getRoleLanding(role), { replace: true })
  }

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

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-foreground">
              อีเมล
            </label>
            <input
              id="email"
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground transition-colors duration-200 placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="your.name@chula.ac.th"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-foreground">
              รหัสผ่าน
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground transition-colors duration-200 placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="••••••••"
            />
          </div>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="w-full cursor-pointer rounded-md bg-primary py-2.5 font-semibold text-primary-foreground transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            เข้าสู่ระบบ
          </button>
        </form>

        {/* Demo hint block (Q6 (a)) */}
        <div className="mt-6 rounded-md bg-muted p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            บัญชีทดสอบ
          </p>
          <ul className="space-y-1 text-xs text-muted-foreground">
            {DEMO_EMAILS.map((demoEmail) => (
              <li key={demoEmail}>
                <code className="rounded bg-background px-1.5 py-0.5 text-foreground">
                  {demoEmail}
                </code>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">(รหัสผ่านใดก็ได้)</p>
        </div>
      </div>
    </main>
  )
}
