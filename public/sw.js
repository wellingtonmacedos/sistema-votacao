// Service worker do SISVLEG.
//
// Objetivo: permitir a instalação como PWA e acelerar o carregamento dos
// estáticos, sem nunca servir dados desatualizados.
//
// Estratégia:
//   - /_next/static e /icons/  -> cache-first (arquivos imutáveis, com hash)
//   - navegação (HTML)         -> network-first (cache só como reserva offline)
//   - /api/** e /_next/data/** -> sempre rede (dados de votação ao vivo)

const VERSION = 'v1'
const STATIC_CACHE = `sisvleg-static-${VERSION}`
const PAGES_CACHE = `sisvleg-pages-${VERSION}`

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== PAGES_CACHE)
          .map((key) => caches.delete(key))
      )
      await self.clients.claim()
    })()
  )
})

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE)
  const cached = await cache.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response && response.ok) cache.put(request, response.clone())
  return response
}

async function networkFirstNavigation(request) {
  const cache = await caches.open(PAGES_CACHE)
  try {
    const response = await fetch(request)
    if (response && response.ok) cache.put(request, response.clone())
    return response
  } catch {
    const cached = await cache.match(request)
    if (cached) return cached
    return new Response(
      'Você está offline. Reconecte-se para acessar o sistema.',
      { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    )
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Nunca cachear API nem payloads dinâmicos do Next: votação sempre ao vivo.
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/_next/data/')) {
    return
  }

  // Estáticos imutáveis.
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(cacheFirst(request))
    return
  }

  // Navegação entre páginas.
  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request))
  }
})
