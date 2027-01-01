import { db } from '../database/db.js'
import { saveRecord } from './recordService.js'

export async function api(options = {}, query = '') {
  const key = (await db.settings.get('brokerKey'))?.value ?? ''
  const res = await fetch('/api/forms' + query, { ...options, headers: { 'x-broker-key': key } })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) throw new Error(data?.error ?? 'Form service is not reachable')
  return data
}
export async function createFormLink(customerId) {
  const { token } = await api({ method: 'POST', body: JSON.stringify({ customerId }) })
  return `${location.origin}/f/${token}`
}
export async function review(item, approve) {
  if (approve) {
    const { name, mobile, ...req } = JSON.parse(item.data)
    const c = await db.customers.get(item.customer_id)
    if (!c) throw new Error('Customer not found on this phone')
    const old = (await db.requirements.where('customerId').equals(c.id).toArray())
      .find((r) => r.transactionType === req.transactionType && r.propertyType === req.propertyType)
    if (!confirm(`${old ? 'Update' : 'Add'} requirement for ${c.name}? Form says ${name}, ${mobile}.`)) return
    await saveRecord('requirements', { ...old, ...req, customerId: c.id }, 'Customer form')
  }
  await api({ method: 'PATCH', body: JSON.stringify({ token: item.token, status: approve ? 'Approved' : 'Rejected' }) })
}
