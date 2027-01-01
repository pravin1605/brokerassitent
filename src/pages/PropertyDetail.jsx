import { useNavigate, useParams, Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../database/db.js'
import { config } from '../config.js'
import { removeRecord } from '../services/recordService.js'
import Photos from '../components/common/Photos.jsx'
import Files from '../components/common/Files.jsx'
import { shareProperty } from '../services/shareService.js'
import { money, date } from '../utils/format.js'

export default function PropertyDetail() {
  const id = Number(useParams().id)
  const go = useNavigate()
  const d = useLiveQuery(async () => {
    const p = await db.properties.get(id)
    return { p, photos: await db.photos.where('propertyId').equals(id).toArray(), owner: p?.ownerId ? await db.customers.get(p.ownerId) : null }
  }, [id])
  if (!d) return <p>Loading…</p>
  const { p, owner, photos } = d
  if (!p) return <p>Property not found. <Link to="/properties" className="underline">Back</Link></p>
  async function remove() {
    await removeRecord('properties', id)
    if (!(await db.properties.get(id))) go('/properties')
  }
  const rows = config.properties.fields.filter(([n]) => !n.startsWith('owner') && n !== 'title' && p[n] !== '' && p[n] != null)
  return (
    <section className="space-y-3">
      <Link to="/properties" className="underline">Back to properties</Link>
      <h1 className="text-2xl font-bold">{p.title}</h1>
      <button className="btn w-full bg-brand" onClick={() => shareProperty(p, photos)}>Share photos and details</button>
      <p className="text-sm">The details are also copied. Paste them if WhatsApp shows only photos.</p>
      <Photos propertyId={id} />
      <Files propertyId={id} />
      <dl className="card bg-white p-3">
        {rows.map(([n, label]) => <div key={n} className="flex justify-between gap-4 py-1"><dt className="opacity-60">{label.replace(' ₹', '')}</dt><dd className="text-right">{['price', 'deposit'].includes(n) ? money(p[n]) : p[n]}</dd></div>)}
        {p.createdAt && <p className="text-sm opacity-60">Added {date(p.createdAt)}</p>}
      </dl>
      {owner && <div className="card bg-white p-3">
        <h2 className="font-bold">Owner: <Link to={`/customers/${owner.id}`} className="underline">{owner.name}</Link></h2>
        <p>{owner.mobile}</p>
        <div className="flex gap-5 text-brand"><a href={`tel:${owner.mobile}`}>Call</a><a href={`https://wa.me/91${owner.mobile}`} target="_blank" rel="noreferrer">WhatsApp</a><a href={`sms:${owner.mobile}`}>Message</a></div>
      </div>}
      <div className="flex gap-3">
        <Link to={`/properties?edit=${id}`} className="btn bg-brand">Edit</Link>
        {!['Sold', 'Rented'].includes(p.status) && <button onClick={remove} className="px-5 py-3 text-red-600">Delete</button>}
      </div>
    </section>
  )
}
