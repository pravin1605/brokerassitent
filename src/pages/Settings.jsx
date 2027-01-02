import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Briefcase, Palette, Zap, ShieldCheck, DatabaseBackup, Link2, HelpCircle, Info } from 'lucide-react'
import { db } from '../database/db.js'
import { read } from '../components/common/Files.jsx'
import { hash } from '../components/common/Lock.jsx'
import { exportBackup, readBackup, restore, download } from '../services/backupService.js'
import { encrypt, decrypt } from '../services/cryptoService.js'
import { prefs, setPref, date } from '../utils/format.js'

const Section = ({ Icon, title, hint, children }) => (
  <details className="card bg-white p-4">
    <summary className="flex items-center gap-3"><span className="rounded-xl bg-brand/15 p-2 text-brand"><Icon size={22} /></span><span><b className="block">{title}</b><span className="text-xs opacity-60">{hint}</span></span></summary>
    <div className="mt-3 space-y-3">{children}</div>
  </details>
)
const guide = [
  ['Start', 'Fill Business profile, set a PIN and take your first backup.'],
  ['Every morning', 'Open Home and clear “To do now”. After WhatsApp, pick the next follow-up.'],
  ['New property', 'Home > Property. Add details, owner and photos.'],
  ['New customer', 'Use Paste msg or Customer, then add their requirement under Needs.'],
  ['Online forms', 'Form inbox > share a link > Refresh from Google > Approve.'],
  ['Send options', 'Matches > tick > Share. For photos, open a property and tap Share.'],
  ['Closing', 'Add a Deal and set it to Closed. Then record Payments and print the receipt.'],
  ['Weekly', 'Download a backup and keep it outside the phone.'],
]

export default function Settings() {
  const saved = useLiveQuery(() => db.settings.toArray(), [])
  const [ready, setReady] = useState(null)
  if (!saved) return <p>Loading…</p>
  const value = (key) => saved.find((s) => s.key === key)?.value ?? ''
  const field = (k, label) => <label key={k} className="block text-sm">{label}<input defaultValue={value(k)} onBlur={(e) => db.settings.put({ key: k, value: e.target.value.trim() })} /></label>
  const choose = (k, label, opts) => <label className="block text-sm">{label}<select value={prefs[k]} onChange={(e) => setPref(k, k === 'autoDays' ? Number(e.target.value) : e.target.value)}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>

  async function backup() {
    const password = prompt('Set a backup password (8 or more characters). Without it the backup cannot be opened.')
    if (!password || password.length < 8) return alert('Backup cancelled: use 8 or more characters')
    const text = await encrypt(await exportBackup(), password)
    const name = `broker-backup-${new Date().toLocaleDateString('en-CA')}.txt`
    download(text, name)
    setReady(new File([text], name, { type: 'text/plain' }))
    await db.settings.put({ key: 'lastBackupAt', value: Date.now() })
  }
  async function load(e) {
    const input = e.target
    try {
      let text = await input.files[0].text()
      if (JSON.parse(text).enc) text = await decrypt(text, prompt('Backup password') ?? '').catch(() => { throw new Error('Wrong password or damaged file') })
      const b = readBackup(text)
      if (confirm(`Replace ALL current data with the backup of ${date(b.date, true)}?`)) { await restore(b); alert('Restored') }
    } catch (err) { alert(err.message) }
    input.value = ''
  }
  async function setPin() {
    const p = prompt('New PIN, 4 to 8 digits. Leave empty to turn off.')
    if (p === null) return
    if (p && !/^\d{4,8}$/.test(p)) return alert('Use 4 to 8 digits')
    setPref('pin', p ? await hash(p) : '')
  }
  async function protect() {
    const ok = await navigator.storage?.persist?.()
    const e = await navigator.storage?.estimate?.()
    alert(`${ok ? 'Storage is protected from automatic cleanup.' : 'Protected storage was not granted.'} Used ${Math.round((e?.usage ?? 0) / 1e6)} MB.`)
  }
  const last = value('lastBackupAt')
  return (
    <section className="space-y-3">
      <header className="hero"><h1 className="text-2xl font-bold">Settings</h1><p className="text-sm">{value('Business name') || 'Set up your business'} · Last backup: {last ? date(last) : 'never'}</p></header>
      <Section Icon={HelpCircle} title="How to use" hint="Step by step guide">
        <ol className="space-y-2">{guide.map(([t, text], i) => <li key={t} className="text-sm"><b>{i + 1}. {t}:</b> {text}</li>)}</ol>
      </Section>
      <Section Icon={Briefcase} title="Business profile" hint="Shown on documents">
        {['Business name', 'Broker name', 'Phone', 'Address'].map((k) => field(k, k))}
        <label className="block text-sm">Logo (PNG)<input type="file" accept="image/png" onChange={async (e) => { const f = e.target.files[0]; if (!f) return; if (f.size > 5e5) return alert('Use a PNG under 500 KB'); await db.settings.put({ key: 'logo', value: await read(f) }) }} /></label>
        {value('logo') && <img src={value('logo')} alt="Logo" className="h-16" />}
      </Section>
      <Section Icon={Palette} title="Appearance" hint="Theme, currency, date">
        {choose('theme', 'Theme', [['light', 'Light'], ['dark', 'Dark']])}
        {choose('currency', 'Currency (no conversion)', [['INR', '₹ INR'], ['USD', '$ USD'], ['AED', 'AED']])}
        {choose('dateStyle', 'Date format', [['short', 'Short'], ['long', 'Long']])}
      </Section>
      <Section Icon={Zap} title="Automation" hint="Follow-up rules">
        {choose('autoDays', 'Auto follow-up for new customers', [[0, 'Off'], [1, 'After 1 day'], [3, 'After 3 days'], [7, 'After 7 days']])}
      </Section>
      <Section Icon={Link2} title="Google Forms" hint="Links and connection">
        {field('googleClientId', 'Google Client ID')}{field('sheetId', 'Spreadsheet ID')}{field('ownerForm', 'Owner form link')}{field('tenantForm', 'Tenant form link')}
      </Section>
      <Section Icon={ShieldCheck} title="Security" hint="PIN and storage">
        <button className="btn bg-brand" onClick={setPin}>{prefs.pin ? 'Change or remove PIN' : 'Set app PIN'}</button>
        <p className="text-xs opacity-60">The PIN locks the screen. It does not encrypt stored data.</p>
        <button className="underline" onClick={protect}>Protect storage and show space used</button>
      </Section>
      <Section Icon={DatabaseBackup} title="Backup and restore" hint="Keep your data safe">
        <button className="btn bg-brand" onClick={backup}>Download backup</button>
        {ready && navigator.canShare?.({ files: [ready] }) && <button className="btn" onClick={() => navigator.share({ files: [ready] }).catch(() => {})}>Send to Google Drive</button>}
        <label className="block text-sm">Restore from file<input type="file" accept=".json,.txt" onChange={load} /></label>
      </Section>
      <Section Icon={Info} title="About" hint="Broker Assistant">
        <p className="text-sm">Your records are stored on this device. Clearing browser data erases them. WhatsApp messages are sent only when you press Send.</p>
      </Section>
    </section>
  )
}
