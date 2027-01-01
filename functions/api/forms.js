// Cloudflare Pages Function at /api/forms. Needs D1 binding DB and secret BROKER_KEY.
const reply = (body, status = 200) => Response.json(body, { status })

export async function onRequest({ request, env }) {
  const { method } = request
  const broker = env.BROKER_KEY && request.headers.get('x-broker-key') === env.BROKER_KEY
  if (method !== 'PUT' && !broker) return reply({ error: 'Wrong broker key' }, 401)
  if (method === 'GET') {
    const { results } = await env.DB.prepare('SELECT token, customer_id, data, status FROM forms WHERE data IS NOT NULL ORDER BY expires DESC LIMIT 100').all()
    return reply({ items: results })
  }
  const text = await request.text()
  if (text.length > 5000) return reply({ error: 'Too large' }, 413)
  let body
  try { body = JSON.parse(text) } catch { return reply({ error: 'Invalid data' }, 400) }

  if (method === 'POST') {
    const token = crypto.randomUUID()
    await env.DB.prepare('INSERT INTO forms (token, customer_id, expires) VALUES (?, ?, ?)')
      .bind(token, Number(body.customerId), Date.now() + 7 * 864e5).run()
    return reply({ token })
  }
  if (method === 'PATCH') {
    await env.DB.prepare('UPDATE forms SET status = ? WHERE token = ?').bind(body.status === 'Approved' ? 'Approved' : 'Rejected', body.token).run()
    return reply({ ok: true })
  }
  if (method !== 'PUT') return reply({ error: 'Not allowed' }, 405)

  const d = body.data ?? {}
  const keys = ['name','mobile','propertyType','transactionType','minBudget','maxBudget','location','bhk','minArea','possession','parking','floor','furnishing','loan','notes']
  const clean = Object.fromEntries(keys.map((k) => [k, String(d[k] ?? '').trim().slice(0, 300)]))
  const nums = ['minBudget','maxBudget','bhk','minArea']
  if (!clean.name || !/^[6-9]\d{9}$/.test(clean.mobile) || !clean.location || !(Number(clean.maxBudget) > 0) ||
      nums.some((k) => !(Number(clean[k] || 0) >= 0))) return reply({ error: 'Please check the form' }, 400)
  nums.forEach((k) => { if (clean[k]) clean[k] = Number(clean[k]) })
  // Only an unused, unexpired link can be filled, so a second send is refused.
  const r = await env.DB.prepare('UPDATE forms SET data = ? WHERE token = ? AND data IS NULL AND expires > ?')
    .bind(JSON.stringify(clean), String(body.token), Date.now()).run()
  return r.meta.changes ? reply({ ok: true }) : reply({ error: 'This link has expired or was already used' }, 410)
}
