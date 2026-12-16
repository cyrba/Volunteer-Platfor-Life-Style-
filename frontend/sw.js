const IMAGE_CACHE = 'voltu-uploads-v1';
const UPLOADS_PATH = '/uploads/';
const MAX_CACHED_IMAGES = 120;

self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches
            .keys()
            .then(keys =>
                Promise.all(
                    keys
                        .filter(
                            key =>
                                key.startsWith('voltu-uploads-') &&
                                key !== IMAGE_CACHE
                        )
                        .map(key => caches.delete(key))
                )
            )
            .then(() => self.clients.claim())
    );
});

async function trimCache(cache) {
    const keys = await cache.keys();

    if (keys.length <= MAX_CACHED_IMAGES) {
        return;
    }

    const excess = keys.length - MAX_CACHED_IMAGES;

    await Promise.all(
        keys.slice(0, excess).map(key => cache.delete(key))
    );
}

// Загруженные фотографии имеют уникальные имена и не меняются,
// поэтому их можно безопасно отдавать из кэша даже при no-store на сервере.
self.addEventListener('fetch', event => {
    const { request } = event;

    if (request.method !== 'GET') {
        return;
    }

    const url = new URL(request.url);

    if (
        url.origin !== self.location.origin ||
        !url.pathname.startsWith(UPLOADS_PATH) ||
        request.headers.has('range')
    ) {
        return;
    }

    event.respondWith(
        (async () => {
            const cache = await caches.open(IMAGE_CACHE);
            const cached = await cache.match(request, {
                ignoreVary: true,
            });

            if (cached) {
                return cached;
            }

            try {
                const response = await fetch(request);

                if (response.ok) {
                    cache
                        .put(request, response.clone())
                        .then(() => trimCache(cache))
                        .catch(() => {});
                }

                return response;
            } catch (error) {
                const fallback = await cache.match(request, {
                    ignoreVary: true,
                });

                if (fallback) {
                    return fallback;
                }

                throw error;
            }
        })()
    );
});
