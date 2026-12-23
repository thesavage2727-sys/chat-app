const CACHE_VER='v4';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
if(e.request.method!=='GET')return;
// Always fetch HTML from network, fall back to cache only if offline
if(e.request.mode==='navigate'||e.request.url.endsWith('.html')||e.request.url.endsWith('/')){
// Keep one offline copy per page. Every update used to leave another full copy on the phone.
e.respondWith(fetch(e.request).then(r=>{if(r.ok){var c=r.clone(),path=new URL(e.request.url).pathname;caches.open(CACHE_VER).then(async cache=>{await cache.put(e.request,c);for(const k of await cache.keys())if(k.url!==e.request.url&&new URL(k.url).pathname===path)await cache.delete(k)}).catch(()=>{})}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
return}
});
self.addEventListener('push',e=>e.waitUntil((async()=>{
 const at=Date.now();
 let title='New message',body='You have a new message',shown=false,visible=null;
 const windows=self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{visible=cs.some(w=>w.visibilityState==='visible')}).catch(()=>{});
 try{
  const c=await caches.open('cfg'),r=await c.match('cfg');
  if(r){
   const cfg=await r.json();
   const response=await fetch(cfg.server+'/peek?token='+encodeURIComponent(cfg.token),{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
   if(response.ok){const p=await response.json();if(p.name)title=p.name;if(p.last)body=p.last}
  }
 }catch{}
 try{
  await self.registration.showNotification(title,{body,icon:'icon-192.png',badge:'icon-192.png',tag:'msg',renotify:true});
  shown=true;
 }finally{
  await windows;
  try{const c=await caches.open('cfg');await c.put('last-push-179',new Response(JSON.stringify({at,visible,shown})))}catch{}
 }
})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});if(cs.length){return cs[0].focus()}return self.clients.openWindow('./')})())});
