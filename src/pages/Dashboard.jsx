import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { UserPlus, Building2, MessageSquarePlus, ClipboardPaste, Inbox, Sparkles, MapPin, Images, Users, ClipboardList, Handshake, Wallet, Receipt, BarChart3, FileText } from 'lucide-react'
import { db } from '../database/db.js'
import Tasks from '../components/common/Tasks.jsx'
import { getDashboardStats } from '../services/dashboardService.js'

const quick = [['/customers?add=1', 'Customer', UserPlus], ['/properties?add=1', 'Property', Building2], ['/leads?add=1', 'Enquiry', MessageSquarePlus], ['/quick-add', 'Paste msg', ClipboardPaste]]
const groups = {
  Daily: [['/pending', 'Form inbox', Inbox], ['/matches', 'Matches', Sparkles], ['/visits', 'Visits', MapPin], ['/showcase', 'Showcase', Images], ['/leads', 'Leads', Users], ['/requirements', 'Needs', ClipboardList]],
  Money: [['/deals', 'Deals', Handshake], ['/payments', 'Payments', Wallet], ['/expenses', 'Expenses', Receipt], ['/reports', 'Reports', BarChart3], ['/documents', 'Documents', FileText]],
}
const Tiles = ({ items, cols }) => <div className={`grid gap-2 ${cols}`}>{items.map(([to, label, Icon]) => <Link key={to} to={to} className="tile"><Icon size={24} aria-hidden />{label}</Link>)}</div>

export default function Dashboard() {
  const d = useLiveQuery(async () => ({ stats: await getDashboardStats(), name: (await db.settings.get('Broker name'))?.value, recent: await db.activities.reverse().limit(5).toArray() }), [])
  if (!d) return <p>Loading…</p>
  const key = ['Follow-ups today', 'Overdue', 'Customers', 'Properties']
  const stat = (s) => <div key={s.label} className="card bg-white p-3"><b className="text-xl">{s.value}</b><p className="text-xs opacity-70">{s.label}</p></div>
  return (
    <section className="space-y-4">
      <header className="hero"><p className="text-sm opacity-80">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1 className="text-2xl font-bold">Hello{d.name ? `, ${d.name}` : ''} 👋</h1></header>
      <Tiles items={quick} cols="grid-cols-4" />
      <Tasks />
      <div className="grid grid-cols-2 gap-2">{d.stats.filter((s) => key.includes(s.label)).map(stat)}</div>
      {Object.entries(groups).map(([title, items]) => <div key={title}><h2 className="mb-2 font-bold">{title}</h2><Tiles items={items} cols="grid-cols-3" /></div>)}
      <details><summary className="font-bold">More numbers</summary><div className="mt-2 grid grid-cols-2 gap-2">{d.stats.filter((s) => !key.includes(s.label)).map(stat)}</div></details>
      {d.recent.length > 0 && <div><h2 className="font-bold">Recent activity</h2>{d.recent.map((a) => <p key={a.id} className="truncate text-sm">{a.text}</p>)}</div>}
    </section>
  )
}
