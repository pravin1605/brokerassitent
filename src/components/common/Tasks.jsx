import { useEffect, useState } from 'react'
import { api } from '../../services/formService.js'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { moveLead } from '../../automation/rules.js'
import { db } from '../../database/db.js'
import { findMatches } from '../../automation/matchingEngine.js'
import { openWhatsApp, describe } from '../../services/messageService.js'
import { expected } from '../../services/financeService.js'
import { prefs, date, money } from '../../utils/format.js'

// The broker picks the date with one tap; nothing is scheduled silently.
function schedule(customerId, days) {
  const d = new Date(); d.setDate(d.getDate() + days)
  return db.followUps.add({ customerId, dueAt: d.toLocaleDateString('en-CA') + 'T11:00', reason: 'Awaiting response', status: 'Pending' })
}
async function load() {
  const [customers, follow, visits, reqs, props, acts, deals, pays, backup] = await Promise.all([
    ...['customers','followUps','appointments','requirements','properties','activities','deals','payments'].map((t) => db[t].toArray()), db.settings.get('lastBackupAt')])
  const who = (id) => customers.find((c) => c.id === id)
  const today = new Date().toLocaleDateString('en-CA'), tasks = []
  for (const f of follow) if (f.status === 'Pending' && f.dueAt.slice(0, 10) <= today && who(f.customerId))
    tasks.push({ follow: f, key: 'f' + f.id, text: `Follow up ${who(f.customerId).name}: ${f.reason} (${date(f.dueAt, true)})`,
      actions: [['WhatsApp', () => openWhatsApp(who(f.customerId), 'followUp')], ['Done', () => db.followUps.update(f.id, { status: 'Completed' })]] })
  for (const v of visits) if (v.status === 'Scheduled' && v.startsAt.slice(0, 10) <= today && who(v.customerId))
    tasks.push({ key: 'v' + v.id, text: `Site visit: ${who(v.customerId).name}, ${date(v.startsAt, true)}`,
      actions: [['WhatsApp', () => openWhatsApp(who(v.customerId), 'visit', props.find((p) => p.id === v.propertyId)?.title)], ['Done', () => db.appointments.update(v.id, { status: 'Completed' })]] })
  const outcome = async (v, result, days) => {
    await db.appointments.update(v.id, { outcome: result })
    if (result !== 'Not interested') await schedule(v.customerId, days)
    if (result === 'Negotiate') await moveLead(v.customerId, 'Negotiation')
  }
  for (const v of visits) if (v.status === 'Completed' && !v.outcome && who(v.customerId))
    tasks.push({ key: 'o' + v.id, text: `How did the visit go for ${who(v.customerId).name}?`, actions: [
      ['Interested (follow up in 2 days)', () => outcome(v, 'Interested', 2)], ['Negotiate (tomorrow)', () => outcome(v, 'Negotiate', 1)], ['Not interested', () => outcome(v, 'Not interested')]] })
  for (const r of reqs) {
    const c = who(r.customerId)
    if (!c || c.status !== 'Active' || r.closed) continue
    const sent = new Set(acts.filter((a) => a.customerId === c.id).flatMap((a) => a.propertyIds ?? []))
    const fresh = findMatches(r, props, prefs.rules).filter((m) => !sent.has(m.property.id)).slice(0, 5)
    if (fresh.length) tasks.push({ key: 'm' + r.id, text: `${fresh.length} new match(es) for ${c.name}`,
      actions: [['Send', () => openWhatsApp(c, 'share', fresh.map((m) => describe(m.property)).join(''), fresh.map((m) => m.property.id))]] })
  }
  for (const c of customers) if (c.status === 'Active' && ['Buyer','Tenant'].includes(c.type) && !(reqs.some((r) => r.customerId === c.id) && reqs.every((r) => r.customerId !== c.id || r.closed)) && !follow.some((f) => f.customerId === c.id && f.status === 'Pending'))
    tasks.push({ key: 'c' + c.id, text: `No next follow-up for ${c.name}`, actions: [['Tomorrow 11 AM', () => schedule(c.id, 1)], ['In 3 days', () => schedule(c.id, 3)]] })
  for (const d of deals) {
    const due = expected(d) - pays.filter((p) => p.dealId === d.id).reduce((t, p) => t + p.amount, 0)
    if (d.status === 'Closed' && due > 0 && who(d.customerId))
      tasks.push({ key: 'd' + d.id, text: `${money(due)} brokerage pending from ${who(d.customerId).name}`, actions: [['WhatsApp', () => openWhatsApp(who(d.customerId), 'payment', money(due))]] })
  }
  const pics = await db.photos.toArray()
  for (const p of props) if (p.status === 'Available' && !pics.some((x) => x.propertyId === p.id))
    tasks.push({ key: 'p' + p.id, text: `Add photos for ${p.title}`, actions: [['Open properties', () => location.assign('/properties')]] })
  const forms = await db.imports.where('status').equals('Pending').count()
  if (forms) tasks.unshift({ key: 'g', text: `${forms} form submission(s) to review`, actions: [['Review', () => location.assign('/pending')]] })
  const stale = customers.length && (!backup || Date.now() - backup.value > 7 * 864e5)
  return { tasks, stale }
}

export default function Tasks() {
  const d = useLiveQuery(load, [])
  const [waiting, setWaiting] = useState(0)
  useEffect(() => {
    const check = () => db.settings.get('brokerKey').then((k) => k && api().then((r) => setWaiting(r.items.filter((i) => i.status === 'Pending').length), () => {}))
    check()
    const timer = setInterval(check, 5 * 60000)
    return () => clearInterval(timer)
  }, [])
  const [asked, setAsked] = useState('')
  const next = async (f, days) => { await db.followUps.update(f.id, { status: 'Completed' }); await schedule(f.customerId, days); setAsked('') }
  if (!d) return null
  return (
    <div className="mt-4 space-y-2">
      <h2 className="font-bold">To do now ({d.tasks.length})</h2>
      {waiting > 0 && <p><Link to="/submissions" className="underline">{waiting} customer form(s) waiting for approval</Link></p>}
      {d.stale ? <p><Link to="/settings" className="underline">Backup is over a week old. Back up now.</Link></p> : null}
      {d.tasks.slice(0, 20).map((t) => <article key={t.key} className="bg-white p-3"><p>{t.text}</p>
        <div className="actions text-brand">{t.actions.map(([label, run]) => <button key={label} onClick={() => { run(); if (t.follow && label === 'WhatsApp') setAsked(t.key) }}>{label}</button>)}</div>
        {asked === t.key && <div className="actions"><span>Sent? Next follow-up:</span>{[1, 3, 7].map((n) => <button key={n} onClick={() => next(t.follow, n)}>{n} day{n > 1 ? 's' : ''}</button>)}<button onClick={() => setAsked('')}>Not now</button></div>}</article>)}
    </div>
  )
}
