const CACHE_NAME = "pharmacy-v17";
const APP_FILES = ["./", "index.html", "style.css", "script.js", "manifest.json", "icon-192.png", "icon-512.png"];

// Install: save the app files on the device
self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(APP_FILES);
    })
  );
  self.skipWaiting(); 
});

// Activate: remove old caches
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(
        names
          .filter(function (name) {
            return name !== CACHE_NAME;
          })
          .map(function (name) {
            return caches.delete(name);
          })
      );
    })
  );
  self.clients.claim();
});

// Fetch: try the internet first, use the saved copy when offline
self.addEventListener("fetch", function (event) {
  const req = event.request;
  if (req.method !== "GET") {
    return;
  }

  const url = new URL(req.url);
  const isOwnFile = url.origin === self.location.origin;
  const isFirebaseSdk =
    url.hostname === "www.gstatic.com" && url.pathname.startsWith("/firebasejs/");

  // Firestore data requests are not touched here (Firestore has its own offline storage)
  if (!isOwnFile && !isFirebaseSdk) {
    return;
  }

  event.respondWith(
    fetch(req)
      .then(function (res) {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, copy);
          });
        }
        return res;
      })
      .catch(function () {
        return caches.match(req).then(function (saved) {
          if (saved) {
            return saved;
          }
          if (req.mode === "navigate") {
            return caches.match("./");
          }
          return Response.error();
        });
      })
  );
});
