const CACHE_VER='v3';
self.addEventListener('install',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!=='cfg').map(k=>caches.delete(k)))));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
// Always fetch HTML from network, fall back to cache only if offline
if(e.request.mode==='navigate'||e.request.url.endsWith('.html')||e.request.url.endsWith('/')){
e.respondWith(fetch(e.request).then(r=>{var c=r.clone();caches.open(CACHE_VER).then(cache=>cache.put(e.request,c));return r}).catch(()=>caches.match(e.request)));
return}
});
self.addEventListener('push',e=>{e.waitUntil((async()=>{let title='New message',body='You have a new message';try{const c=await caches.open('cfg');const r=await c.match('cfg');if(r){const cfg=await r.json();const p=await (await fetch(cfg.server+'/peek?token='+encodeURIComponent(cfg.token))).json();if(p.name)title=p.name;if(p.last)body=p.last}}catch(err){}await self.registration.showNotification(title,{body,icon:'icon-192.png',badge:'icon-192.png',tag:'msg',renotify:true})})())});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});if(cs.length){return cs[0].focus()}return self.clients.openWindow('./')})())});
