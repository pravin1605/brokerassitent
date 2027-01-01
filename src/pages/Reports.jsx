import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { money } from '../utils/format.js'
import * as XLSX from 'xlsx'
import { db } from '../database/db.js'
import { summary, expected } from '../services/financeService.js'
import { toPdf } from '../services/documentService.js'

const names = ['customers','properties','leads','followUps','appointments','deals','payments','expenses']

export default function Reports() {
  const [month, setMonth] = useState('')
  const d = useLiveQuery(async () => Object.fromEntries(await Promise.all(names.map(async (n) => [n, await db[n].toArray()]))), [])
  if (!d) return <p>Loading…</p>
  const totals = Object.entries(summary(d.deals, d.payments, d.expenses, month))
  const deals = d.deals.map((x) => `${d.customers.find((c) => c.id === x.customerId)?.name ?? 'Deal'} #${x.id}: ${x.status}, brokerage ${money(expected(x))}`)
  const excel = () => {
    const book = XLSX.utils.book_new()
    names.forEach((n) => XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(d[n]), n))
    XLSX.writeFile(book, 'broker-report.xlsx')
  }
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold">Reports</h1>
      <label className="block">Month for received and expenses (blank = all) <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded border bg-white p-2" /></label>
      {totals.map(([k, v]) => <p key={k}>{k}: <b>₹{v.toLocaleString('en-IN')}</b></p>)}
      <div className="h-56 card"><ResponsiveContainer><BarChart data={totals.map(([name, value]) => ({ name, value }))}><XAxis dataKey="name" fontSize={10} interval={0} /><Tooltip formatter={(v) => money(v)} /><Bar dataKey="value" fill="#0f8a74" /></BarChart></ResponsiveContainer></div>
      <h2 className="font-bold">Deals</h2>{deals.map((t) => <p key={t}>{t}</p>)}
      <div className="flex gap-5 text-brand">
        <button onClick={() => toPdf(['Report ' + (month || '(all)'), ...totals.map(([k, v]) => `${k}: Rs. ${v.toLocaleString('en-IN')}`), ...deals].join('\n')).save('report.pdf')}>PDF</button>
        <button onClick={excel}>Excel</button>
      </div>
    </section>
  )
}
