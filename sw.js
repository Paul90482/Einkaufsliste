const FILES = ['./', 'style.css', 'outfit.woff2', 'app.js', 'parse.js', 'categories.js', 'backup.js', 'manifest.json', 'icon.png'];

// sonst arbeitet nach einem Update die alte Dateiliste weiter
self.oninstall = () => self.skipWaiting();

// Startet immer sofort aus dem Speicher, auch bei schlechtem Netz im Laden
self.onfetch = e => e.respondWith(caches.match(e.request).then(hit => hit ?? fetch(e.request)));

// Die App meldet sich nach jedem Start: alles neu laden, gilt ab dem nächsten Start.
// addAll ersetzt alle Dateien oder keine, alte und neue mischen sich also nicht.
self.onmessage = e => e.waitUntil(caches.open('einkaufsliste')
  .then(cache => cache.addAll(FILES.map(file => new Request(file, { cache: 'no-cache' }))))
  .catch(() => {})); // offline: alter Stand bleibt
