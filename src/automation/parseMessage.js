// Plain text rules for English, with common Hindi and Marathi words. Always review the result.
const places = { 'खारघर': 'Kharghar', 'पनवेल': 'Panvel', 'वाशी': 'Vashi', 'नेरुल': 'Nerul', 'नेरूळ': 'Nerul', 'बेलापूर': 'Belapur' }

export function parseMessage(input, areas) {
  const text = input.replace(/[०-९]/g, (d) => '०१२३४५६७८९'.indexOf(d))
  const unit = /([\d.]+)\s*(?:-|to|ते|से)?\s*([\d.]+)?\s*(lakhs?|lacs?|l\b|लाख|crores?|cr\b|करोड़|कोटी|k\b|thousand|हजार|हज़ार)/gi
  const times = (u) => /^(c|क)/i.test(u) ? 1e7 : /^(k|t|ह)/i.test(u) ? 1e3 : 1e5
  const amounts = [...text.matchAll(unit)].flatMap((m) => [m[1], m[2]].filter(Boolean).map((n) => Math.round(Number(n) * times(m[3]))))
  const found = [...areas.filter((a) => text.toLowerCase().includes(a.toLowerCase())), ...Object.keys(places).filter((k) => text.includes(k)).map((k) => places[k])]
  return {
    name: text.match(/(?:my name is|i am|name\s*[:-]|मेरा नाम|माझे नाव)\s*([\p{L}\p{M}]+(?: [A-Z][a-z]+)?)/iu)?.[1] ?? '',
    mobile: text.match(/(?<!\d)[6-9]\d{9}(?!\d)/)?.[0] ?? '',
    bhk: text.match(/(\d)\s*(?:bhk|बीएचके)/i)?.[1] ?? '',
    maxBudget: amounts.length ? Math.max(...amounts) : '',
    location: [...new Set(found)].join(', '),
    transactionType: /\brent|किराय|भाड/i.test(text) ? 'Rent' : 'Sale',
    parking: /parking|पार्किंग/i.test(text) && !/no parking/i.test(text) ? 'Yes' : 'No',
    minArea: text.match(/(\d{3,5})\s*\+?\s*(?:sq\.?\s*ft|sqft|square feet|carpet)/i)?.[1] ?? '',
    furnishing: /unfurnished/i.test(text) ? 'Unfurnished' : /semi/i.test(text) ? 'Semi' : /furnished/i.test(text) ? 'Furnished' : 'Any',
    possession: /ready/i.test(text) ? 'Ready' : /under.?construction/i.test(text) ? 'Under construction' : 'Any',
  }
}
