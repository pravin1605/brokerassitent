import { details } from './shareService.js'
import { money } from '../utils/format.js'
import { moveLead } from '../automation/rules.js'
import { db } from '../database/db.js'

export const defaults = {
  payment: 'Hello {name}, a brokerage amount of {details} is pending. Kindly arrange the payment.',
  share: 'Hello {name}, I found a property that matches your requirements. {details}',
  followUp: 'Hello {name}, I wanted to follow up regarding the property options shared with you.',
  visit: 'Hello {name}, your visit to {details} is scheduled. Please confirm your availability.',
}
export const describe = (p) => '\n\n' + details(p)

// Opens a pre-filled chat; the broker still presses Send in WhatsApp.
export async function openWhatsApp(customer, kind, details = '', propertyIds) {
  const win = window.open('', '_blank') // open first, or the browser may block it
  const template = (await db.settings.get('template:' + kind))?.value || defaults[kind]
  const text = template.replace('{name}', customer.name).replace('{details}', details)
  const url = `https://wa.me/91${customer.mobile}?text=${encodeURIComponent(text)}`
  if (win) win.location = url; else location.href = url
  await db.activities.add({ customerId: customer.id, text: `WhatsApp opened: ${text}`, propertyIds })
  if (kind === 'share') await moveLead(customer.id, 'Property Shared')
}
export const addActivity = (customerId, text) => db.activities.add({ customerId, text })
