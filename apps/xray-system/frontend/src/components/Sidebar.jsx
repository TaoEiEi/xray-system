import { NavLink } from 'react-router-dom'
import {
  Stethoscope,
  ListTodo,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  ClipboardList,
  History,
  LogOut,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

// Role-aware navigation. Each role sees a different set of links matching
// the spec's screen breakdown:
//   - doctor:      To-Do (A+S) / Verified / Unmatched
//   - coordinator: All Cases / Unmatched
//   - finance:     Payroll / All Cases / Unmatched / Payment History
//
// Routes link to the eventual Tasks 5–8 destinations and currently render
// nothing — clicking them in Task 4 produces an empty <main> below the
// route which is the expected smoke-test outcome.
const NAV_BY_ROLE = {
  doctor: [
    { to: '/doctor/todo', label: 'งานที่รอ', Icon: ListTodo },
    { to: '/doctor/verified', label: 'ตรวจแล้ว', Icon: CheckCircle2 },
    { to: '/doctor/unmatched', label: 'ไม่ตรงกัน', Icon: AlertTriangle },
  ],
  coordinator: [
    { to: '/coordinator/cases', label: 'ทุกเคส', Icon: ClipboardList },
    { to: '/coordinator/unmatched', label: 'ไม่ตรงกัน', Icon: AlertTriangle },
  ],
  finance: [
    { to: '/finance/payroll', label: 'เงินเดือนแพทย์', Icon: Wallet },
    { to: '/finance/cases', label: 'ทุกเคส', Icon: ClipboardList },
    { to: '/finance/unmatched', label: 'ไม่ตรงกัน', Icon: AlertTriangle },
    { to: '/finance/history', label: 'ประวัติการจ่าย', Icon: History },
  ],
}

export default function Sidebar() {
  const { user, logout } = useAuth()
  if (!user) return null

  const navItems = NAV_BY_ROLE[user.role] ?? []

  return (
    <aside className="flex w-64 flex-col border-r border-border bg-muted p-6">
      {/* Logo */}
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Stethoscope className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">CUSDC X-Ray</h2>
          <p className="text-xs text-muted-foreground">Tracking &amp; Payroll</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-200 ${
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-primary/5 hover:text-foreground'
              }`
            }
          >
            <item.Icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* User card */}
      <div className="mt-auto rounded-md border border-border bg-background p-4">
        <p className="font-display text-sm font-semibold text-foreground">{user.name}</p>
        <p className="mt-1 text-xs text-muted-foreground">{user.email}</p>
        <span className="mt-2 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary capitalize">
          {user.role}
        </span>
        <button
          type="button"
          onClick={logout}
          className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground"
        >
          <LogOut className="h-3.5 w-3.5" />
          ออกจากระบบ
        </button>
      </div>
    </aside>
  )
}
