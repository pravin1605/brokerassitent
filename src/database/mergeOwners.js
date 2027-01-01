// Turns old owner records into customers (matched by mobile) and repoints properties.
export function mergeOwners(owners, customers, properties) {
  let next = Math.max(0, ...customers.map((c) => c.id))
  const ids = new Map(), added = []
  for (const o of owners) {
    let c = [...customers, ...added].find((x) => x.mobile === o.mobile)
    if (!c) added.push(c = { id: ++next, name: o.name, mobile: o.mobile, type: 'Owner', status: 'Active', priority: 'Normal', notes: [o.address, o.notes].filter(Boolean).join('. ') })
    ids.set(o.id, c.id)
  }
  return { added, properties: properties.map((p) => ({ ...p, ownerId: ids.get(p.ownerId) ?? '' })) }
}
