import { mergeOwners } from '../database/mergeOwners.js'
import { db } from '../database/db.js'

export async function exportBackup() {
  const data = {}
  for (const t of db.tables) data[t.name] = await t.toArray()
  data.settings = data.settings.filter((s) => s.key !== 'brokerKey') // never export the key
  return JSON.stringify({ app: 'broker-assistant', version: 1, date: new Date().toISOString(), data })
}
export function readBackup(text) {
  const b = JSON.parse(text)
  if (b.data) b.data.photos ??= [] // older backups have none
  if (b.data) b.data.kyc ??= []
  if (b.data) b.data.imports ??= []
  if (b.data && !b.data.files) { // older backups kept owners as customers
    b.data.files = []
    for (const p of b.data.properties ?? []) {
      const c = b.data.customers.find((x) => x.id === p.ownerId)
      if (c && !b.data.owners.some((o) => o.id === c.id)) b.data.owners.push({ id: c.id, name: c.name, mobile: c.mobile })
    }
  }
  if (b.app !== 'broker-assistant' || b.version !== 1 || !db.tables.every((t) => Array.isArray(b.data?.[t.name])))
    throw new Error('This is not a valid backup file')
  if (b.data.owners.length) {
    const m = mergeOwners(b.data.owners, b.data.customers, b.data.properties)
    b.data.customers.push(...m.added); b.data.properties = m.properties; b.data.owners = []
  }
  return b
}
// One transaction: if anything fails, the old data stays.
export const restore = (b) => db.transaction('rw', db.tables, async () => {
  const key = await db.settings.get('brokerKey')
  for (const t of db.tables) { await t.clear(); await t.bulkAdd(b.data[t.name]) }
  if (key) await db.settings.put(key)
})
export function download(text, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click()
}
