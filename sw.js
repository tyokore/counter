const CACHE='hana-counter-v0.4.3';
const ASSETS=['./','./index.html','./style.css?v=0.4.3','./app.js?v=0.4.3','./manifest.webmanifest','./manifest.webmanifest?v=0.4.3','./counter-log-icon-192.png','./counter-log-icon-512.png','./counter-log-icon-maskable.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('hana-counter-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==self.location.origin)return;
 // Explicit version and update checks must always use the network.
 if(url.searchParams.has('_hana_check')||url.pathname.endsWith('/version.json')){e.respondWith(fetch(e.request,{cache:'no-store'}));return}
 if(url.searchParams.has('_hana_upgrade')){e.respondWith(fetch(e.request,{cache:'no-store'}).catch(()=>caches.match('./index.html').then(r=>r||Response.error())));return}
 e.respondWith(fetch(e.request).catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==='navigate'?caches.match('./index.html'):Response.error()))))
});
