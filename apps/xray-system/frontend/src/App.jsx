import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { PaymentProvider } from './context/PaymentContext'
import AppLayout from './components/AppLayout'
import LoginPage from './pages/LoginPage'
import ChangePasswordPage from './pages/ChangePasswordPage'
import { DoctorTodo, DoctorVerified, DoctorUnmatched } from './pages/DoctorPage'
import { CoordinatorCases, CoordinatorUnmatched } from './pages/CoordinatorPage'
import { FinancePayroll, FinanceHistory } from './pages/FinancePage'
import { getRoleLanding } from './utils/routes'

function IndexRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.mustChange) return <Navigate to="/change-password" replace />
  return <Navigate to={getRoleLanding(user.role)} replace />
}

export default function App() {
  return (
    <AuthProvider>
      <PaymentProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/change-password" element={<ChangePasswordPage />} />
            <Route element={<AppLayout />}>
              <Route index element={<IndexRedirect />} />
              <Route path="/doctor/todo" element={<DoctorTodo />} />
              <Route path="/doctor/verified" element={<DoctorVerified />} />
              <Route path="/doctor/unmatched" element={<DoctorUnmatched />} />
              <Route path="/coordinator/cases" element={<CoordinatorCases />} />
              <Route path="/coordinator/unmatched" element={<CoordinatorUnmatched />} />
              <Route path="/finance/payroll" element={<FinancePayroll />} />
              {/* Finance All Cases and Unmatched reuse the Coordinator
                  components directly — same data, same view, no
                  divergence needed (Task 7 Q4 (a)). */}
              <Route path="/finance/cases" element={<CoordinatorCases />} />
              <Route path="/finance/unmatched" element={<CoordinatorUnmatched />} />
              <Route path="/finance/history" element={<FinanceHistory />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </PaymentProvider>
    </AuthProvider>
  )
}
