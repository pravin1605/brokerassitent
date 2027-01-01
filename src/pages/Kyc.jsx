import { useParams, Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../database/db.js'
import Files from '../components/common/Files.jsx'

export default function Kyc() {
  const id = Number(useParams().id)
  const d = useLiveQuery(async () => ({ c: await db.customers.get(id), k: await db.kyc.get(id) }), [id])
  if (!d?.c) return <p>Loading or not found.</p>
  async function save(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    const pan = f.get('pan').trim().toUpperCase(), aadhaarLast4 = f.get('aadhaar').trim()
    if (pan && !/^[A-Z]{5}\d{4}[A-Z]$/.test(pan)) return alert('PAN should look like ABCDE1234F')
    if (aadhaarLast4 && !/^\d{4}$/.test(aadhaarLast4)) return alert('Enter only the last 4 Aadhaar digits')
    if (!f.get('consent')) return alert('Take the customer’s consent first')
    await db.kyc.put({ customerId: id, pan, aadhaarLast4, consentAt: d.k?.consentAt ?? new Date().toISOString() })
    alert('Saved')
  }
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold">Documents: {d.c.name}</h1>
      <Link to={`/customers/${id}`} className="underline">Back to profile</Link>
      <form key={d.k?.consentAt ?? 'new'} onSubmit={save} className="space-y-3">
        <label className="block">PAN number<input name="pan" defaultValue={d.k?.pan} maxLength="10" /></label>
        <label className="block">Aadhaar, last 4 digits only<input name="aadhaar" defaultValue={d.k?.aadhaarLast4} maxLength="4" inputMode="numeric" /></label>
        <label className="block"><input type="checkbox" name="consent" defaultChecked={!!d.k} /> Customer agreed to me keeping these documents</label>
        <button className="btn">Save</button>
      </form>
      {['Photo', 'PAN card', 'Masked Aadhaar', 'Other'].map((k) => <div key={k} className="card bg-white p-3"><h2 className="font-bold">{k}</h2><Files customerId={id} kind={k} /></div>)}
    </section>
  )
}
