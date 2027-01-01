import { jsPDF } from 'jspdf'
import { prefs } from '../utils/format.js'
import { db } from '../database/db.js'
import { expected } from './financeService.js'

// The built-in PDF font has no ₹ sign, and covers English text only.
const rs = (n) => (prefs.currency === 'INR' ? 'Rs. ' : prefs.currency + ' ') + Number(n || 0).toLocaleString('en-IN')
export const kinds = { 'Property brochure': 'properties', 'Requirement summary': 'requirements', 'Site visit confirmation': 'appointments',
  'Brokerage invoice': 'deals', 'Deal summary': 'deals', 'Commission statement': 'deals', 'Payment receipt': 'payments', 'Owner declaration (draft)': 'properties' }

export async function draft(kind, r) {
  const deal = kinds[kind] === 'payments' ? await db.deals.get(r.dealId) : r
  const c = await (kinds[kind] === 'properties' ? db.customers.get(r.ownerId || 0) : db.customers.get(deal.customerId ?? 0))
  const p = kinds[kind] === 'properties' ? r : await db.properties.get(deal.propertyId ?? 0)
  const set = Object.fromEntries((await db.settings.toArray()).map((s) => [s.key, s.value]))
  const lines = [set['Business name'], set['Broker name'], set.Phone, set.Address, '', kind.toUpperCase(), `Date: ${new Date().toLocaleDateString('en-IN')}`]
  if (c) lines.push(`${kind.startsWith('Owner') ? 'Owner' : 'Customer'}: ${c.name}, ${c.mobile}`)
  if (p) lines.push(`Property: ${p.title}, ${p.location}`, `${p.bhk || '-'} BHK, ${p.carpetArea || '-'} sq ft carpet, price ${rs(p.price)}`)
  if (kind === 'Property brochure') lines.push(p.description)
  if (kinds[kind] === 'requirements') lines.push(`${r.bhk || '-'} BHK ${r.propertyType} for ${r.transactionType}`, `Location: ${r.location}`, `Budget up to ${rs(r.maxBudget)}`, r.notes)
  if (kinds[kind] === 'appointments') lines.push(`Visit: ${new Date(r.startsAt).toLocaleString('en-IN')}`, r.place)
  if (kinds[kind] === 'deals') {
    const paid = (await db.payments.where('dealId').equals(r.id).toArray()).reduce((t, x) => t + x.amount, 0)
    lines.push(`Deal amount: ${rs(r.amount)}`, `Brokerage: ${rs(expected(r))}`, `Received: ${rs(paid)}`, `Pending: ${rs(Math.max(0, expected(r) - paid))}`)
  }
  if (kind === 'Payment receipt') lines.push(`Received ${rs(r.amount)} on ${r.paidAt} by ${r.method}`, `Reference: ${r.reference || '-'}`, 'Signature:')
  if (kind.startsWith('Owner')) lines.push('I declare that I am authorised to offer this property.', 'DRAFT: get this reviewed by a qualified lawyer.', 'Signature:')
  return lines.filter((l) => l !== undefined).join('\n')
}
export function toPdf(text, logo, photos = []) {
  const pdf = new jsPDF()
  let y = 20
  if (logo) { pdf.addImage(logo, 'PNG', 165, 10, 28, 28) }
  for (const line of pdf.splitTextToSize(text.replaceAll('₹', 'Rs. '), 175)) {
    if (y > 280) { pdf.addPage(); y = 20 }
    pdf.text(line, 18, y); y += 8
  }
  photos.forEach((src, i) => {
    if (i % 2 === 0) pdf.addPage()
    const { width, height } = pdf.getImageProperties(src), k = Math.min(174 / width, 125 / height)
    pdf.addImage(src, 'JPEG', 18, i % 2 ? 150 : 15, width * k, height * k)
  })
  return pdf
}
