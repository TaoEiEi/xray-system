// usePaymentHistory — fetches all executed batches newest first.
// Refetches on mount + whenever retry() is called.

import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { apiGet } from '../api/client'

export function usePaymentHistory() {
  const { token } = useAuth()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    apiGet('/api/payment/history', token).then(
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

  const retry = () => setNonce((n) => n + 1)

  return { data, loading, error, retry }
}
