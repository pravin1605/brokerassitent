import { prefs } from '../utils/format.js'
import { db } from '../database/db.js'

const stages = ['New','Contacted','Qualified','Property Shared','Site Visit','Negotiation','Closed Won']
// Moves an open lead forward only, never backwards.
export async function moveLead(customerId, stage) {
  for (const l of await db.leads.where('customerId').equals(customerId).toArray())
    if (l.status !== 'Closed Lost' && stages.indexOf(l.status) < stages.indexOf(stage)) await db.leads.update(l.id, { status: stage })
}
export async function afterSave(table, r, isNew) {
  // Runs only if the broker switched this rule on in Settings.
  if (table === 'customers' && isNew && prefs.autoDays && r.type !== 'Other') {
    const d = new Date(); d.setDate(d.getDate() + Number(prefs.autoDays))
    await db.followUps.add({ customerId: r.id, dueAt: d.toLocaleDateString('en-CA') + 'T11:00', reason: 'New enquiry', status: 'Pending' })
  }
  if (table === 'customers' && isNew && ['Buyer','Tenant'].includes(r.type) && !(await db.leads.where('customerId').equals(r.id).count()))
    await db.leads.add({ customerId: r.id, source: 'Other', status: 'New', priority: r.priority })
  if (table === 'appointments' && r.status !== 'Cancelled') await moveLead(r.customerId, 'Site Visit')
  if (table === 'deals' && r.status === 'Open') await moveLead(r.customerId, 'Negotiation')
  if (table === 'deals' && r.status === 'Closed') {
    await moveLead(r.customerId, 'Closed Won')
    await db.properties.update(r.propertyId, { status: r.dealType === 'Rent' ? 'Rented' : 'Sold' })
  }
}
