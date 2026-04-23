// Task 16 — CSV export button for manager/admin.
// Downloads via fetch+blob so the Authorization header flows correctly;
// plain <a href> can't attach custom headers.

import { useState } from 'react'
import { Download } from 'lucide-react'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
const AUTH_STORAGE_KEY = 'cusdc-xray-auth-v2'

function storedToken() {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw).token || null
  } catch {
    return null
  }
}

function filenameFromDisposition(header, fallback) {
  if (!header) return fallback
  const match = header.match(/filename="([^"]+)"/)
  return match ? match[1] : fallback
}

export default function ExportButton({ path, label = 'บันทึกเป็น CSV' }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const handleClick = async () => {
    setBusy(true)
    setErr('')
    try {
      const token = storedToken()
      const resp = await fetch(BASE_URL + path, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (!resp.ok) {
        let detail = resp.statusText
        try {
          const body = await resp.json()
          detail = body?.detail || detail
        } catch {
          // non-JSON body
        }
        throw new Error(`${resp.status}: ${detail}`)
      }
      const blob = await resp.blob()
      const filename = filenameFromDisposition(
        resp.headers.get('content-disposition'),
        `export-${new Date().toISOString().slice(0, 10)}.csv`,
      )
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (e) {
      setErr(e.message || 'บันทึกล้มเหลว')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors duration-200 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Download className="h-3.5 w-3.5" />
        {busy ? 'กำลังบันทึก...' : label}
      </button>
      {err && <span className="text-xs text-destructive">{err}</span>}
    </div>
  )
}
