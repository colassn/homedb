const version='personalos-spa-1'
const assets=['./style.css','./adaptive.css','./notes.css','./app.webmanifest','../icon-192.png','../icon-512.png'].map(p=>new URL(p,self.location).href)
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(c=>c.addAll(assets))))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
  const r=event.request
  if(r.method!=='GET')return
  if(r.mode==='navigate'&&r.url.startsWith(self.registration.scope)){
    event.respondWith(fetch(r).catch(()=>new Response('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><body style="background:#141419;color:white;font:18px system-ui;padding:10%"><h1>PersonalOS</h1><p>目前離線，連線後先可以安全載入私人資料。</p><a style="color:#84ddff" href="./home.html">重新連線</a>',{headers:{'Content-Type':'text/html; charset=utf-8'}})))
  }else if(assets.includes(r.url)){
    event.respondWith(fetch(r).catch(()=>caches.open(version).then(c=>c.match(r))))
  }
})
