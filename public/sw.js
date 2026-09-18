/* Invictus PWA Service Worker
 * Strategy:
 *  - Navigation requests (HTML pages): stale-while-revalidate with a shell cache
 *    → serves instantly from cache, then updates in background
 *  - Everything else (API, Supabase, auth): network-only (never cached)
 */
const CACHE = 'invictus-shell-v3'

// Cache the offline fallback on install
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(['/offline.html']))
      .then(() => self.skipWaiting())
  )
})

// Clean up old caches on activate
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith('invictus-shell-') && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', event => {
  const { request } = event
  // Only handle same-origin GET navigation requests (HTML)
  if (
    request.method !== 'GET' ||
    request.mode !== 'navigate' ||
    new URL(request.url).origin !== self.location.origin
  ) return

  // Stale-while-revalidate for navigation:
  // 1. Serve from cache immediately if available
  // 2. Fetch from network in background and update cache
  event.respondWith(
    caches.open(CACHE).then(async cache => {
      const cached = await cache.match(request)
      const networkFetch = fetch(request).then(networkResponse => {
        // Cache successful HTML responses (not redirects, not errors)
        if (networkResponse.ok && networkResponse.status === 200) {
          cache.put(request, networkResponse.clone())
        }
        return networkResponse
      }).catch(async () => {
        // Offline fallback
        return (await caches.match('/offline.html')) || Response.error()
      })

      // Return cached version instantly, or wait for network if no cache
      return cached || networkFetch
    })
  )
})
