import { money, date } from '../utils/format.js'
import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../database/db.js'
import { addActivity } from '../services/messageService.js'
import { createFormLink } from '../services/formService.js'

export default function Profile() {
  const id = Number(useParams().id)
  const [link, setLink] = useState('')
  const d = useLiveQuery(async () => {
    const of = (t) => db[t].where('customerId').equals(id).toArray()
    return { c: await db.customers.get(id), req: await of('requirements'), old: await of('requirementHistory'), f: await of('followUps'), l: await of('leads'), v: await of('appointments'), a: await of('activities'), p: await db.properties.toArray(), deals: await of('deals') }
  }, [id])
  if (!d?.c) return <p>Loading or not found.</p>
  const line = (r) => `${r.bhk || '-'} BHK ${r.transactionType}, ${r.location}, up to ${money(r.maxBudget)}`
  const list = (title, items) => (<div className="mt-4"><h2 className="font-bold">{title}</h2>{items.length ? items.map((t, i) => <p key={i}>{t}</p>) : <p>None yet.</p>}</div>)
  const message = `Hello ${d.c.name}, please fill in your property requirements: ${link}`

  return (
    <section>
      <h1 className="text-2xl font-bold">{d.c.name}</h1><p>{d.c.mobile} · {d.c.type}</p>
      <button className="mt-3 rounded bg-brand px-5 py-3 text-white" onClick={() => createFormLink(id).then(setLink, (e) => alert(e.message))}>Create form link</button>
      {link && <a className="ml-4 underline" target="_blank" rel="noreferrer" href={`https://wa.me/91${d.c.mobile}?text=${encodeURIComponent(message)}`}>Send on WhatsApp</a>}
      {list('Current requirements', d.req.map(line))}
      {list('Previous requirements', d.old.map((h) => `${line(h.old)} (changed ${date(h.changedAt)}) ${h.reason}`))}
      {list('Follow-ups', d.f.map((f) => `${date(f.dueAt, true)}: ${f.reason} (${f.status})`))}
      {list('Site visits', d.v.map((v) => `${date(v.startsAt, true)}: ${d.p.find((p) => p.id === v.propertyId)?.title ?? ''} (${v.status}) ${v.feedback ?? ''}`))}
      <button className="mt-4 text-brand underline" onClick={() => { const text = prompt('Call or communication note'); if (text?.trim()) addActivity(id, text.trim()) }}>Add note</button>
      {list('History', d.a.reverse().map((a) => `${a.createdAt ? date(a.createdAt, true) + ': ' : ''}${a.text}`))}
      <Link className="mt-3 block underline" to={`/customers/${id}/documents`}>Documents and ID details</Link>
      {list('Properties owned', d.p.filter((p) => p.ownerId === id).map((p) => `${p.title}, ${p.location} (${p.status})`))}
      {list('Shared properties', d.p.filter((p) => d.a.some((a) => a.propertyIds?.includes(p.id))).map((p) => `${p.title}, ${p.location}`))}
      {list('Deals', d.deals.map((x) => `${x.dealType}: ${money(x.amount)} (${x.status})`))}
      {list('Leads', d.l.map((l) => `${l.source}: ${l.status}`))}
    </section>
  )
}
