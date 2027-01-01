import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '../database/db.js'
import { parseMessage } from '../automation/parseMessage.js'
import { saveRecord } from '../services/recordService.js'

const areas = ['Kharghar','Panvel','Vashi','Nerul','Belapur','Seawoods','Sanpada','Airoli','Ghansoli','Kamothe','Kalamboli','Ulwe','Taloja','Koparkhairane']
const labels = { name: 'Name', mobile: 'Mobile', bhk: 'BHK', maxBudget: 'Max budget', location: 'Location', transactionType: 'Sale or Rent', parking: 'Parking', minArea: 'Min carpet sq ft', furnishing: 'Furnishing', possession: 'Possession' }

export default function QuickAdd() {
  const [d, setD] = useState(null)
  const go = useNavigate()
  async function read(text) {
    const own = (await db.properties.toArray()).map((p) => p.location)
    setD(parseMessage(text, [...new Set([...areas, ...own])]))
  }
  async function save() {
    if (!d.name || !/^[6-9]\d{9}$/.test(d.mobile)) return alert('Enter the name and a 10 digit mobile')
    let c = await db.customers.where('mobile').equals(d.mobile).first()
    if (c && !confirm(`Add this requirement to ${c.name}?`)) return
    if (!c) {
      c = { name: d.name, mobile: d.mobile, type: d.transactionType === 'Rent' ? 'Tenant' : 'Buyer', status: 'Active', priority: 'Normal' }
      await saveRecord('customers', c)
    }
    if (d.location && Number(d.maxBudget) > 0)
      await saveRecord('requirements', { customerId: c.id, propertyType: 'Residential', transactionType: d.transactionType, location: d.location, bhk: Number(d.bhk) || '', maxBudget: Number(d.maxBudget), parking: d.parking, minArea: Number(d.minArea) || '', furnishing: d.furnishing, possession: d.possession })
    else alert('Customer saved. Add the requirement later: location or budget is missing.')
    go(`/customers/${c.id}`)
  }
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold">Quick add from message</h1>
      <textarea rows="5" aria-label="Message" placeholder="Paste the WhatsApp message here" onChange={(e) => read(e.target.value)} />
      {d && Object.entries(labels).map(([k, l]) => <label key={k} className="block text-sm">{l}<input name={k} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} /></label>)}
      {d && <button className="btn" onClick={save}>Save all</button>}
    </section>
  )
}
