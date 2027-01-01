import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../database/db.js'
import { signIn, savedToken, fetchResponses, setting } from '../services/googleService.js'
import { approve, reject } from '../services/importService.js'
import { date } from '../utils/format.js'

export default function Pending() {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const items = useLiveQuery(() => db.imports.where('status').equals('Pending').toArray(), []) ?? []

  async function refresh(token) {
    setBusy(true)
    try { setNote(`${await fetchResponses(token || await signIn())} new submission(s).`) } catch (e) { setNote(e.message) }
    setBusy(false)
  }
  // Fetch on opening only if already signed in; a sign-in popup needs a tap.
  useEffect(() => { if (savedToken() && navigator.onLine) refresh(savedToken()) }, [])

  async function share(type) {
    const link = await setting(type + 'Form')
    if (!link) return alert(`Add the ${type} form link in Settings`)
    window.open(`https://wa.me/?text=${encodeURIComponent(`Hello, please fill in this ${type.toLowerCase()} details form: ${link}`)}`, '_blank')
  }
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold">Pending submissions</h1>
      <div className="flex flex-wrap gap-3">
        <button className="btn bg-brand" onClick={() => share('owner')}>Share owner form</button>
        <button className="btn bg-brand" onClick={() => share('tenant')}>Share tenant form</button>
      </div>
      <button disabled={busy} className="card px-5 py-3" onClick={() => refresh(savedToken())}>{busy ? 'Checking…' : 'Refresh from Google'}</button>
      <p>{note}</p>
      {!items.length && <p>Nothing waiting for approval.</p>}
      {items.map((i) => (
        <article key={i.key} className="bg-white p-3">
          <strong>{i.type}: {i.data.name}</strong><p className="text-sm">{date(i.submittedAt, true)}</p>
          {Object.entries(i.data).map(([k, v]) => v && <p key={k} className="break-all text-sm">{k}: {String(v)}</p>)}
          <div className="mt-2 flex gap-5 text-brand">
            <button onClick={() => approve(i).catch((e) => alert(`Not saved, still pending. ${e.message}`))}>Approve</button>
            <button onClick={() => confirm('Reject this submission?') && reject(i)}>Reject</button>
          </div>
        </article>
      ))}
    </section>
  )
}
