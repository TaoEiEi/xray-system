import { Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Sidebar from './Sidebar'
import DemoRoleBanner from './DemoRoleBanner'

// Outer layout shell used as a layout route in App.jsx. Composes:
//   ┌─────────────────────────────────────┐
//   │ DemoRoleBanner (full-width, h-12)   │
//   ├──────────┬──────────────────────────┤
//   │ Sidebar  │ <Outlet /> (page content)│
//   │  (w-64)  │                          │
//   └──────────┴──────────────────────────┘
//
// Task 5 added a soft auth guard: if `user === null` (e.g., after a
// sidebar logout), redirect to /login. The default AuthContext user
// is still `doctor` per Q2 (b), so first-visit users see the dashboard
// immediately — the guard only fires after an explicit logout.
//
// Phase 2 will likely keep this shell but drop DemoRoleBanner.

export default function AppLayout() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <DemoRoleBanner />
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
