import { useState } from 'react'
import { prefs } from '../../utils/format.js'

export const hash = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].join('.')

// A screen lock only. It does not encrypt the stored data.
export default function Lock({ children }) {
  const [open, setOpen] = useState(!prefs.pin)
  if (open) return children
  return (
    <form className="mx-auto max-w-xs space-y-3 p-6" onSubmit={async (e) => { e.preventDefault(); if (await hash(e.target.pin.value) === prefs.pin) setOpen(true); else alert('Wrong PIN') }}>
      <h1 className="text-2xl font-bold">Enter PIN</h1>
      <input name="pin" type="password" inputMode="numeric" aria-label="PIN" />
      <button className="btn">Open</button>
    </form>
  )
}
