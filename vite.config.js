import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
// Writes sw.js with the list of built files, so the app opens offline.
const offline = { name: 'offline', generateBundle(_, bundle) {
  const files = ['/', '/manifest.json', ...Object.keys(bundle).map((f) => '/' + f)]
  this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const C='app-${Date.now()}', F=${JSON.stringify(files)}
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x))))))
self.addEventListener('fetch',e=>{const u=new URL(e.request.url)
if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return
e.respondWith(caches.match(e.request.mode==='navigate'?'/':e.request,{ignoreVary:true}).then(r=>r||fetch(e.request)))})` })
} }
export default defineConfig({ plugins: [react(), tailwindcss(), offline] })
