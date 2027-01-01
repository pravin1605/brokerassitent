// Pure rules: no database or React, so they are easy to test.
export function matchProperty(req, p, rules = ['location', 'budget', 'bhk', 'parking']) {
  const text = (s) => String(s ?? '').trim().toLowerCase()
  const places = text(req.location).split(',').map((s) => s.trim()).filter(Boolean)
  const mustFail = [], missed = [], met = []
  const must = (ok, label) => (ok ? met : mustFail).push(label)
  const prefer = (ok, label) => (ok ? met : missed).push(label)

  const check = (key, ok, label) => (rules.includes(key) ? must : prefer)(ok, label)
  must(p.status === 'Available', 'Available')
  must(p.transactionType === req.transactionType, `For ${req.transactionType}`)
  must(p.propertyType === req.propertyType, req.propertyType)
  check('location', places.some((x) => text(p.location).includes(x)), `Location: ${req.location}`)
  check('budget', p.price > 0 && p.price <= req.maxBudget, 'Within maximum budget')
  if (req.bhk) check('bhk', p.bhk === req.bhk, `${req.bhk} BHK`)
  if (req.parking === 'Yes') check('parking', p.parking === 'Yes', 'Parking')

  if (req.minArea) check('area', p.carpetArea >= req.minArea, `Carpet ${req.minArea}+ sq ft`)
  if (req.furnishing && req.furnishing !== 'Any') check('furnishing', p.furnishing === req.furnishing, `${req.furnishing} furnishing`)
  if (req.possession && req.possession !== 'Any') check('possession', p.possession === req.possession, `Possession: ${req.possession}`)

  return { property: p, mustFail, met, missed, difference: req.maxBudget - p.price }
}

// Failed must-haves are removed; fewer missed preferences comes first.
export const findMatches = (req, properties, rules) => properties.map((p) => matchProperty(req, p, rules))
  .filter((m) => !m.mustFail.length)
  .sort((a, b) => a.missed.length - b.missed.length || a.property.price - b.property.price)
