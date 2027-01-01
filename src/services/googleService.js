import { db } from '../database/db.js'

export const setting = async (key) => (await db.settings.get(key))?.value?.trim() ?? ''

const loadScript = () => new Promise((ok, fail) => {
  if (window.google?.accounts) return ok()
  const s = document.createElement('script')
  s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok
  s.onerror = () => { s.remove(); fail(new Error('Could not load Google sign-in. Check your internet.')) }
  document.head.append(s)
})
export const savedToken = () => { const t = JSON.parse(sessionStorage.getItem('gtoken') || 'null'); return t && t.until > Date.now() ? t.value : '' }

// The client ID is public. The short-lived token stays in this browser tab only.
export async function signIn() {
  const clientId = await setting('googleClientId')
  if (!clientId) throw new Error('Add the Google Client ID in Settings')
  await loadScript()
  return new Promise((ok, fail) => window.google.accounts.oauth2.initTokenClient({
    client_id: clientId, scope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
    callback: (r) => {
      if (!r.access_token) return fail(new Error('Google sign-in failed'))
      sessionStorage.setItem('gtoken', JSON.stringify({ value: r.access_token, until: Date.now() + (r.expires_in - 60) * 1000 }))
      ok(r.access_token)
    },
    error_callback: () => fail(new Error('Sign-in window was closed or blocked. Tap Refresh again.')),
  }).requestAccessToken())
}

export async function fetchResponses(token) {
  const sheet = await setting('sheetId')
  if (!sheet) throw new Error('Add the Spreadsheet ID in Settings')
  let added = 0
  for (const type of ['Owner', 'Tenant']) {
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheet)}/values/${type}Import!A2:C`, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) { if (res.status === 401) sessionStorage.removeItem('gtoken'); throw new Error(`Google Sheets error ${res.status}. Check the ID and account.`) }
    for (const [id, submittedAt, json] of (await res.json()).values ?? []) {
      const key = `${type}:${id}`
      if (await db.imports.get(key)) continue // already pending or processed
      let data
      try { data = JSON.parse(json) } catch { continue }
      await db.imports.add({ key, type, data, submittedAt, status: 'Pending' }); added++
    }
  }
  return added
}
