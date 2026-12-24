// работа без сети: при связи всегда берём свежую версию, без связи — сохранённую копию. Записи (m4a) не сохраняем
const C="nahv-free-1",FILES=["./","index.html","config.js","words.js","kk.js","en.js","lessons/1.js","lessons/1-audio.js","sad.html","water.mp3","manifest.webmanifest","icon-192.png","../icon.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(FILES.map(f=>c.add(new Request(f,{cache:"reload"})).catch(()=>{})))))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("nahv-free-")&&x!=C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{const q=e.request,u=new URL(q.url),font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
 if(q.method!="GET"||q.headers.has("range")||u.pathname.endsWith(".m4a")||u.origin!=location.origin&&!font)return;
 const put=r=>{if(r.ok||r.type=="opaque"){const x=r.clone();caches.open(C).then(c=>c.put(q,x))}return r};
 // шрифты не меняются — сначала копия
 e.respondWith(font?caches.match(q).then(h=>h||fetch(q).then(put)):fetch(q).then(put).catch(()=>caches.match(q,{ignoreSearch:true}).then(h=>h||Response.error())))});
