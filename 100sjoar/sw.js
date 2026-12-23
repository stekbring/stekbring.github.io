/* 100 sjöar – sparar sidan så att den fungerar utan täckning. Nätet först, sparad kopia om nätet saknas. */
const V='sjoar-v1',CORE=['./','index.html','stil.css','app.js','data.js','relief.webp','overpass.woff2','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('sjoar-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith((async()=>{const c=await caches.open(V);
    try{const t=new AbortController,id=setTimeout(()=>t.abort(),4000),r=await fetch(e.request,{signal:t.signal});clearTimeout(id);if(r.ok)c.put(e.request,r.clone());return r}
    catch{return await c.match(e.request,{ignoreSearch:true})||Response.error()}})());
});
