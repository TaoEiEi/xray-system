import { Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Sidebar from './Sidebar'

// Outer layout shell used as a layout route in App.jsx. Composes:
//   ┌──────────┬──────────────────────────┐
//   │ Sidebar  │ <Outlet /> (page content)│
//   │  (w-64)  │                          │
//   └──────────┴──────────────────────────┘
//
// Task 5 added a soft auth guard: redirect to /login when user is null
// (after logout or invalid/expired JWT). Task 12 adds a forced-password-
// change guard — if the user must change their password, redirect to
// /change-password unless they're already there.
//
// Task 12 removed the Phase 1 DemoRoleBanner: once real auth is in
// place, "switch role via click" is exactly the attack surface we closed.

export default function AppLayout() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.mustChange) return <Navigate to="/change-password" replace />

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
