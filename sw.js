// ClioGuide: guarda la página para abrirla como app y sin conexión.
const CACHE = "clioguide-v6";
const BASE = [
  "./", "index.html", "manifest.webmanifest",
  "lib/d3.min.js", "lib/topojson-client.min.js", "lib/mundo.js", "lib/fuentes.css",
  "datos/personajes.js", "datos/fichas_extensas.js",
  "libro_icono_64.png", "libro_icono_180.png", "libro_icono_192.png", "libro_icono_512.png"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // La página: primero la red (para recibir actualizaciones), si no hay conexión, la copia guardada.
  if (req.mode === "navigate" || req.url.endsWith(".webmanifest")) {
    e.respondWith(fetch(req).then(r => {
      const copia = r.clone(); if (r.ok) caches.open(CACHE).then(c => c.put(req.mode === "navigate" ? "index.html" : req, copia)); return r;
    }).catch(() => caches.match(req.mode === "navigate" ? "index.html" : req)));
    return;
  }
  // Datos, librerías y retratos: la copia guardada al instante y se refresca en segundo plano.
  e.respondWith(caches.open(CACHE).then(c => c.match(req).then(guardada => {
    const red = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => guardada);
    return guardada || red;
  })));
});
