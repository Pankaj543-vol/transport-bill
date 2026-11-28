// ট্রান্সপোর্ট বিল — অফলাইন ও নিজে থেকে আপডেট
var VERSION='tb-4fc38fcdf2';
var FILES=["./", "index.html", "app.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "vendor/html2canvas.min.js", "vendor/jspdf.umd.min.js", "fonts/fonts.css", "vendor/qrcode.js", "vendor/xlsx.mini.min.js", "fonts/hind-siliguri-bengali-400-normal.woff2", "fonts/hind-siliguri-bengali-500-normal.woff2", "fonts/hind-siliguri-bengali-600-normal.woff2", "fonts/hind-siliguri-bengali-700-normal.woff2", "fonts/hind-siliguri-latin-400-normal.woff2", "fonts/hind-siliguri-latin-500-normal.woff2", "fonts/hind-siliguri-latin-600-normal.woff2", "fonts/hind-siliguri-latin-700-normal.woff2"];
self.addEventListener('install',function(e){ e.waitUntil(caches.open(VERSION).then(function(c){ return c.addAll(FILES.map(function(u){ return new Request(u,{cache:'reload'}); })); }).then(function(){ return self.skipWaiting(); })); });
self.addEventListener('activate',function(e){ e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){return k!==VERSION;}).map(function(k){return caches.delete(k);})); }).then(function(){ return self.clients.claim(); })); });
self.addEventListener('fetch',function(e){
  var req=e.request; if(req.method!=='GET') return;
  var url=new URL(req.url); if(url.origin!==location.origin) return;
  var isPage=req.mode==='navigate';
  if(isPage){
    e.respondWith(fetch(req,{cache:'no-store'}).then(function(r){ var cp=r.clone(); caches.open(VERSION).then(function(c){ c.put('./',cp); }); return r; }).catch(function(){ return caches.match('./').then(function(r){ return r||caches.match('index.html'); }); }));
    return; }
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(function(r){ return r||fetch(req); }));
});
