const CACHE_VER='v7';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
// Drop only the old page copies (v5, v6). The 'cfg' cache is NOT a page cache: it holds the push server and token and the lock-screen
// privacy choice. The v6 worker deleted every cache but its own when it took over, which wiped 'cfg' too. Never do that again.
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys().then(ks=>Promise.all(ks.filter(k=>/^v\d+$/.test(k)&&k!==CACHE_VER).map(k=>caches.delete(k)))).catch(()=>{}).then(()=>self.clients.claim())
));
self.addEventListener('fetch',e=>{
if(e.request.method!=='GET')return;
// Always fetch HTML from network, fall back to cache only if offline
if(e.request.mode==='navigate'||e.request.url.endsWith('.html')||e.request.url.endsWith('/')){
// Keep one offline copy per page. Every update used to leave another full copy on the phone.
e.respondWith(fetch(e.request).then(r=>{if(r.ok){var c=r.clone(),path=new URL(e.request.url).pathname;caches.open(CACHE_VER).then(async cache=>{await cache.put(e.request,c);for(const k of await cache.keys())if(k.url!==e.request.url&&new URL(k.url).pathname===path)await cache.delete(k)}).catch(()=>{})}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
return}
});
// A private text is not put on the lock screen. The app keeps his choice in the "prefs" entry ("show", "private" or "all"),
// along with when a private moment was last going and the app's own way of telling a private text by its words.
// With no "prefs" entry yet (the app has not been opened since this was added) a text is shown as it always was.
function hidePreview(prefs,p,body,now){
  if(!prefs||prefs.preview==='show')return false;
  if(prefs.preview==='all')return true;
  try{
    if(p&&(p.private===true||p.priv===true))return true;// her server may say so itself
    if(now-(+prefs.privAt||0)<45*60000)return true;// it arrives while a private moment is still close
    return (prefs.patterns||[]).some(x=>new RegExp(x.s,x.f||'i').test(body));
  }catch{return true}// when it cannot be told, it is not shown
}
self.addEventListener('push',e=>e.waitUntil((async()=>{
 const at=Date.now();
 let title='New message',body='You have a new message',shown=false,visible=null,got=null,prefs=null;
 const windows=self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{visible=cs.some(w=>w.visibilityState==='visible')}).catch(()=>{});
 try{
  const c=await caches.open('cfg'),r=await c.match('cfg');
  if(r){
   const cfg=await r.json();
   const response=await fetch(cfg.server+'/peek?token='+encodeURIComponent(cfg.token),{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
   if(response.ok){const p=await response.json();got=p;if(p.name)title=p.name;if(p.last)body=p.last}
  }
 }catch{}
 try{const c=await caches.open('cfg'),r=await c.match('prefs');if(r)prefs=await r.json()}catch{}
 if(got&&got.last&&hidePreview(prefs,got,String(got.last),at))body='Sent you a message';
 try{
  await self.registration.showNotification(title,{body,icon:'icon-192.png',badge:'icon-192.png',tag:'msg',renotify:true});
  shown=true;
 }finally{
  await windows;
  try{const c=await caches.open('cfg');await c.put('last-push-179',new Response(JSON.stringify({at,visible,shown})))}catch{}
 }
})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});if(cs.length){return cs[0].focus()}return self.clients.openWindow('./')})())});
