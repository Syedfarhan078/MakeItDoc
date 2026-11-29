/**
 * MakeitDoc Service Worker (makeitdoc-v1)
 * Provides offline caching for static assets & client-side studios:
 * - Quick Notes (/tools/notes/)
 * - Image Editor (/tools/image-editor/)
 * - Collage Maker (/tools/collage-maker/)
 */

const CACHE_NAME = "makeitdoc-v1";

const PRECACHE_ASSETS = [
    "/",
    "/tools/notes/",
    "/tools/image-editor/",
    "/tools/collage-maker/",
    "/static/css/style.css",
    "/static/js/main.js",
    "/static/js/quick_notes.js",
    "/static/js/image_editor.js",
    "/static/js/collage_maker.js",
    "/static/images/logo.png",
    "/static/images/logo-dark.png",
    "/static/images/logo-mascot.png",
    "/static/images/favicon.svg",
    "/static/images/favicon.png",
    "/static/images/icon-192.png",
    "/static/images/icon-512.png"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(PRECACHE_ASSETS).catch((err) => {
                console.warn("ServiceWorker precache partial failure:", err);
            });
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.map((key) => {
                    if (key !== CACHE_NAME) {
                        return caches.delete(key);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (event) => {
    const request = event.request;

    // Only handle GET requests
    if (request.method !== "GET") return;

    const url = new URL(request.url);

    // Static assets: Cache First with network update (Stale-While-Revalidate)
    if (url.pathname.startsWith("/static/") || url.hostname.includes("fonts.")) {
        event.respondWith(
            caches.match(request).then((cachedResponse) => {
                const fetchPromise = fetch(request).then((networkResponse) => {
                    if (networkResponse && networkResponse.status === 200) {
                        const responseClone = networkResponse.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
                    }
                    return networkResponse;
                }).catch(() => cachedResponse);

                return cachedResponse || fetchPromise;
            })
        );
        return;
    }

    // HTML Pages & Navigation: Network first with offline fallback to cached shell
    if (request.mode === "navigate" || request.headers.get("accept")?.includes("text/html")) {
        event.respondWith(
            fetch(request)
                .then((networkResponse) => {
                    if (networkResponse && networkResponse.status === 200) {
                        const responseClone = networkResponse.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
                    }
                    return networkResponse;
                })
                .catch(async () => {
                    const cachedResponse = await caches.match(request);
                    if (cachedResponse) return cachedResponse;

                    // Offline routing for client-side offline tools
                    if (url.pathname.includes("/notes/")) {
                        return caches.match("/tools/notes/");
                    }
                    if (url.pathname.includes("/image-editor/")) {
                        return caches.match("/tools/image-editor/");
                    }
                    if (url.pathname.includes("/collage-maker/")) {
                        return caches.match("/tools/collage-maker/");
                    }

                    // Fallback to cached dashboard
                    const fallback = await caches.match("/");
                    if (fallback) return fallback;

                    // Dedicated Offline Fallback Page
                    return new Response(
                        `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <title>Offline — MakeitDoc Studio</title>
    <style>
        body { font-family: system-ui, -apple-system, sans-serif; background: #F7F8F4; color: #18231C; padding: 48px 24px; text-align: center; margin: 0; }
        .offline-card { max-width: 480px; margin: 0 auto; background: #FFFFFF; border: 1px solid #D5DDD5; border-radius: 8px; padding: 32px 24px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
        h1 { font-size: 22px; margin: 0 0 12px; }
        p { font-size: 14px; line-height: 1.6; color: #5E6960; margin: 0 0 24px; }
        .btn { display: inline-block; padding: 12px 22px; background: #245B36; color: #FFFFFF; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px; }
    </style>
</head>
<body>
    <div class="offline-card">
        <h1>You are currently offline</h1>
        <p>Client-side creative studios (Quick Notes, Image Editor, Collage Maker) work fully offline in your browser. Server-side conversions will resume as soon as your connection returns.</p>
        <a href="/tools/notes/" class="btn">Open Quick Notes (Offline Ready)</a>
    </div>
</body>
</html>`,
                        { headers: { "Content-Type": "text/html" } }
                    );
                })
        );
        return;
    }

    // Default fetch
    event.respondWith(
        caches.match(request).then((cached) => cached || fetch(request))
    );
});
