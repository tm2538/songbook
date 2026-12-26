// sw.js — keeps a copy of the app on the phone so it works offline.
// When you change any file, change the version number below (and APP_VERSION in js/app.js) so phones get the update.
// ("reload" makes sure it downloads fresh files, not old ones the browser kept.)
const CACHE = "songbook-v1.4";
const FILES = [
  "./",
  "index.html",
  "style.css",
  "manifest.webmanifest",
  "js/i18n.js",
  "js/db.js",
  "js/chords.js",
  "js/recorder.js",
  "js/metronome.js",
  "js/sync.js",
  "js/app.js",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "inter-latin.woff2",
  "inter-latin-ext.woff2",
  "inter-cyrillic.woff2",
  "inter-cyrillic-ext.woff2"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// App files come from the phone's copy first; anything else goes to the internet.
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== location.origin) return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((hit) => hit || fetch(event.request))
  );
});
