// Hors-ligne : réseau d'abord (pour recevoir les mises à jour), cache sinon.
const CACHE = "etiquettes-v25";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon.svg", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "vendor/zxing-library-0.21.3.min.js", "vendor/jspdf-2.5.2.umd.min.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // Paquets photos (Worker hibiscan-photos) : adresse versionnée, donc cache d'abord, gardés hors connexion
  if (/\/p\/[^/]+\/p\d+\.bin$/.test(new URL(e.request.url).pathname)) {
    e.respondWith(caches.open("hibiscan-photos").then(c => c.match(e.request).then(m => m || fetch(e.request).then(r => {
      if (r.ok) c.put(e.request, r.clone()); return r; }))));
    return;
  }
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
