// Fetch wrapper for the CUSDC X-Ray API.
//
// Reads the base URL from VITE_API_BASE_URL at build time. Adds the
// Authorization: Bearer header when a token is passed. Errors surface
// the API's `detail` field verbatim so UI error states show the real
// cause, not a generic "something went wrong".

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

export async function apiGet(path, token) {
  const headers = {}
  if (token) headers['Authorization'] = `Bearer ${token}`

  const resp = await fetch(BASE_URL + path, { headers })

  if (!resp.ok) {
    let detail = resp.statusText
    try {
      const body = await resp.json()
      if (body && body.detail) detail = body.detail
    } catch {
      // non-JSON body — keep statusText
    }
    throw new Error(`API ${resp.status}: ${detail}`)
  }

  return resp.json()
}
