// Fetch wrapper for the CUSDC X-Ray API.
//
// Reads the base URL from VITE_API_BASE_URL at build time. Reads the
// bearer token from localStorage (written by AuthContext) so network
// callers don't have to plumb it through. Errors surface the API's
// `detail` field verbatim so UI error states show the real cause.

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

function authHeaders(overrideToken) {
  // overrideToken precedence: null skips auth, undefined falls back to
  // stored token, a non-empty string wins.
  const token = overrideToken === undefined ? storedToken() : overrideToken
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function readError(resp) {
  let detail = resp.statusText
  try {
    const body = await resp.json()
    if (body && body.detail) detail = body.detail
  } catch {
    // non-JSON body — keep statusText
  }
  return new Error(`API ${resp.status}: ${detail}`)
}

export async function apiGet(path, overrideToken) {
  const resp = await fetch(BASE_URL + path, {
    headers: { ...authHeaders(overrideToken) },
  })
  if (!resp.ok) throw await readError(resp)
  return resp.json()
}

export async function apiPost(path, body, overrideToken) {
  const resp = await fetch(BASE_URL + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(overrideToken),
    },
    body: JSON.stringify(body ?? {}),
  })
  if (!resp.ok) throw await readError(resp)
  // 201 Created + similar — handle empty responses gracefully.
  const text = await resp.text()
  return text ? JSON.parse(text) : null
}

export async function apiPatch(path, body) {
  const resp = await fetch(BASE_URL + path, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(body ?? {}),
  })
  if (!resp.ok) throw await readError(resp)
  const text = await resp.text()
  return text ? JSON.parse(text) : null
}

export async function apiDelete(path) {
  const resp = await fetch(BASE_URL + path, {
    method: 'DELETE',
    headers: { ...authHeaders() },
  })
  if (!resp.ok) throw await readError(resp)
  const text = await resp.text()
  return text ? JSON.parse(text) : null
}
