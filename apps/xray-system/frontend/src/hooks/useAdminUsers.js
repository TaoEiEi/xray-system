// useAdminUsers — fetches GET /api/admin/users. Admin-only; a non-admin
// caller will see the hook error with 403. refetch() is exposed so
// after Create / Reset the page can re-pull the list.

import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { apiGet } from '../api/client'

export function useAdminUsers() {
  const { token } = useAuth()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    apiGet('/api/admin/users', token).then(
      (res) => {
        if (!cancelled) {
          setData(Array.isArray(res) ? res : [])
          setLoading(false)
        }
      },
      (err) => {
        if (!cancelled) {
          setError(err)
          setLoading(false)
        }
      },
    )
    return () => {
      cancelled = true
    }
  }, [token, nonce])

  const refetch = () => setNonce((n) => n + 1)

  return { data, loading, error, refetch }
}
