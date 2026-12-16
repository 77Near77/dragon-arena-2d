const CACHE_PREFIX = "dragon-arena-";
const CACHE_NAME = "dragon-arena-v17.0c";
const ASSETS = [
    "./",
    "./index.html",
    "./manifest.json",
    "./dados.js",
    "./audio.js",
    "./render.js",
    "./efeitos.js",
    "./fisica.js",
    "./ia.js",
    "./rede.js",
    "./nuvem.js",
    "./combate.js"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(ASSETS))
            .catch(() => undefined)
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys
                    .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (event) => {
    const req = event.request;
    if (!req || req.method !== "GET") return;

    let reqUrl;
    try {
        reqUrl = new URL(req.url);
    } catch (err) {
        return;
    }

    if (reqUrl.origin !== self.location.origin) return;
    if (reqUrl.protocol !== "http:" && reqUrl.protocol !== "https:") return;

    event.respondWith(
        caches.match(req).then((cached) => {
            const networkUpdate = fetch(req).then((res) => {
                if (res && res.ok && res.type !== "opaque") {
                    const clone = res.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(req, clone).catch(() => undefined);
                    });
                }
                return res;
            }).catch(() => null);

            if (cached) {
                event.waitUntil(networkUpdate);
                return cached;
            }

            return networkUpdate.then((res) => {
                if (res) return res;
                if (req.mode === "navigate") {
                    return caches.match("./index.html");
                }
                return new Response("Offline", { status: 503, statusText: "Offline" });
            });
        })
    );
});
