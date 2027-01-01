const C='cm-29';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','sc.js','lzma.js','pages.js','model3d.js','scw.js','csv.js','actions.js','audio.js','apk.js','sign.js','tools.js','sctx.js','odin.js'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!(e.request.url.startsWith(self.location.origin)||e.request.url.startsWith('https://cdn.jsdelivr.net/')))return;
e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(C).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))))});
