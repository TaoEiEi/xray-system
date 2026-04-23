// useBillingMonths — fetches distinct billing_months from the App DB.
//
// For doctors, backend returns only months they have paid cases in.
// For managers/admins, all months with batches. This scales to any
// future date (no rolling-window breakage) because it reflects real
// data, not a static range.

import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { apiGet } from '../api/client'

export function useBillingMonths() {
  const { token } = useAuth()
  const [months, setMonths] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!token) return
    let cancelled = false
    setLoading(true)
    setError(null)
    apiGet('/api/payment/months', token).then(
      (res) => {
        if (!cancelled) {
          setMonths(Array.isArray(res) ? res : [])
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
  }, [token])

  return { months, loading, error }
}
