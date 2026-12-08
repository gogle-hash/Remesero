
const CACHE = "remesas-pwa-v18";
const ASSETS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

// Instalar e inmediatamente forzar activación
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS))
  );
});

// Activar, tomar control inmediato y borrar cachés antiguas
self.addEventListener("activate", e => {
  e.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.keys().then(keys =>
        Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
      ),
      // Actualizar iconos desde GitHub
      Promise.all(
        ["./icon-192.png", "./icon-512.png"].map(url =>
          fetch(url + "?v=" + Date.now(), {cache:"no-store"})
            .then(response => {
              if (response && response.ok) {
                return caches.open(CACHE).then(c => c.put(url, response.clone()));
              }
            })
            .catch(() => {})
        )
      )
    ])
  );
});

// Estrategia Network-First
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;

  const isIcon = e.request.url.endsWith("/icon-192.png") ||
                 e.request.url.endsWith("/icon-512.png");

  e.respondWith(
    fetch(e.request, isIcon ? {cache:"no-store"} : undefined)
      .then(response => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(e.request))
  );
});
