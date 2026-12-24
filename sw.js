const CACHE="mahjong-local-v1";
const files=["./","index.html","style.css","game.js","engine.js","local-host.js","transport.js","pairing.js","qrcode.js","jsQR.js","dragon.png","icon.png","tile-drop-1.mp3","tile-drop-2.mp3","tile-pickup-1.mp3","manifest.webmanifest"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));});
