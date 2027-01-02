import { money } from '../utils/format.js'
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { prefs, setPref } from '../utils/format.js'
import Photos from '../components/common/Photos.jsx'
import { db } from '../database/db.js'
import { findMatches } from '../automation/matchingEngine.js'
import { describe, openWhatsApp } from '../services/messageService.js'

export default function Matches() {
  const [picked, setPicked] = useState({}) // requirement id -> property ids
  const d = useLiveQuery(async () => ({ reqs: await db.requirements.toArray(), props: await db.properties.toArray(), customers: await db.customers.toArray() }), [])
  if (!d) return <p>Loading…</p>
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold">Matching properties</h1>
      <fieldset className="flex flex-wrap gap-3 text-sm"><legend className="font-bold">Must match</legend>
        {['location', 'budget', 'bhk', 'parking', 'area', 'furnishing', 'possession'].map((k) => <label key={k}><input type="checkbox" checked={prefs.rules.includes(k)} onChange={(e) => setPref('rules', e.target.checked ? [...prefs.rules, k] : prefs.rules.filter((x) => x !== k))} /> {k}</label>)}
      </fieldset>
      {!d.reqs.length && <p>Add a customer requirement first.</p>}
      {d.reqs.map((r) => {
        const c = d.customers.find((x) => x.id === r.customerId)
        if (!c || r.closed) return null
        const matches = findMatches(r, d.props, prefs.rules)
        const chosen = matches.filter((m) => picked[r.id]?.includes(m.property.id))
        const toggle = (id) => setPicked((old) => {
          const ids = old[r.id] ?? []
          return { ...old, [r.id]: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id] }
        })
        return (
          <article key={r.id} className="rounded-lg bg-white p-3">
            <h2 className="font-bold">{c.name}: {r.bhk || '-'} BHK, {r.location}</h2>
            {!matches.length && <p>No property passes all must-have rules.</p>}
            {matches.map(({ property: p, met, missed, difference }) => (
              <div key={p.id}><Photos propertyId={p.id} readOnly />
              <label className="mt-3 flex gap-3 text-sm">
                <input type="checkbox" checked={!!picked[r.id]?.includes(p.id)} onChange={() => toggle(p.id)} />
                <span><b>{p.title}, {p.location}, {money(p.price)}</b><br />Matches: {met.join(', ')}<br />
                  {missed.length > 0 && <>Does not match: {missed.join(', ')}<br /></>}
                  {money(Math.abs(difference))} {difference < 0 ? 'over' : 'under'} maximum budget
                  {r.minBudget > p.price && ' (also below minimum budget)'}
                  {r.floor && <><br />Check floor yourself: wants {r.floor}, property floor {p.floor || 'not entered'}</>}
                </span>
              </label></div>
            ))}
            {chosen.length > 0 && <button className="mt-3 rounded bg-brand px-5 py-3 text-white"
              onClick={() => openWhatsApp(c, 'share', chosen.map((m) => describe(m.property)).join(''), chosen.map((m) => m.property.id))}>Share on WhatsApp</button>}
          </article>
        )
      })}
    </section>
  )
}
