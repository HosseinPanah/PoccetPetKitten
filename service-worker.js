const CACHE='pocet-pet-kitten-v2';
const FILES=['./','./index.html','./style.css','./manifest.webmanifest','./src/main.js','./src/data.js','./src/simulation.js','./src/storage.js','./src/renderer.js','./src/audio.js','./assets/animations.json','./assets/room-tilemap.json',
 ...['bedroom','tortoiseshell','calico','british','sphynx','icon-192','icon-512','bed','food','water','toilet','play','pet','heart','happy','energy','clean','book','settings'].map(x=>'./assets/'+x+'.png')];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('pocet-pet-kitten-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).catch(()=>e.request.mode==='navigate'?caches.match('./index.html'):Response.error())))
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(w=>w.length?w[0].focus():self.clients.openWindow('./')))});


