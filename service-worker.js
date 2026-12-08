// FSfitness: service worker simples. Não guarda cópias da app em cache,
// para que as atualizações do GitHub cheguem sempre a toda a gente.
// Ao ativar, apaga caches antigas que uma versão anterior tenha deixado.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).catch(() => new Response('Sem ligação à internet. Os teus dados estão guardados no telemóvel; volta a abrir a app quando tiveres rede.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })));
});
