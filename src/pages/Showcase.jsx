import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../database/db.js'
import Photos from '../components/common/Photos.jsx'
import { money } from '../utils/format.js'

export default function Showcase() {
  const [type, setType] = useState('All')
  const d = useLiveQuery(async () => ({ props: await db.properties.where('status').equals('Available').toArray(), files: await db.files.toArray(), owners: await db.customers.toArray() }), [])
  if (!d) return <p>Loading…</p>
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold">Showcase</h1>
      <select aria-label="Sale or rent" value={type} onChange={(e) => setType(e.target.value)}>{['All', 'Sale', 'Rent'].map((t) => <option key={t}>{t}</option>)}</select>
      {d.props.filter((p) => type === 'All' || p.transactionType === type).map((p) => {
        const o = d.owners.find((x) => x.id === p.ownerId)
        return (
          <article key={p.id} className="bg-white p-3">
            <Photos propertyId={p.id} readOnly />
            {d.files.filter((f) => f.propertyId === p.id && f.type.startsWith('video')).map((f) => <video key={f.id} src={f.data} controls className="mt-2 w-full rounded" />)}
            <h2 className="mt-2 text-lg font-bold">{p.title}</h2>
            <p>{money(p.price)} · {p.bhk || '-'} BHK · {p.location}</p>
            {o && <p className="text-sm">Owner: {o.name} <a className="underline" href={`tel:${o.mobile}`}>Call</a></p>}
          </article>
        )
      })}
      {!d.props.length && <p>No available properties.</p>}
    </section>
  )
}
