// Service worker minimal de BDFinder.
// Il rend le site « installable » (ouverture plein écran depuis l'écran d'accueil)
// et garde une copie du site lui-même pour l'afficher hors connexion.
// Stratégie « réseau d'abord » : la version en ligne est toujours privilégiée,
// la copie n'est servie que si le réseau échoue. Les appels aux sources externes
// (Wikidata, Open Library…) ne sont jamais interceptés ni mis en cache ici.
const CACHE = "bdfinder-shell-v1";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) =>
          cached ?? (request.mode === "navigate" ? caches.match(self.registration.scope) : undefined)
            ?? Response.error(),
        ),
      ),
  );
});
