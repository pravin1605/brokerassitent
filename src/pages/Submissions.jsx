import { useState } from 'react'
import { db } from '../database/db.js'
import { api, review } from '../services/formService.js'

export default function Submissions() {
  const [items, setItems] = useState([])
  const [note, setNote] = useState('')
  const load = () => api().then((d) => { setItems(d.items); setNote(d.items.length ? '' : 'No submissions.') }, (e) => setNote(e.message))
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold">Form submissions</h1>
      <input type="password" placeholder="Broker key (saved on this phone)" className="w-full rounded border bg-white p-3"
        onChange={(e) => db.settings.put({ key: 'brokerKey', value: e.target.value })} />
      <button onClick={load} className="rounded bg-brand px-5 py-3 text-white">Check for submissions</button>
      <p>{note}</p>
      {items.map((i) => (
        <article key={i.token} className="rounded-lg bg-white p-3">
          <strong>{i.status}</strong>
          {Object.entries(JSON.parse(i.data)).map(([k, v]) => v && <p key={k}>{k}: {v}</p>)}
          {i.status === 'Pending' && [true, false].map((ok) => (
            <button key={String(ok)} className="mr-5 text-brand" onClick={() => review(i, ok).then(load, (e) => alert(e.message))}>{ok ? 'Approve' : 'Reject'}</button>))}
        </article>
      ))}
    </section>
  )
}
