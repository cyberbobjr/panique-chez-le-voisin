const prefix = 'panique-static-'
const cacheName = prefix + '__VERSION__'
const files = __FILES__
self.addEventListener('message', (event) => {
  if (event.data === 'version')
    event.source?.postMessage({ release: '__RELEASE__' })
  if (event.data === 'refresh') event.waitUntil(self.skipWaiting())
})
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      // During a rollout the HTML and the worker can reach the edge at different times.
      try {
        await cache.addAll(
          files.map((path) => new Request(path, { cache: 'reload' })),
        )
        const page = await cache.match('/')
        const html = await page.text()
        if (
          files.some(
            (path) =>
              path.startsWith('/assets/') && !html.includes('"' + path + '"'),
          )
        )
          throw Error('Inconsistent release')
      } catch (error) {
        await caches.delete(cacheName)
        throw error
      }
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((k) => k.startsWith(prefix) && k !== cacheName)
          .map((k) => caches.delete(k)),
      )
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin)
    return
  const path = url.pathname === '/index.html' ? '/' : url.pathname
  if (!files.includes(path)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      return (await cache.match(path)) || fetch(event.request)
    })(),
  )
})
