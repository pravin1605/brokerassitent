import Lock from '../common/Lock.jsx'
import { NavLink, Outlet } from 'react-router-dom'
import { Home, Users, Building2, BellRing, Settings as SettingsIcon } from 'lucide-react'

const links = [['/', 'Home', Home], ['/customers', 'Customers', Users],
  ['/properties', 'Properties', Building2], ['/follow-ups', 'Follow-ups', BellRing], ['/settings', 'Settings', SettingsIcon]]

export default function AppLayout() {
  return (
    <div className="min-h-dvh">
      <main className="mx-auto max-w-3xl p-4 pb-28"><Lock><Outlet /></Lock></main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 grid grid-cols-5 bg-white pb-[env(safe-area-inset-bottom)] shadow">
        {links.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end className={({ isActive }) =>
            `flex min-h-16 flex-col items-center justify-center text-xs ${isActive ? 'font-bold text-brand' : 'text-ink/60'}`}>
            <Icon size={22} aria-hidden />{label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
