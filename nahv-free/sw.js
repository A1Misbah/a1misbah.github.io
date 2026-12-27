// работа без сети: при связи берём свежую версию, без связи или если сеть молчит 4 с — сохранённую копию. Записи и видео (m4a, mp4) не сохраняем
const C="nahv-free-1",FILES=["./","index.html","config.js","words.js","uz.js","kk.js","en.js","ta.js","ta-sad.js","lessons/1.js","lessons/1-audio.js","sad.html","water.mp3","manifest.webmanifest","icon-192.png","../icon.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(FILES.map(f=>c.add(new Request(f,{cache:"reload"})).catch(()=>{})))))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("nahv-free-")&&x!=C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{const q=e.request,u=new URL(q.url),font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
 if(q.method!="GET"||q.headers.has("range")||/\.(m4a|mp4)$/.test(u.pathname)||u.origin!=location.origin&&!font)return;
 const put=r=>{if(r.ok||r.type=="opaque"){const x=r.clone();caches.open(C).then(c=>c.put(q,x))}return r};
 // шрифты не меняются — сначала копия
 if(font)return e.respondWith(caches.match(q).then(h=>h||fetch(q).then(put)));
 // no-cache: спрашиваем у сайта, не сменился ли файл; иначе браузер до 10 минут после выкладки отдаёт старый
 const net=fetch(q,font?{}:{cache:"no-cache"}).then(put);e.waitUntil(net.catch(()=>{}));
 e.respondWith(Promise.race([net,new Promise((_,no)=>setTimeout(no,4000))]).catch(()=>caches.match(q,{ignoreSearch:true}).then(h=>h||net)))});
