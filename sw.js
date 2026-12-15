/* Union Consult PWA service worker — v14.1
   الصفحة الرئيسية دائمًا من الشبكة أولًا (علشان التحديثات توصل فورًا)، والكاش للأوفلاين فقط. */
const CACHE='uc-v14.1';
const ASSETS=[
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './favicon-32.png'
];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()).catch(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  let url;try{url=new URL(req.url)}catch(_){return}
  if(url.origin!==location.origin)return;               // Firebase وغيره: مباشرة من الشبكة
  const isPage=req.mode==='navigate'||/\/(index\.html)?$/.test(url.pathname)||/\.(html|js|webmanifest)$/.test(url.pathname);
  if(isPage){
    // الشبكة أولًا (بدون كاش المتصفح) ثم الكاش لو أوفلاين
    e.respondWith(
      fetch(req,{cache:'no-store'}).then(res=>{
        if(res&&res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{})}
        return res;
      }).catch(()=>caches.match(req).then(c=>c||caches.match('./index.html')||caches.match('./')))
    );
    return;
  }
  // الصور والأيقونات: كاش أولًا مع تحديث في الخلفية
  e.respondWith(
    caches.match(req).then(cached=>{
      const net=fetch(req).then(res=>{
        if(res&&res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{})}
        return res;
      }).catch(()=>cached);
      return cached||net;
    })
  );
});
