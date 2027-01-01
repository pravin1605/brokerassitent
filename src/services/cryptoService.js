const b64 = (buf) => { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s) }
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
async function keyFrom(password, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
export async function encrypt(text, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(password, salt), new TextEncoder().encode(text))
  return JSON.stringify({ enc: 1, salt: b64(salt), iv: b64(iv), data: b64(data) })
}
export async function decrypt(text, password) {
  const e = JSON.parse(text)
  const out = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(e.iv) }, await keyFrom(password, bytes(e.salt)), bytes(e.data))
  return new TextDecoder().decode(out)
}
