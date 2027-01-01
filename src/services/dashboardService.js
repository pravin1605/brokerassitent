import { summary } from './financeService.js'
import { db } from '../database/db.js'

export async function getDashboardStats() {
  const day = new Date().toLocaleDateString('en-CA')
  const pending = await db.followUps.where('status').equals('Pending').toArray()
  const money = summary(await db.deals.toArray(), await db.payments.toArray(), [])
  const now = new Date().toLocaleDateString('en-CA')
  const count = (status) => db.properties.where('status').equals(status).count()
  const busy = new Set(pending.map((f) => f.customerId))
  return [
    { label: 'Sold', value: await count('Sold') },
    { label: 'Rented', value: await count('Rented') },
    { label: 'Upcoming visits', value: (await db.appointments.toArray()).filter((v) => v.status === 'Scheduled' && v.startsAt >= now).length },
    { label: 'Active customers with no follow-up', value: (await db.customers.toArray()).filter((c) => c.status === 'Active' && !busy.has(c.id)).length },
    { label: 'Expected brokerage ₹', value: money.Expected.toLocaleString('en-IN') },
    { label: 'Received brokerage ₹', value: money.Received.toLocaleString('en-IN') },
    { label: 'Follow-ups today', value: pending.filter((f) => f.dueAt.startsWith(day)).length },
    { label: 'Overdue', value: pending.filter((f) => f.dueAt.slice(0, 10) < day).length },
    { label: 'Customers', value: await db.customers.count() },
    { label: 'Properties', value: await db.properties.count() },
    { label: 'Available', value: await db.properties.where('status').equals('Available').count() },
    { label: 'New enquiries', value: await db.leads.where('status').equals('New').count() },
  ]
}
