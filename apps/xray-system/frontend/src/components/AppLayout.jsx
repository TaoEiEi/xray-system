import { Outlet } from 'react-router-dom'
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
// Phase 2 will likely keep this shell but drop DemoRoleBanner.

export default function AppLayout() {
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
