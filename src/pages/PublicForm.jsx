import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { config } from '../config.js'

const fields = [['name','Your name'],['mobile','Mobile','tel'], ...config.requirements.fields.slice(1)]

export default function PublicForm() {
  const { token } = useParams()
  const [note, setNote] = useState('')
  const [done, setDone] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const body = JSON.stringify({ token, data: Object.fromEntries(new FormData(e.target)) })
    try {
      const res = await fetch('/api/forms', { method: 'PUT', body })
      if (res.ok) return setDone(true)
      setNote((await res.json()).error)
    } catch { setNote('Could not send. Check your internet and try again.') }
  }
  if (done) return <p className="p-6">Thank you. Your requirements have been sent.</p>
  return (
    <form onSubmit={submit} className="mx-auto max-w-md space-y-3 p-4">
      <h1 className="text-2xl font-bold">Your property requirements</h1>
      {fields.map(([n, label, type = 'text', required]) => (
        <label key={n} className="block">{label}
          {Array.isArray(type)
            ? <select name={n} className="w-full rounded border bg-white p-3">{type.map((o) => <option key={o}>{o}</option>)}</select>
            : <input name={n} type={type === 'textarea' ? 'text' : type} required={required || n === 'name' || n === 'mobile'} pattern={n === 'mobile' ? '[6-9][0-9]{9}' : undefined} min="0" maxLength="300" className="w-full rounded border bg-white p-3" />}
        </label>
      ))}
      <p role="alert">{note}</p>
      <button className="rounded bg-brand px-5 py-3 text-white">Send requirements</button>
    </form>
  )
}
