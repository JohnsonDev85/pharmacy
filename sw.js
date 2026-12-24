const CACHE_NAME = "pharmacy-v31"; // Change this number on every update
const SDK_CACHE = "pharmacy-sdk";
const APP_FILES = ["./", "index.html", "style.css", "script.js", "manifest.json", "icon-192.png", "icon-512.png"];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(APP_FILES.map(function (file) {
        return new Request(file, { cache: "reload" });
      }));
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names
        .filter(function (name) { return name !== CACHE_NAME && name !== SDK_CACHE; })
        .map(function (name) { return caches.delete(name); }));
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (event) {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Firebase library: the version is in the address, so the saved copy is used first
  if ((url.hostname === "www.gstatic.com" && url.pathname.startsWith("/firebasejs/")) ||
      url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.open(SDK_CACHE).then(function (cache) {
        return cache.match(req).then(function (saved) {
          return saved || fetch(req).then(function (res) {
            if (res.ok || res.type === "opaque") cache.put(req, res.clone());
            return res;
          });
        });
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Our own files: open from the device at once.
  // A new CACHE_NAME downloads the new files and shows the update button.
  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(req, { ignoreSearch: true }).then(function (saved) {
        return saved || fetch(req);
      });
    })
  );
});
