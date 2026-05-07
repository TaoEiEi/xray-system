import { createContext, useContext, useState } from 'react'

// Real-auth AuthContext (Task 12). Stores the JWT + user info in
// localStorage. The JWT's exp claim is checked on mount; expired tokens
// are dropped so the app behaves as if the user were logged out.
//
// Phase 2 update note: the Phase 1 mock-role pattern (`MOCK_USERS`,
// role-switching banner) is retired. Roles come from the JWT claims
// issued by /api/auth/login.

const AuthContext = createContext(null)
const STORAGE_KEY = 'cusdc-xray-auth-v2'

function decodeJwtPayload(token) {
  try {
    const [, payloadB64] = token.split('.')
    const json = atob(payloadB64.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(decodeURIComponent(escape(json)))
  } catch {
    return null
  }
}

function isTokenValid(token) {
  const payload = decodeJwtPayload(token)
  if (!payload || !payload.exp) return false
  return payload.exp * 1000 > Date.now()
}

function readStored() {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (!parsed.token || !isTokenValid(parsed.token)) return null
    return parsed
  } catch {
    return null
  }
}

function writeStored(next) {
  if (next === null) localStorage.removeItem(STORAGE_KEY)
  else localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStored)

  const login = ({ token, role, identifier, name, doctor_xray_code, must_change }) => {
    const next = { token, role, identifier, name, doctor_xray_code: doctor_xray_code ?? null, must_change: !!must_change }
    writeStored(next)
    setAuth(next)
  }

  const updateToken = (token, must_change) => {
    setAuth((prev) => {
      if (!prev) return prev
      const next = { ...prev, token, must_change: !!must_change }
      writeStored(next)
      return next
    })
  }

  const logout = () => {
    writeStored(null)
    setAuth(null)
  }

  // Derived user shape used by Sidebar/routes — keeps the older field
  // names to minimize churn in Task 11 components.
  const user = auth
    ? {
        identifier: auth.identifier,
        role: auth.role,
        name: auth.name || auth.identifier,
        doctor_code: auth.doctor_xray_code ?? null,
        mustChange: auth.must_change,
      }
    : null

  const value = { user, token: auth?.token ?? null, login, updateToken, logout }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (ctx === null) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
