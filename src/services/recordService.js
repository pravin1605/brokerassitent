import { prefs } from '../utils/format.js'
import { afterSave } from '../automation/rules.js'
import { db } from '../database/db.js'
import { matchProperty } from '../automation/matchingEngine.js'

export async function saveRecord(table, data, reason = '') {
  if (table === 'customers') {
    const same = await db.customers.where('mobile').equals(data.mobile).first()
    if (same && same.id !== data.id && !confirm(`${same.name} already has this mobile. Save anyway?`)) return false
  }
  const clean = (x) => String(x ?? '').trim().toLowerCase()
  if (table === 'properties' && !data.id && (await db.properties.toArray()).some((p) => clean(p.title) === clean(data.title) && clean(p.location) === clean(data.location))
    && !confirm('A property with this title and location exists. Save anyway?')) return false
  if (table === 'leads' && !data.id && (await db.leads.where('customerId').equals(data.customerId).toArray()).some((l) => !l.status.startsWith('Closed'))
    && !confirm('This customer already has an open lead. Add another?')) return false
  const isNew = !data.id
  if (table === 'properties') {
    const { ownerName: name, ownerMobile: mobile } = data
    delete data.ownerName; delete data.ownerMobile
    if (!data.ownerId && name && mobile) {
      data.ownerId = (await db.customers.where('mobile').equals(mobile).first())?.id ?? await db.customers.add({ name, mobile, type: 'Owner', status: 'Active', priority: 'Normal' })
    }
  }
  await db.transaction('rw', db[table], db.requirementHistory, db.activities, async () => {
    const old = data.id && await db[table].get(data.id)
    if (old && table === 'requirements')
      await db.requirementHistory.add({ requirementId: old.id, customerId: old.customerId, old, reason, changedAt: new Date().toISOString() })
    if (old && table === 'properties' && old.price !== data.price)
      await db.activities.add({ text: `${old.title}: price ${old.price} → ${data.price}` })
    await db[table].put(data)
  })
  await afterSave(table, data, isNew)
  if (table === 'properties') {
    const ids = (await db.requirements.toArray()).filter((r) => !r.closed && !matchProperty(r, data, prefs.rules).mustFail.length).map((r) => r.customerId)
    const found = (await db.customers.bulkGet([...new Set(ids)])).filter(Boolean)
    if (found.length) alert(`Matches: ${found.map((c) => c.name).join(', ')}. Open Matches to share it.`)
  }
  return true
}

export async function removeRecord(table, id) {
  if (table === 'properties') {
    for (const t of ['appointments', 'deals'])
      if (await db[t].where('propertyId').equals(id).count()) return alert('This property has visits or deals. Change its status instead.')
  }
  if (table === 'owners' && await db.properties.where('ownerId').equals(id).count()) return alert('This owner has properties.')
  if (table === 'customers' && await db.deals.where('customerId').equals(id).count()) return alert('This customer has deals. Mark them Inactive instead.')
  if (table === 'customers' && await db.properties.where('ownerId').equals(id).count()) return alert('This person owns a property. Change the owner or delete the property first.')
  if (!confirm(table === 'customers' ? 'Delete this customer with their requirements, leads, follow-ups, visits and documents?' : 'Delete this record?')) return
  if (table === 'customers') for (const name of ['requirements', 'requirementHistory', 'leads', 'followUps', 'appointments', 'activities', 'files', 'kyc'])
    await db[name].filter((x) => x.customerId === id).delete()
  if (table === 'properties') for (const t of [db.photos, db.files]) await t.where('propertyId').equals(id).delete()
  await db[table].delete(id)
}
