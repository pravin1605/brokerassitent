import { db } from '../database/db.js'
import { afterSave } from '../automation/rules.js'

const num = (v) => { const n = Number(String(v ?? '').replace(/[,₹\s]/g, '')); return Number.isFinite(n) && n >= 0 ? n || '' : NaN }
const now = () => new Date().toISOString()

export const reject = (item) => db.imports.update(item.key, { status: 'Rejected' })

export async function approve(item) {
  const d = { ...item.data }, owner = item.type === 'Owner'
  if (!d.name?.trim() || !/^[6-9]\d{9}$/.test(d.mobile) || !d.location?.trim()) throw new Error('Name, mobile or location is invalid')
  for (const k of ['bhk', 'carpetArea', 'floor', 'price', 'deposit', 'minBudget', 'maxBudget', 'minArea'])
    if (k in d) { d[k] = num(d[k]); if (Number.isNaN(d[k])) throw new Error(`${k} is not a number. Ask the sender to submit again.`) }
  if (!(owner ? d.price : d.maxBudget)) throw new Error('Price or maximum budget is missing')

  // Ask every question first, then save everything in one transaction.
  const old = await db.customers.where('mobile').equals(d.mobile).first()
  if (old && !confirm(`${old.name} already has this mobile. Add this submission to that record?`)) return false
  const rename = old && old.name !== d.name && confirm(`Change the name "${old.name}" to "${d.name}"?`)
  const { name, mobile, photoLinks, ...rest } = d
  let previous, property
  if (owner) {
    property = { ...rest, title: `${d.bhk ? d.bhk + ' BHK ' : ''}${d.propertyType}, ${d.location}`, status: 'Available' }
    const same = old && (await db.properties.where('ownerId').equals(old.id).toArray()).find((p) => p.location === d.location && p.transactionType === d.transactionType && p.bhk === d.bhk)
    if (same) {
      if (!confirm(`Update the existing property "${same.title}"? Cancel leaves the submission pending.`)) return false
      property = { ...same, ...Object.fromEntries(Object.entries(property).filter(([, v]) => v !== '')), title: same.title, status: same.status }
    }
  } else if (old) {
    previous = (await db.requirements.where('customerId').equals(old.id).toArray()).find((r) => r.transactionType === 'Rent' && r.propertyType === d.propertyType)
    if (previous && !confirm('Update their current rental requirement? The old one is kept in history.')) return false
  }

  let customer, isNew = !old
  await db.transaction('rw', [db.customers, db.properties, db.requirements, db.requirementHistory, db.imports, db.activities], async () => {
    if ((await db.imports.get(item.key)).status !== 'Pending') throw new Error('Already processed')
    customer = old ? { ...old, name: rename ? name : old.name } : { name, mobile, type: owner ? 'Owner' : 'Tenant', status: 'Active', priority: 'Normal', createdAt: now() }
    customer.id = await db.customers.put(customer)
    if (owner) await db.properties.put({ ...property, ownerId: customer.id })
    else {
      if (previous) await db.requirementHistory.add({ requirementId: previous.id, customerId: customer.id, old: previous, reason: 'Google Form', changedAt: now() })
      await db.requirements.put({ ...previous, ...rest, transactionType: 'Rent', closed: false, customerId: customer.id })
    }
    await db.activities.add({ customerId: customer.id, text: `${item.type} form approved${photoLinks ? '. Photos: ' + photoLinks : ''}` })
    await db.imports.update(item.key, { status: 'Approved' })
  })
  await afterSave('customers', customer, isNew)
  return true
}
