import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../database/db.js'

export const read = (file) => new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = fail; r.readAsDataURL(file) })

export default function Files({ propertyId, customerId, kind }) {
  const files = useLiveQuery(() => (propertyId ? db.files.where('propertyId').equals(propertyId) : db.files.where('customerId').equals(customerId).filter((f) => f.kind === kind)).toArray(), [propertyId, customerId, kind]) ?? []
  async function add(e) {
    const input = e.target
    for (const f of input.files) {
      if (f.size > 20e6) { alert(`${f.name} is over 20 MB`); continue }
      try { await db.files.add({ propertyId, customerId, kind, name: f.name, type: f.type, data: await read(f) }) } catch { alert('Could not save. Storage may be full.') }
    }
    input.value = ''
  }
  return (
    <div className="mt-2 text-sm">
      {files.map((f) => <div key={f.id} className="mb-2">
        {f.type.startsWith('video') && <video src={f.data} controls className="max-h-48 w-full" />}
        {f.type.startsWith('image') && <img src={f.data} alt={f.name} className="max-h-40 rounded" />}
        <a href={f.data} download={f.name} className="underline">{f.name}</a>
        <button className="ml-3 text-red-600" onClick={() => confirm('Delete this file?') && db.files.delete(f.id)}>Remove</button>
      </div>)}
      <label>{kind ? 'Add image or PDF' : 'Add videos or documents'} (20 MB each)<input type="file" accept="video/*,.pdf,.doc,.docx,image/*" multiple onChange={add} /></label>
    </div>
  )
}
