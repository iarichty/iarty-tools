/*
 * IARTY Tools service worker.
 *
 * Strategy:
 *  - App shell (navigation requests): network-first, falling back to the cached
 *    shell so the installed app still opens offline.
 *  - Static assets (JS/CSS/fonts/images): stale-while-revalidate with bounded
 *    cache pruning so old hashed chunks do not accumulate indefinitely.
 *
 * All analysis happens client-side, so caching is purely about app delivery —
 * no user data ever passes through here.
 */
const CACHE = 'iarty-tools-v3';
const SHELL = ['/', '/index.html', '/manifest.webmanifest'];
const STATIC_ASSET_RE = /\.(?:js|mjs|css|map|png|jpe?g|gif|webp|svg|ico|woff2?|json|xml|txt|webmanifest)$/i;
const MAX_CACHE_ENTRIES = 120;

async function pruneCache() {
    const cache = await caches.open(CACHE);
    const keys = await cache.keys();
    if (keys.length <= MAX_CACHE_ENTRIES) return;
    const toDelete = keys.slice(0, keys.length - MAX_CACHE_ENTRIES);
    await Promise.all(toDelete.map((req) => cache.delete(req)));
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
            )
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== self.location.origin) {
        return;
    }

    // Navigations: network-first with an offline shell fallback.
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response.ok && (response.headers.get('content-type') || '').includes('text/html')) {
                        const copy = response.clone();
                        caches.open(CACHE).then((cache) => cache.put('/index.html', copy));
                    }
                    return response;
                })
                .catch(() => caches.match('/index.html').then((r) => r || caches.match('/'))),
        );
        return;
    }

    // Other assets: stale-while-revalidate, never caching error or HTML-fallback responses.
    event.respondWith(
        caches.match(request).then((cached) => {
            const network = fetch(request)
                .then((response) => {
                    const ct = (response.headers.get('content-type') || '').toLowerCase();
                    const isMisroutedHtml = STATIC_ASSET_RE.test(url.pathname) && ct.includes('text/html');
                    if (response.ok && !isMisroutedHtml) {
                        const copy = response.clone();
                        caches.open(CACHE).then(async (cache) => {
                            await cache.put(request, copy);
                            await pruneCache();
                        });
                    }
                    return response;
                })
                .catch(() => cached);
            return cached || network;
        }),
    );
});
