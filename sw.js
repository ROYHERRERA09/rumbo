/* Primero la red y, sin conexión, la última copia guardada */
const C='rumbo-v3',F=['./','index.html','manifest.json','icono-192.png','css/fuentes.css','css/styles.css','css/nube.css','js/app.js','js/nube.js','js/firebase-app-compat.js','js/firebase-auth-compat.js','js/firebase-firestore-compat.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('rumbo-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
 e.respondWith((e.request.mode==='navigate'?fetch(e.request):fetch(e.request,{cache:'no-cache'})).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(C).then(x=>x.put(e.request,c)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()))))});
