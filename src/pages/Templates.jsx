import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../database/db.js'
import { defaults } from '../services/messageService.js'

export default function Templates() {
  const saved = useLiveQuery(() => db.settings.toArray(), [])
  if (!saved) return <p>Loading…</p>
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold">Message templates</h1>
      <p className="text-sm">Use {'{name}'} and {'{details}'}. Changes save when you leave the box.</p>
      {Object.entries(defaults).map(([kind, text]) => (
        <label key={kind} className="block">{kind}
          <textarea rows="3" className="w-full rounded border bg-white p-3" defaultValue={saved.find((s) => s.key === 'template:' + kind)?.value || text}
            onBlur={(e) => db.settings.put({ key: 'template:' + kind, value: e.target.value })} />
        </label>
      ))}
    </section>
  )
}
