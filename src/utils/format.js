export const prefs = { theme: 'light', autoDays: 0, pin: '', currency: 'INR', dateStyle: 'short', rules: ['location', 'budget', 'bhk', 'parking'],
  ...JSON.parse(globalThis.localStorage?.getItem('prefs') || '{}') }
export function setPref(key, value) { localStorage.setItem('prefs', JSON.stringify({ ...prefs, [key]: value })); location.reload() }
export const money = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: prefs.currency, maximumFractionDigits: 0 }).format(n || 0)
export const symbol = { INR: '₹', USD: '$', AED: 'AED' }[prefs.currency]
export const date = (v, time) => v ? new Date(v).toLocaleString('en-IN', { dateStyle: prefs.dateStyle === 'long' ? 'medium' : 'short', ...(time && { timeStyle: 'short' }) }) : ''
