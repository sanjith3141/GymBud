// Always tries the newest version first and falls back to the saved copy when offline.
// Workout logs are not kept here, so an update can never touch them.
const CACHE='twenty-weeks-v1';
const FILES=['./','./manifest.json','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('twenty-weeks-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url); if(r.method!=='GET'||u.origin!==location.origin) return;
  const key=r.mode==='navigate'?'./':r;
  const saved=()=>caches.open(CACHE).then(c=>c.match(key,{ignoreSearch:true}));
  const fresh=fetch(r,{cache:'no-cache'}).then(async res=>{ if(res.ok&&FILES.some(f=>new URL(f,self.registration.scope).pathname===u.pathname)){ const c=await caches.open(CACHE); await c.put(key,res.clone()); } return res; });
  e.waitUntil(fresh.catch(()=>{}));
  // a weak gym signal should not hold the app up: after 2.5 seconds use the saved copy
  const slow=new Promise(ok=>setTimeout(ok,2500)).then(saved).then(m=>m||fresh);
  e.respondWith(Promise.race([fresh,slow]).catch(()=>saved().then(m=>m||Response.error())));
});
