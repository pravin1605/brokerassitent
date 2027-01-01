import { money } from '../utils/format.js'

// Customer-facing details only: no owner name, number or full address.
export const details = (p) => [
  `*${p.title}*`, `${p.bhk ? p.bhk + ' BHK ' : ''}${p.propertyType} for ${p.transactionType}`, `Location: ${p.location}`,
  p.building && `Building: ${p.building}`, `${p.transactionType === 'Rent' ? 'Monthly rent' : 'Price'}: ${money(p.price)}`,
  p.deposit && `Deposit: ${money(p.deposit)}`, p.carpetArea && `Carpet area: ${p.carpetArea} sq ft`, p.bathrooms && `Bathrooms: ${p.bathrooms}`,
  p.floor && `Floor: ${p.floor}`, p.furnishing && `Furnishing: ${p.furnishing}`, p.parking && `Parking: ${p.parking}`,
  p.possession && `Possession: ${p.possession}`, p.description,
].filter(Boolean).join('\n')

function toFile(url, i) {
  const [head, body] = url.split(',')
  const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0))
  return new File([bytes], `property-${i + 1}.jpg`, { type: head.slice(5).split(';')[0] })
}
export function shareProperty(p, photos) {
  const text = details(p), files = photos.map((x, i) => toFile(x.data, i))
  navigator.clipboard?.writeText(text).catch(() => {}) // in case WhatsApp drops the caption
  if (files.length && navigator.canShare?.({ files })) return navigator.share({ files, text }).catch(() => {})
  alert('This browser cannot attach photos. Opening WhatsApp with the details only.')
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
}
