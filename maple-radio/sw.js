const C="maple-radio-v6",F=["./","index.html","style.css","stations.js","player.js","alarm.js","dial.js","app.js","manifest.webmanifest","icon.svg","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(u.origin!==location.origin)return; // never touch streams or APIs
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)));
});
self.addEventListener("notificationclick",e=>{
  e.notification.close();const act=e.action;
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(l=>{
    if(l.length){l[0].focus();if(act)l[0].postMessage(act);return}
    return clients.openWindow("./");
  }));
});
