// Bewaart de app op de telefoon, zodat hij ook zonder bereik opent
const CACHE="platenkast-v1";
const FB="https://www.gstatic.com/firebasejs/10.12.2/firebase-";
const VAST=["./","index.html","apple-touch-icon.png","achtergrond.webp",FB+"app.js",FB+"auth.js",FB+"firestore.js",
  "https://cdn.jsdelivr.net/npm/barcode-detector@3.2.4/dist/iife/ponyfill.js"];
const BUITEN=["www.gstatic.com","cdn.jsdelivr.net","fastly.jsdelivr.net","fonts.googleapis.com","fonts.gstatic.com","i.imgur.com"];

self.addEventListener("install",e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(VAST.map(u=>c.add(u)))));
});
self.addEventListener("activate",e=>e.waitUntil(clients.claim()));

self.addEventListener("fetch",e=>{
  const req=e.request, url=new URL(req.url);
  const eigen=url.origin===location.origin;
  if(req.method!=="GET"||url.pathname.startsWith("/__/")||(!eigen&&!BUITEN.includes(url.hostname)))return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const bewaard=await cache.match(req,{ignoreSearch:req.mode==="navigate"});
    if(!eigen&&bewaard)return bewaard;
    const net=fetch(req).then(r=>{
      if(r.ok||r.type==="opaque")cache.put(req,r.clone()).catch(()=>{});
      return r;
    });
    if(!bewaard)return net;
    // Eigen bestanden: eerst het netwerk, na 3 seconden de bewaarde versie
    return Promise.race([net.catch(()=>bewaard),new Promise(ok=>setTimeout(()=>ok(bewaard),3000))]);
  })());
});
