// useCases — fetches a case list from the real API.
//
// kind ∈ { 'todo', 'verified', 'unmatched', 'all', 'unmatched_all' }.
// When the endpoint requires a doctor_code, pass it via opts. The hook
// refetches whenever kind, doctorCode, or the auth token changes. Call
// the returned `retry` to refetch on demand (e.g., error-state button).

import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { apiGet } from '../api/client'

const ENDPOINT = {
  todo: '/api/cases/todo',
  verified: '/api/cases/verified',
  unmatched: '/api/cases/unmatched',
  all: '/api/cases/all',
  unmatched_all: '/api/cases/unmatched/all',
}

const REQUIRES_DOCTOR_CODE = new Set(['todo', 'verified', 'unmatched'])

export function useCases(kind, { doctorCode } = {}) {
  const { token } = useAuth()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    const endpoint = ENDPOINT[kind]
    if (!endpoint) {
      setError(new Error(`Unknown case kind: ${kind}`))
      setLoading(false)
      return
    }
    if (REQUIRES_DOCTOR_CODE.has(kind) && !doctorCode) {
      // No doctor to query for — treat as empty rather than error.
      setData([])
      setLoading(false)
      setError(null)
      return
    }

    let cancelled = false
    const url = REQUIRES_DOCTOR_CODE.has(kind)
      ? `${endpoint}?doctor_code=${encodeURIComponent(doctorCode)}`
      : endpoint

    setLoading(true)
    setError(null)

    apiGet(url, token).then(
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
  }, [kind, doctorCode, token, nonce])

  const retry = () => setNonce((n) => n + 1)

  return { data, loading, error, retry }
}
