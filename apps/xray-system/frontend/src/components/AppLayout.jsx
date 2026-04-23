import { Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Sidebar from './Sidebar'

// Outer layout shell. Sidebar is always visible; main content scrolls
// independently. Before Task 15 the whole page scrolled, which meant
// "ออกจากระบบ" and "เปลี่ยนรหัสผ่าน" were buried under long case lists.
//
// Fixed-height root + overflow-hidden ensures the body never scrolls;
// only <main> does. The sidebar's own column is scrollable too, so a
// future growth in nav items won't break the layout either.
//
// Auth guards (Task 5 + Task 12): redirect null user → /login, and
// redirect must_change user → /change-password.

export default function AppLayout() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.mustChange) return <Navigate to="/change-password" replace />

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-8">
        <Outlet />
      </main>
    </div>
  )
}
