// Offline-Start: speichert App, Wörterbuch, feste Aufnahmen und Symbole auf dem Gerät.
// build.cjs setzt VERSION (Prüfsumme des Builds) und FILES ein. Eine neue Version wird im Hintergrund
// geladen und ist beim nächsten Start aktiv. Der Lernstand liegt weiter in localStorage, der Abgleich
// mit GitHub (api.github.com) läuft immer direkt über das Netz und wird hier nicht zwischengespeichert.
const VERSION='manman-VERSION',FILES=FILES_LIST
self.addEventListener('install',e=>{
 e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',e=>{
 e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('manman-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
})
// Safari spielt Audio nur mit Teilantworten (206) ab, deshalb wird ein Range-Wunsch aus dem Zwischenspeicher bedient.
async function ranged(req,res){
 const m=/bytes=(\d*)-(\d*)/.exec(req.headers.get('range')||'')
 if(!m)return res
 const buf=await res.arrayBuffer(),size=buf.byteLength
 let start=m[1]?+m[1]:Math.max(0,size-(+m[2]||0)),end=m[1]&&m[2]?Math.min(+m[2],size-1):size-1
 if(start>=size||start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
 return new Response(buf.slice(start,end+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type')||'audio/mpeg','Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}})
}
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==location.origin||!url.href.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
  const cache=await caches.open(VERSION)
  const key=req.mode==='navigate'?new URL('./',self.registration.scope).href:url.origin+url.pathname
  const hit=await cache.match(key)
  if(hit)return req.headers.has('range')?ranged(req,hit):hit
  try{return await fetch(req)}
  catch(err){if(req.mode==='navigate'){const home=await cache.match(new URL('./',self.registration.scope).href);if(home)return home}throw err}
 })())
})
