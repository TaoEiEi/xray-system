import { createContext, useContext, useState } from 'react'
import { MOCK_USERS } from '../mocks/users'

// AuthContext mirrors the API surface defined in cusdc-xray-spec-v1.md
// (`{ user, login, logout }`) so that Phase 2 can replace the internals
// with the real /api/auth/login flow without changing any consumer code.
//
// Phase 1 demo behavior: `login(roleName)` swaps to one of the three
// hardcoded MOCK_USERS records and persists the choice to localStorage so
// the demo role survives a page refresh. Default on first load is `doctor`
// per Q4 of Task 4 shaping.

const AuthContext = createContext(null)
const STORAGE_KEY = 'cusdc-xray-demo-role'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const savedRole = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null
    if (savedRole && MOCK_USERS[savedRole]) return MOCK_USERS[savedRole]
    return MOCK_USERS.doctor
  })

  const login = (roleName) => {
    const next = MOCK_USERS[roleName]
    if (!next) return
    localStorage.setItem(STORAGE_KEY, roleName)
    setUser(next)
  }

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY)
    setUser(null)
  }

  // Phase 2 MVP: any bearer token is accepted by the API. A static
  // "demo" token piggybacks on the existing mock login so API calls
  // authenticate. Phase 3 replaces this with a real JWT from
  // /api/auth/login.
  const token = user ? 'demo' : null

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (ctx === null) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
