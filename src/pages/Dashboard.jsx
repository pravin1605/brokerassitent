import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../database/db.js'
import Tasks from '../components/common/Tasks.jsx'
import StatCard from '../components/common/StatCard.jsx'
import { getDashboardStats } from '../services/dashboardService.js'

export default function Dashboard() {
  const recent = useLiveQuery(() => db.activities.reverse().limit(5).toArray(), []) ?? []
  // Re-runs by itself when the tables it reads change.
  const result = useLiveQuery(() => getDashboardStats().then(
    (stats) => ({ stats }), () => ({ failed: true })), [])

  if (!result) return <p>Loading…</p>
  if (result.failed) return <p role="alert">Could not open the database. Reload the page.</p>
  return (
    <section>
      <h1 className="text-2xl font-bold">Today’s overview</h1>
      <div className="mt-3 flex flex-wrap gap-2">
        {[['customers', 'customer'], ['properties', 'property'], ['leads', 'enquiry']].map(([u, l]) => <Link key={u} to={`/${u}?add=1`} className="rounded bg-brand px-4 py-3 text-white">Add {l}</Link>)}
      </div>
      <Link to="/quick-add" className="mt-2 block underline">Quick add from a WhatsApp message</Link>
      <Link to="/pending" className="mt-2 block underline">Pending submissions and form links</Link>
      <Tasks />
      <div className="mt-4 grid grid-cols-2 gap-3">
        {result.stats.map((s) => <StatCard key={s.label} {...s} />)}
      </div>
      <div className="mt-4 flex flex-wrap gap-5 text-brand underline">
        <Link to="/deals">Deals</Link><Link to="/payments">Payments</Link><Link to="/expenses">Expenses</Link><Link to="/reports">Reports</Link><Link to="/documents">Documents</Link><Link to="/settings">Settings</Link><Link to="/showcase">Showcase</Link><Link to="/matches">Matches</Link><Link to="/visits">Site visits</Link><Link to="/templates">Templates</Link><Link to="/requirements">Requirements</Link><Link to="/leads">Leads</Link><Link to="/submissions">Form submissions</Link>
      </div>
      {recent.length > 0 && <div className="mt-4"><h2 className="font-bold">Recent activity</h2>{recent.map((a) => <p key={a.id} className="truncate text-sm">{a.text}</p>)}</div>}
    </section>
  )
}
