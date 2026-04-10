import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import AppLayout from './components/AppLayout'
import { CASES, TODAY } from './mocks/cases'

function Placeholder() {
  const { user } = useAuth()
  const firstThaiCase = CASES.find((c) => /[\u0E00-\u0E7F]/.test(c.patient_name))

  return (
    <section className="space-y-4">
      <h1 className="font-display text-3xl font-semibold text-primary">
        CUSDC X-Ray System — Phase 1 Foundation Smoke Test
      </h1>
      <div className="space-y-2 text-muted-foreground">
        <p>
          Today: <span className="font-semibold text-foreground">{TODAY}</span>
        </p>
        <p>
          Current role:{' '}
          <span className="font-semibold capitalize text-foreground">{user?.role ?? '—'}</span>
          {user && <span> ({user.name})</span>}
        </p>
        <p>
          Doctor code:{' '}
          <span className="font-semibold text-foreground">{user?.doctor_code ?? '—'}</span>
        </p>
        <p>
          Loaded <span className="font-semibold text-foreground">{CASES.length}</span> mock cases.
          First Thai-name case:{' '}
          <span className="font-semibold text-foreground">{firstThaiCase?.patient_name}</span> (
          {firstThaiCase?.hn})
        </p>
      </div>
      <p className="text-sm text-muted-foreground">
        Click the role buttons in the demo banner to verify the sidebar nav updates and the
        current-role display changes. Refresh the page to verify localStorage persistence.
      </p>
    </section>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Placeholder />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
