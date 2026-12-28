const C='fan-v1',SHELL=['./','index.html','app.js','tts.js','manifest.json','icon-192.png','icon-512.png'];
self.oninstall=e=>e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>skipWaiting()));
self.onactivate=e=>e.waitUntil(clients.claim());
self.onfetch=e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith('http'))return;
 const own=new URL(r.url).origin===location.origin;
 const net=()=>fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(C).then(c=>c.put(r,copy)).catch(()=>{})}return res});
 e.respondWith(own?net().catch(()=>caches.match(r)):caches.match(r).then(h=>h||net()))};
