import { Phone, MessageCircle, Mail, FileText, User, Pencil, Trash2, Handshake, Plus } from 'lucide-react'
import PropertyCard from '../components/cards/PropertyCard.jsx'
import { date } from '../utils/format.js'
import { useEffect, useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../database/db.js'
import { config } from '../config.js'
import { openWhatsApp } from '../services/messageService.js'
import RecordForm from '../components/common/RecordForm.jsx'
import { read } from '../components/common/Files.jsx'
import { addPhotos, shrink } from '../components/common/Photos.jsx'
import { saveRecord, removeRecord } from '../services/recordService.js'

const box = 'w-full rounded border border-black/20 bg-white p-3'

export default function RecordPage({ table }) {
  const { title, fields } = config[table]
  const rows = useLiveQuery(() => db[table].reverse().toArray(), [table])
  const lists = useLiveQuery(async () => ({ customers: await db.customers.toArray(), properties: await db.properties.toArray(), deals: await db.deals.toArray(), owners: await db.owners.toArray() }), [])
  const ready = !!lists
  const { customers = [], properties = [], deals = [], owners = [] } = lists ?? {}
  const dealName = (d) => `#${d.id} ${nameOf(d.customerId)}`
  const [params] = useSearchParams()
  const [editing, setEditing] = useState(() => params.get('add') ? { customerId: Number(params.get('customerId')) || '' } : null)
  const [filter, setFilter] = useState({})
  const go = useNavigate()
  const editId = Number(params.get('edit'))
  useEffect(() => { if (editId) db[table].get(editId).then((r) => r && setEditing(r)) }, [editId, table])
  const close = () => { setEditing(null); if (editId) go(`/properties/${editId}`) }
  const media = useLiveQuery(async () => table === 'properties'
    ? { photos: await db.photos.toArray(), videos: await db.files.filter((f) => !!f.propertyId && f.type.startsWith('video')).toArray() }
    : null, [table])
  const pictures = useLiveQuery(() => db.files.filter((f) => f.kind === 'Photo').toArray(), []) ?? []
  const [search, setSearch] = useState('')
  const nameOf = (id) => customers.find((c) => c.id === id)?.name ?? ''
  const show = (r, [n, , type]) => type === 'owner' ? owners.find((o) => o.id === r[n])?.name : type === 'customer' ? nameOf(r[n]) : type === 'property' ? properties.find((p) => p.id === r[n])?.title : type === 'deal' ? `Deal #${r[n]}` : r[n]

  const options = { customer: customers.map((c) => [c.id, c.name]), property: properties.map((p) => [p.id, p.title]), deal: deals.map((d) => [d.id, dealName(d)]), owner: owners.map((o) => [o.id, o.name]) }
  async function save(data, form) {
    const list = [...(form.photos?.files ?? [])]
    const docs = table === 'customers' ? ['Photo', 'PAN card', 'Masked Aadhaar', 'Other'].flatMap((kind) => [...(form[kind]?.files ?? [])].map((file) => ({ kind, file }))) : []
    if (docs.some((x) => x.kind !== 'Photo') && !form.consent.checked) return alert('Tick the consent box to keep documents')
    if (docs.some((x) => x.file.size > 20e6)) return alert('Each file must be under 20 MB')
    const reason = table === 'requirements' && data.id ? prompt('Reason for change (optional)') ?? '' : ''
    try { if (await saveRecord(table, data, reason)) { if (list.length) await addPhotos(data.id, list)
      for (const { kind, file } of docs) {
        const url = file.type.startsWith('image') ? await shrink(file) : await read(file)
        await db.files.add({ customerId: data.id, kind, name: file.name, type: file.type, data: url })
      }
      if (form.consent?.checked && !(await db.kyc.get(data.id))) await db.kyc.put({ customerId: data.id, consentAt: new Date().toISOString() })
      close()
      if (table === 'payments') go(`/documents?kind=Payment receipt&id=${data.id}`)
      if (table === 'deals' && data.status === 'Closed') go(`/documents?kind=Brokerage invoice&id=${data.id}`) } }
    catch { alert('Could not save. Please try again.') }
  }
  if (editing) return (
    <section><h1 className="mb-3 text-2xl font-bold">{editing.id ? 'Edit' : 'Add'}: {title}</h1>
      {ready ? <RecordForm withPhotos={table === 'properties'} withDocs={table === 'customers'} fields={fields} record={editing} options={options} onSave={save} onCancel={close} /> : <p>Loading…</p>}
    </section>
  )

  const now = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  const shown = (rows ?? []).filter((r) => fields.map((f) => show(r, f)).join(' ').toLowerCase().includes(search.toLowerCase())
    && (!filter.type || r.type === filter.type)
    && (!filter.max || r.price <= Number(filter.max)) && (!filter.bhk || r.bhk === Number(filter.bhk))
    && (!filter.area || r.carpetArea >= Number(filter.area)) && (!filter.status || r.status === filter.status)
    && (!filter.when || (r.status === 'Pending' && (filter.when === 'Today' ? r.dueAt.slice(0, 10) === now.slice(0, 10) : filter.when === 'Overdue' ? r.dueAt < now : r.dueAt.slice(0, 10) > now.slice(0, 10)))))
  if (table === 'followUps') shown.sort((a, b) => a.dueAt.localeCompare(b.dueAt))

  if (table === 'appointments') shown.sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  const message = (r) => {
    const c = customers.find((x) => x.id === r.customerId)
    const p = properties.find((x) => x.id === r.propertyId)
    if (!c) return alert('Customer not found')
    openWhatsApp(c, table === 'followUps' ? 'followUp' : 'visit', p ? `${p.title} on ${date(r.startsAt, true)}` : '')
  }

  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold">{title}</h1>
      <button onClick={() => setEditing({})} className="rounded bg-brand px-5 py-3 text-white"><Plus size={18} className="inline" /> Add</button>
      <input aria-label="Search" placeholder="Search name, location, BHK, status…" value={search} onChange={(e) => setSearch(e.target.value)} className={box} />
      {table === 'properties' && <div className="grid grid-cols-2 gap-2">
        {[['max', 'Max price'], ['bhk', 'BHK'], ['area', 'Min carpet']].map(([k, l]) => <input key={k} type="number" aria-label={l} placeholder={l} className={box} onChange={(e) => setFilter({ ...filter, [k]: e.target.value })} />)}
        <select aria-label="Availability" className={box} onChange={(e) => setFilter({ ...filter, status: e.target.value })}><option value="">Any status</option>{['Available', 'Sold', 'Rented', 'On hold'].map((s) => <option key={s}>{s}</option>)}</select>
      </div>}
      {table === 'followUps' && <select aria-label="When" className={box} onChange={(e) => setFilter({ when: e.target.value })}><option value="">All follow-ups</option>{['Today', 'Upcoming', 'Overdue'].map((s) => <option key={s}>{s}</option>)}</select>}
      {table === 'customers' && <div className="flex flex-wrap gap-2">{['', 'Buyer', 'Seller', 'Tenant', 'Owner', 'Other'].map((t) => <button key={t} onClick={() => setFilter({ type: t })} className={`card px-3 py-2 ${(filter.type ?? '') === t ? 'font-bold text-brand' : ''}`}>{t || 'All'} ({(rows ?? []).filter((r) => !t || r.type === t).length})</button>)}</div>}
      {!shown.length && <p>No records found.</p>}
      {table === 'properties' && <div className="grid gap-3 sm:grid-cols-2">{shown.map((p) => <PropertyCard key={p.id} p={p} owner={nameOf(p.ownerId)}
        photo={media?.photos.find((x) => x.propertyId === p.id)?.data} video={media?.videos.find((x) => x.propertyId === p.id)?.data} />)}</div>}
      {table !== 'properties' && shown.map((r) => (
        <article key={r.id} className="rounded-lg bg-white p-3">
          {table === 'customers' && (pictures.find((f) => f.customerId === r.id)
            ? <img src={pictures.find((f) => f.customerId === r.id).data} alt={r.name} className="mb-2 size-16 rounded-full object-cover" />
            : <div className="mb-2 grid size-16 place-items-center rounded-full bg-brand/20 text-2xl font-bold">{r.name?.[0]}</div>)}
          {table === 'followUps' && r.status === 'Pending' && r.dueAt < now && <strong className="text-red-700">Overdue</strong>}
          {((line) => <>{line(fields.slice(0, 3))}{fields.length > 3 && <details className="text-sm"><summary className="text-brand">More details</summary>{line(fields.slice(3))}</details>}</>)((list) => list.map((f) => show(r, f) ? <p key={f[0]} className="text-sm"><span className="text-ink/60">{f[1]}: </span>{f[2] === 'datetime-local' ? new Date(r[f[0]]).toLocaleString('en-IN') : show(r, f)}</p> : null))}
          <div className="actions text-brand">
            {table === 'customers' && <><a href={`tel:${r.mobile}`}><Phone size={15} />Call</a><a href={`https://wa.me/91${r.mobile}`} target="_blank" rel="noreferrer"><MessageCircle size={15} />WhatsApp</a><a href={`sms:${r.mobile}`}><Mail size={15} />Message</a><Link to={`/customers/${r.id}/documents`}><FileText size={15} />Documents</Link></>}
            {table === 'leads' && r.status !== 'Closed Lost' && <Link to={`/deals?add=1&customerId=${r.customerId}`}><Handshake size={15} />Convert to deal</Link>}
            <button onClick={() => setEditing(r)}><Pencil size={15} />Edit</button>
            {['followUps', 'appointments'].includes(table) && <button onClick={() => message(r)}><MessageCircle size={15} />WhatsApp</button>}
            {table === 'customers' && <Link to={`/customers/${r.id}`}><User size={15} />Profile</Link>}
            <button onClick={() => removeRecord(table, r.id)}
              hidden={table === 'deals' || ['Sold', 'Rented'].includes(r.status)}><Trash2 size={15} />Delete</button>
          </div>
        </article>
      ))}
    </section>
  )
}
