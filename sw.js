const CACHE_NAME = 'sce-dauthau-v2-enterprise-v30';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './nas-connector.js',
    './manifest.json',
    './logo-192.png',
    './apple-touch-icon.png',
    './app-icon-192.png',
    './app-icon-512.png'
];

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const reqUrl = event.request.url;

    // TUYỆT ĐỐI KHÔNG CACHE các request API, JWT, Backend NAS, Tunnel URL, biểu mẫu DOCX hoặc Storage
    if (
        event.request.method !== 'GET' ||
        reqUrl.includes('tunnel-url.json') ||
        reqUrl.includes('raw.githubusercontent.com') ||
        reqUrl.includes('api.github.com') ||
        reqUrl.includes('/bieu_mau_goc/') ||
        reqUrl.includes('.docx') ||
        reqUrl.includes('/api/') ||
        reqUrl.includes(':3000') ||
        reqUrl.includes('trycloudflare.com') ||
        reqUrl.includes('supabase.co') ||
        reqUrl.includes('/auth/v1/') ||
        reqUrl.includes('/rest/v1/') ||
        reqUrl.includes('/storage/v1/')
    ) {
        return;
    }

    // Network-First cho giao diện tĩnh để luôn nhận bản vá bảo mật mới nhất
    const isSameOrigin = (() => {
        try {
            return new URL(reqUrl).origin === self.location.origin;
        } catch (e) {
            return false;
        }
    })();

    event.respondWith(
        (isSameOrigin ? fetch(reqUrl, { cache: 'no-cache' }) : fetch(event.request))
            .then((networkResponse) => {
                if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
                    const responseToCache = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseToCache);
                    });
                }
                return networkResponse;
            })
            .catch(() => {
                return caches.match(event.request, { ignoreSearch: true });
            })
    );
});
