import { useState } from 'react'
import { date } from '../utils/format.js'
import { useLiveQuery } from 'dexie-react-hooks'
import { read } from '../components/common/Files.jsx'
import { prefs, setPref } from '../utils/format.js'
import { hash } from '../components/common/Lock.jsx'
import { encrypt, decrypt } from '../services/cryptoService.js'
import { db } from '../database/db.js'
import { exportBackup, readBackup, restore, download } from '../services/backupService.js'

export default function Settings() {
  const saved = useLiveQuery(() => db.settings.toArray(), [])
  const [ready, setReady] = useState(null)
  if (!saved) return <p>Loading…</p>
  const value = (key) => saved.find((s) => s.key === key)?.value ?? ''
  async function backup() {
    const password = prompt('Set a backup password (8 or more characters). If you forget it, the backup cannot be opened.')
    if (!password || password.length < 8) return alert('Backup cancelled: use 8 or more characters')
    const text = await encrypt(await exportBackup(), password)
    const name = `broker-backup-${new Date().toLocaleDateString('en-CA')}.txt`
    download(text, name)
    setReady(new File([text], name, { type: 'text/plain' }))
    await db.settings.put({ key: 'lastBackupAt', value: Date.now() })
    await db.settings.put({ key: 'lastBackup', value: new Date().toLocaleString('en-IN') })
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
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold">Settings</h1>
      {['Business name', 'Broker name', 'Phone', 'Address'].map((k) => (
        <label key={k} className="block">{k}
          <input className="w-full rounded border bg-white p-3" defaultValue={value(k)} onBlur={(e) => db.settings.put({ key: k, value: e.target.value })} />
        </label>
      ))}
      <label className="block">Logo<input type="file" accept="image/png" onChange={async (e) => { const f = e.target.files[0]; if (!f) return; if (f.size > 5e5) return alert('Use a PNG under 500 KB'); await db.settings.put({ key: 'logo', value: await read(f) }) }} /></label>
      {value('logo') && <img src={value('logo')} alt="Logo" className="h-16" />}
      {[['theme', 'Theme', ['light', 'dark']], ['currency', 'Currency (display only, no conversion)', ['INR', 'USD', 'AED']], ['dateStyle', 'Date format', ['short', 'long']]].map(([k, l, opts]) => (
        <label key={k} className="block">{l}<select value={prefs[k]} onChange={(e) => setPref(k, e.target.value)}>{opts.map((o) => <option key={o}>{o}</option>)}</select></label>))}
      <h2 className="font-bold">Google Forms</h2>
      {[['googleClientId', 'Google Client ID'], ['sheetId', 'Spreadsheet ID'], ['ownerForm', 'Owner form link'], ['tenantForm', 'Tenant form link']].map(([k, l]) => (
        <label key={k} className="block">{l}<input defaultValue={value(k)} onBlur={(e) => db.settings.put({ key: k, value: e.target.value.trim() })} /></label>))}
      <h2 className="font-bold">Automation and security</h2>
      <label className="block">Auto follow-up for new customers<select value={prefs.autoDays} onChange={(e) => setPref('autoDays', Number(e.target.value))}>{[[0, 'Off'], [1, 'After 1 day'], [3, 'After 3 days'], [7, 'After 7 days']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <button className="block underline" onClick={async () => { const p = prompt('New PIN, 4 to 8 digits. Leave empty to turn off.'); if (p === null) return; if (p && !/^\d{4,8}$/.test(p)) return alert('Use 4 to 8 digits'); setPref('pin', p ? await hash(p) : '') }}>{prefs.pin ? 'Change or remove app PIN' : 'Set app PIN'}</button>
      <button className="block underline" onClick={async () => { const ok = await navigator.storage?.persist?.(); const e = await navigator.storage?.estimate?.(); alert(`${ok ? 'Storage is protected from automatic cleanup.' : 'Browser did not grant protected storage.'} Used ${Math.round((e?.usage ?? 0) / 1e6)} MB.`) }}>Protect storage and show space used</button>
      <h2 className="font-bold">Backup</h2>
      <p>Last backup: {value('lastBackup') || 'never'}. Save the file to Google Drive or a computer.</p>
      <button onClick={backup} className="rounded bg-brand px-5 py-3 text-white">Download backup</button>
      {ready && navigator.canShare?.({ files: [ready] }) && <button className="btn" onClick={() => navigator.share({ files: [ready] }).catch(() => {})}>Send backup to Google Drive</button>}
      <label className="block">Restore from file <input type="file" accept=".json,.txt" onChange={load} /></label>
    </section>
  )
}
