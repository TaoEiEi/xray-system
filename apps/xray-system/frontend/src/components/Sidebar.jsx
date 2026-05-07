import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  Stethoscope,
  ListTodo,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  ClipboardList,
  History,
  LogOut,
  Users,
  KeyRound,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { roleLabel } from '../utils/labels'

// Role-aware navigation.
//
// Three live roles as of Task 16: doctor / manager / admin. Manager
// sees the clinical+finance overview but not /admin/users; admin sees
// everything including /admin/users. Legacy coordinator + finance keys
// alias to manager's nav for defense against any lingering references.

const OVERVIEW_NAV = [
  { to: '/coordinator/cases', label: 'ทุกเคส', Icon: ClipboardList },
  { to: '/coordinator/unmatched', label: 'ไม่ตรงกัน', Icon: AlertTriangle },
  { to: '/finance/payroll', label: 'เงินเดือนแพทย์', Icon: Wallet },
  { to: '/finance/history', label: 'ประวัติการจ่าย', Icon: History },
]

const ADMIN_NAV = [
  { to: '/admin/users', label: 'จัดการผู้ใช้', Icon: Users },
  ...OVERVIEW_NAV,
]

const NAV_BY_ROLE = {
  doctor: [
    { to: '/doctor/todo', label: 'งานที่รอ', Icon: ListTodo },
    { to: '/doctor/verified', label: 'ตรวจแล้ว', Icon: CheckCircle2 },
    { to: '/doctor/unmatched', label: 'ไม่ตรงกัน', Icon: AlertTriangle },
  ],
  manager: OVERVIEW_NAV,
  admin: ADMIN_NAV,
  coordinator: OVERVIEW_NAV,
  finance: OVERVIEW_NAV,
}

const STORAGE_KEY = 'cusdc.sidebar.collapsed'

export default function Sidebar() {
  const { user, logout } = useAuth()
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1'
    } catch {
      return false
    }
  })

  if (!user) return null

  const navItems = NAV_BY_ROLE[user.role] ?? []

  const toggle = () => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem(STORAGE_KEY, next ? '1' : '0')
      } catch {
        // localStorage unavailable (private mode / quota) — collapse
        // still works for the session, it just won't persist.
      }
      return next
    })
  }

  return (
    <aside
      className={`flex h-screen flex-col overflow-y-auto border-r border-border bg-muted transition-[width] duration-200 ease-out ${
        collapsed ? 'w-20 px-3 py-6' : 'w-64 p-6'
      }`}
    >
      {/* Header: logo + collapse toggle.
          Expanded  → logo left, toggle right (same row).
          Collapsed → logo top, toggle below — both centered. */}
      <div
        className={`mb-8 flex ${
          collapsed
            ? 'flex-col items-center gap-3'
            : 'items-center justify-between gap-3'
        }`}
      >
        <div className={`flex items-center gap-3 ${collapsed ? '' : 'min-w-0'}`}>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Stethoscope className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-semibold text-foreground">
                CUSDC X-Ray
              </h2>
              <p className="truncate text-xs text-muted-foreground">
                Tracking &amp; Payroll
              </p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? 'ขยายเมนู' : 'ย่อเมนู'}
          title={collapsed ? 'ขยายเมนู' : 'ย่อเมนู'}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition-colors duration-200 hover:bg-primary hover:text-primary-foreground"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              `flex cursor-pointer items-center gap-3 rounded-md text-sm font-medium transition-colors duration-200 ${
                collapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2'
              } ${
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-primary/5 hover:text-foreground'
              }`
            }
          >
            <item.Icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User card */}
      {collapsed ? (
        <div className="mt-auto flex flex-col items-center gap-2">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
            title={`${user.name} · ${roleLabel(user.role)}`}
          >
            {(user.name || user.identifier || '?').slice(0, 1).toUpperCase()}
          </div>
          <Link
            to="/change-password"
            title="เปลี่ยนรหัสผ่าน"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-border text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground"
          >
            <KeyRound className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={logout}
            title="ออกจากระบบ"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-border text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="mt-auto rounded-md border border-border bg-background p-4">
          <p className="font-display text-sm font-semibold text-foreground">
            {user.name}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{user.identifier}</p>
          <span className="mt-2 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
            {roleLabel(user.role)}
          </span>
          <Link
            to="/change-password"
            className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground"
          >
            <KeyRound className="h-3.5 w-3.5" />
            เปลี่ยนรหัสผ่าน
          </Link>
          <button
            type="button"
            onClick={logout}
            className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground"
          >
            <LogOut className="h-3.5 w-3.5" />
            ออกจากระบบ
          </button>
        </div>
      )}
    </aside>
  )
}
