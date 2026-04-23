// usePaymentPreview — fetches the unpaid-verified payroll preview.
//
// billing_month is an admin-chosen label, not a query filter: the
// backend always returns the full unpaid verified set. The hook fires
// when the component mounts and whenever `refetch()` is called (used
// after a successful execute to clear the list).

import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { apiGet } from '../api/client'

export function usePaymentPreview(billingMonth) {
  const { token } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    if (!billingMonth) {
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)

    const url = `/api/payment/preview?billing_month=${encodeURIComponent(
      billingMonth,
    )}`
    apiGet(url, token).then(
      (res) => {
        if (!cancelled) {
          setData(res)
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
  }, [billingMonth, token, nonce])

  const refetch = () => setNonce((n) => n + 1)

  return { data, loading, error, refetch }
}
