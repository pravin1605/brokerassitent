import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../database/db.js'

export async function shrink(file) {
  const img = await createImageBitmap(file)
  const scale = Math.min(1, 1200 / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = img.width * scale; c.height = img.height * scale
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.75)
}
export async function addPhotos(propertyId, files) {
  try { for (const f of files) await db.photos.add({ propertyId, data: await shrink(f) }) }
  catch { alert('A photo could not be saved. Try a JPG or PNG.') }
}
async function share(photos) {
  const files = await Promise.all(photos.map(async (p, i) => new File([await (await fetch(p.data)).blob()], `photo-${i + 1}.jpg`, { type: 'image/jpeg' })))
  if (!navigator.canShare?.({ files })) return alert('Photo sharing is not supported in this browser.')
  navigator.share({ files }).catch(() => {})
}

export default function Photos({ propertyId, readOnly }) {
  const photos = useLiveQuery(() => db.photos.where('propertyId').equals(propertyId).toArray(), [propertyId]) ?? []
  return (
    <div className="mt-2 text-sm">
      <div className="flex gap-2 overflow-x-auto">
        {photos.map((p) => <div key={p.id} className="shrink-0">
          <img src={p.data} alt="Property" className="h-28 rounded" />
          {!readOnly && <button className="text-red-600" onClick={() => confirm('Delete this photo?') && db.photos.delete(p.id)}>Remove</button>}
        </div>)}
      </div>
      {photos.length > 0 && <button className="underline" onClick={() => share(photos)}>Share photos</button>}
      {!readOnly && <label className="block">Add photos <input type="file" accept="image/*" multiple onChange={async (e) => { const input = e.target; await addPhotos(propertyId, input.files); input.value = '' }} /></label>}
    </div>
  )
}
