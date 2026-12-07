/* Service worker da app Treino
   - Guarda a app no telemóvel para abrir sem internet
   - index.html: tenta a rede primeiro (para receberes atualizações), usa a cópia se estiveres offline
   - Ícones e manifest: cópia primeiro
   - Fontes do Google: cópia primeiro, atualizada em segundo plano
   Sempre que mudares o index.html, aumenta o número em VERSAO para limpar a cache antiga. */

const VERSAO = 'treino-v1';
const CACHE_APP = `${VERSAO}-app`;
const CACHE_FONTES = `${VERSAO}-fontes`;

const FICHEIROS_APP = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

// Instalação: guarda os ficheiros base
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_APP)
      .then((cache) => cache.addAll(FICHEIROS_APP))
      .then(() => self.skipWaiting())
  );
});

// Ativação: apaga caches de versões antigas
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(
        nomes
          .filter((n) => n.startsWith('treino-') && !n.startsWith(VERSAO))
          .map((n) => caches.delete(n))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const pedido = event.request;
  if (pedido.method !== 'GET') return;

  const url = new URL(pedido.url);

  // Fontes do Google: cópia primeiro, atualiza em segundo plano
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(staleWhileRevalidate(pedido, CACHE_FONTES));
    return;
  }

  // Ignora outros domínios
  if (url.origin !== self.location.origin) return;

  // Páginas (index.html): rede primeiro, cópia se offline
  if (pedido.mode === 'navigate') {
    event.respondWith(networkFirst(pedido));
    return;
  }

  // Restantes ficheiros da app: cópia primeiro
  event.respondWith(cacheFirst(pedido));
});

async function networkFirst(pedido) {
  const cache = await caches.open(CACHE_APP);
  try {
    const resposta = await fetch(pedido);
    if (resposta && resposta.ok) cache.put('./index.html', resposta.clone());
    return resposta;
  } catch (err) {
    return (await cache.match(pedido)) ||
           (await cache.match('./index.html')) ||
           new Response('<h1>Sem ligação</h1>', {
             status: 503,
             headers: { 'Content-Type': 'text/html; charset=utf-8' }
           });
  }
}

async function cacheFirst(pedido) {
  const cache = await caches.open(CACHE_APP);
  const copia = await cache.match(pedido);
  if (copia) return copia;
  try {
    const resposta = await fetch(pedido);
    if (resposta && resposta.ok) cache.put(pedido, resposta.clone());
    return resposta;
  } catch (err) {
    return new Response('', { status: 504 });
  }
}

async function staleWhileRevalidate(pedido, nomeCache) {
  const cache = await caches.open(nomeCache);
  const copia = await cache.match(pedido);
  const daRede = fetch(pedido)
    .then((resposta) => {
      if (resposta && (resposta.ok || resposta.type === 'opaque')) {
        cache.put(pedido, resposta.clone());
      }
      return resposta;
    })
    .catch(() => copia);
  return copia || daRede;
}

// Permite à página pedir para ativar logo uma versão nova
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
