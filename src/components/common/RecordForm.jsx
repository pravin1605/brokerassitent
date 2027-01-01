import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { symbol } from '../../utils/format.js'

const refs = ['customer', 'property', 'deal', 'owner']
function rule(label, type, required) {
  if (type === 'number' || refs.includes(type))
    return z.string().refine((v) => !required || v !== '', `${label} is required`).refine((v) => !v || Number(v) >= 0, 'Cannot be negative').transform((v) => v && Number(v))
  let s = z.string().trim()
  if (required) s = s.min(1, `${label} is required`)
  if (type === 'tel') s = s.refine((v) => !v || /^[6-9]\d{9}$/.test(v), 'Enter 10 digits')
  return s
}

export default function RecordForm({ fields, record, options, onSave, withPhotos, withDocs, onCancel }) {
  const schema = z.object(Object.fromEntries(fields.map(([n, l, t = 'text', req]) => [n, rule(l, t, req)])))
    .refine((d) => !d.minBudget || d.maxBudget >= d.minBudget, { path: ['maxBudget'], message: 'Below minimum budget' })
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: Object.fromEntries(fields.map(([n, , t]) => [n, String(record[n] ?? (Array.isArray(t) ? t[0] : ''))])),
  })
  return (
    <form onSubmit={handleSubmit((d, e) => onSave({ ...record, ...d }, e.target.elements))} noValidate className="space-y-3">
      {fields.map(([n, label, type = 'text']) => (
        <label key={n} className="block text-sm font-medium">{label.replace('₹', symbol)}
          {Array.isArray(type) || refs.includes(type) ? (
            <select {...register(n)}>
              {refs.includes(type) ? [<option key="" value="">Choose</option>, ...options[type].map(([id, text]) => <option key={id} value={id}>{text}</option>)]
                : type.map((o) => <option key={o}>{o}</option>)}
            </select>
          ) : type === 'textarea' ? <textarea {...register(n)} /> : <input type={type} step="any" {...register(n)} />}
          {errors[n] && <span role="alert" className="text-red-600">{errors[n].message}</span>}
        </label>
      ))}
      {withPhotos && <label className="block text-sm font-medium">Property photos<input name="photos" type="file" accept="image/*" multiple /></label>}
      {withDocs && <fieldset className="card space-y-2 p-3"><legend className="font-bold">Photo and documents</legend>
        {['Photo', 'PAN card', 'Masked Aadhaar', 'Other'].map((k) => <label key={k} className="block text-sm">{k}<input name={k} type="file" accept="image/*,.pdf" /></label>)}
        <label className="block text-sm"><input type="checkbox" name="consent" /> Customer agreed to me keeping these documents</label>
      </fieldset>}
      <button disabled={isSubmitting} className="btn">Save</button>
      <button type="button" onClick={onCancel} className="px-5 py-3">Cancel</button>
    </form>
  )
}
