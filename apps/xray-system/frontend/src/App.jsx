import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import AppLayout from './components/AppLayout'
import LoginPage from './pages/LoginPage'
import { DoctorTodo, DoctorVerified, DoctorUnmatched } from './pages/DoctorPage'
import { CoordinatorCases, CoordinatorUnmatched } from './pages/CoordinatorPage'
import { getRoleLanding } from './utils/routes'

function IndexRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={getRoleLanding(user.role)} replace />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<AppLayout />}>
            <Route index element={<IndexRedirect />} />
            <Route path="/doctor/todo" element={<DoctorTodo />} />
            <Route path="/doctor/verified" element={<DoctorVerified />} />
            <Route path="/doctor/unmatched" element={<DoctorUnmatched />} />
            <Route path="/coordinator/cases" element={<CoordinatorCases />} />
            <Route path="/coordinator/unmatched" element={<CoordinatorUnmatched />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
