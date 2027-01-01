import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../database/db.js'
import { kinds, draft, toPdf } from '../services/documentService.js'

export default function Documents() {
  const [params] = useSearchParams()
  const [kind, setKind] = useState(params.get('kind') || 'Property brochure')
  const [text, setText] = useState('')
  const rows = useLiveQuery(async () => {
    const names = Object.fromEntries((await db.customers.toArray()).map((c) => [c.id, c.name]))
    return (await db[kinds[kind]].toArray()).map((r) => ({ r, label: r.title ?? `#${r.id} ${names[r.customerId] ?? r.paidAt ?? ''}` }))
  }, [kind]) ?? []
  const logo = useLiveQuery(() => db.settings.get('logo'), [])?.value
  const [pid, setPid] = useState(0)
  const photos = useLiveQuery(async () => kind === 'Property brochure' && pid ? (await db.photos.where('propertyId').equals(pid).toArray()).map((p) => p.data) : [], [kind, pid]) ?? []
  useEffect(() => {
    const id = Number(params.get('id'))
    if (id) db[kinds[params.get('kind')]].get(id).then((r) => draft(params.get('kind'), r)).then(setText).catch(() => {})
  }, [params])
  const file = () => new File([toPdf(text, logo, photos).output('blob')], 'document.pdf', { type: 'application/pdf' })
  const box = 'w-full rounded border bg-white p-3'
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold">Documents</h1>
      <select aria-label="Document type" className={box} value={kind} onChange={(e) => { setKind(e.target.value); setText('') }}>{Object.keys(kinds).map((k) => <option key={k}>{k}</option>)}</select>
      <select aria-label="Record" className={box} value="" onChange={(e) => (setPid(rows[e.target.value].r.id), draft(kind, rows[e.target.value].r).then(setText, () => alert('A linked record is missing')))}>
        <option value="">Choose a record</option>{rows.map((x, i) => <option key={x.r.id} value={i}>{x.label}</option>)}
      </select>
      {text && <>
        <textarea aria-label="Preview" rows="16" className={box} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex gap-5 text-brand">
          <button onClick={() => toPdf(text, logo, photos).save(`${kind}.pdf`)}>Download PDF</button>
          <button onClick={() => { const f = file(); navigator.canShare?.({ files: [f] }) ? navigator.share({ files: [f] }).catch(() => {}) : alert('Sharing is not supported here. Download the PDF instead.') }}>Share</button>
        </div>
        <p className="text-sm">To print, open the downloaded PDF.</p>
      </>}
    </section>
  )
}
