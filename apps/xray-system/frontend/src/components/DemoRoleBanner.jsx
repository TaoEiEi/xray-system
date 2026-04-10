import { AlertTriangle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getRoleLanding } from '../utils/routes'

// Phase-1-only demo affordance — full-width amber banner pinned to the top
// of every page so executives can switch perspectives mid-presentation
// without re-logging-in. This component does not exist in Phase 2; the
// real /api/auth/login flow replaces it.
//
// Task 6 addition (Q3 (a)): clicking a role pill now also navigates to
// the target role's landing page, so the sidebar and main content
// update together instead of the user having to click a sidebar link
// after switching roles.

const ROLES = [
  { key: 'doctor', label: 'Doctor' },
  { key: 'coordinator', label: 'Coordinator' },
  { key: 'finance', label: 'Finance' },
]

export default function DemoRoleBanner() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const currentRole = user?.role

  const handleSwitch = (roleName) => {
    login(roleName)
    navigate(getRoleLanding(roleName))
  }

  return (
    <div className="flex h-12 items-center justify-between bg-cta px-6 text-cta-foreground">
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4" />
        <span className="text-sm font-semibold">DEMO MODE — Phase 1 Executive Preview</span>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs font-medium uppercase tracking-wide opacity-80">Switch role:</span>
        <div className="flex gap-1">
          {ROLES.map(({ key, label }) => {
            const active = currentRole === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSwitch(key)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cta-foreground ${
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-cta-foreground/10 hover:bg-cta-foreground/20'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
