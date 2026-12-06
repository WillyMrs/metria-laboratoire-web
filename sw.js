/* MÉTRIA Web — fonctionnement hors ligne.
 * Réseau d'abord (pour toujours servir la dernière version publiée), cache en secours hors ligne. */
const CACHE = "metria-v51";
const FILES = ["./", "index.html", "metria-core.js", "catalogue.js", "css/design.css", "fonts/archivo-latin.woff2", "js/pieces.js", "js/surfaces.js", "js/consommation.js", "js/rapport-pdf.js", "js/releves.js", "js/demarrage.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "vendor/jspdf-2.5.1.umd.min.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // cache "no-cache" : toujours revalider auprès du serveur (GitHub Pages autorise 10 min de cache navigateur, ce qui servait l'ancienne version)
  e.respondWith(fetch(req, { cache: "no-cache" }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match("index.html"))));
});
