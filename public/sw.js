const version='potato-v14',files=['/offline.html','/style.css','/font.woff2','/potato.svg']
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('potato-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin!==location.origin||u.pathname.startsWith('/api/')||e.request.method!=='GET')return
 if(e.request.mode==='navigate'||files.includes(u.pathname))e.respondWith(fetch(e.request).catch(()=>caches.match(e.request.mode==='navigate'?'/offline.html':u.pathname)))
})