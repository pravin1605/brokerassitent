import { Link } from 'react-router-dom'
import { money } from '../../utils/format.js'

export default function PropertyCard({ p, owner, photo, video }) {
  return (
    <Link to={`/properties/${p.id}`} className="card block overflow-hidden bg-white">
      {photo ? <img src={photo} alt={p.title} className="aspect-video w-full object-cover" />
        : video ? <video src={video} muted playsInline preload="metadata" className="aspect-video w-full object-cover" />
        : <div className="grid aspect-video place-items-center bg-brand/10">No photo yet</div>}
      <div className="p-3">
        <div className="flex justify-between gap-2"><strong className="text-lg">{money(p.price)}</strong><span className="text-sm">{p.status}</span></div>
        <p className="font-bold">{p.bhk ? `${p.bhk} BHK` : p.propertyType} for {p.transactionType}</p>
        <p>{p.title}, {p.location}</p>
        <p className="text-sm">Owner: {owner || 'not added'}</p>
      </div>
    </Link>
  )
}
