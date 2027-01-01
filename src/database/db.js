import { mergeOwners } from './mergeOwners.js'
import Dexie from 'dexie'

export const db = new Dexie('brokerAssistant')

// ++id = auto-numbered primary key; the rest are searchable indexes.
// Once real data exists, add version(2) instead of editing this.
db.version(1).stores({
  customers: '++id, mobile, name, type, status',
  requirements: '++id, customerId',
  requirementHistory: '++id, requirementId, customerId, changedAt',
  properties: '++id, ownerId, status, location, bhk, price',
  owners: '++id, mobile',
  leads: '++id, customerId, propertyId, status',
  activities: '++id, customerId',
  followUps: '++id, customerId, dueAt, status',
  propertyMatches: '++id, requirementId, propertyId',
  appointments: '++id, customerId, propertyId, startsAt',
  deals: '++id, customerId, propertyId, status',
  payments: '++id, dealId, paidAt',
  expenses: '++id, category, spentAt',
  documents: '++id, customerId, propertyId, dealId',
  settings: 'key',
})
db.version(2).stores({ photos: '++id, propertyId' })
for (const table of db.tables) table.hook('creating', (_key, record) => { record.createdAt ??= new Date().toISOString() })
// Version 3: files, and owners move out of customers.
db.version(3).stores({ files: '++id, propertyId' }).upgrade(async (tx) => {
  const moved = new Map()
  for (const p of await tx.table('properties').toArray()) {
    if (!p.ownerId) continue
    if (!moved.has(p.ownerId)) {
      const c = await tx.table('customers').get(p.ownerId)
      moved.set(p.ownerId, c ? await tx.table('owners').add({ name: c.name, mobile: c.mobile }) : '')
    }
    await tx.table('properties').update(p.id, { ownerId: moved.get(p.ownerId) })
  }
})
// Version 4: customer documents and ID details.
db.version(4).stores({ files: '++id, propertyId, customerId', kyc: 'customerId' })
// Version 5: each person is stored once, in customers.
db.version(5).stores({}).upgrade(async (tx) => {
  const owners = await tx.table('owners').toArray()
  const m = mergeOwners(owners, await tx.table('customers').toArray(), await tx.table('properties').toArray())
  await tx.table('customers').bulkAdd(m.added)
  await tx.table('properties').bulkPut(m.properties)
  await tx.table('owners').clear()
})
// Version 6: Google Form responses, keyed by response ID.
db.version(6).stores({ imports: '&key, status' })
