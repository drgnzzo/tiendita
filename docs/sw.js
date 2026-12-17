/**
 * TIENDITA — Service Worker v5
 * Tolerante a fallos: si un asset falla, no rompe el install.
 */

const CACHE_VERSION = 'tiendita-v130';
const ASSETS = [
  './',
  './index.html',
  './fondo-boulevard.svg?v=1',
  './fondo-boulevard-2.svg?v=1',
  './fondo-boulevard-3.svg?v=1',
  './escena-canal.svg?v=2',
  './escena-canal-m.svg?v=2',
  './escena-parque.svg?v=2',
  './escena-parque-m.svg?v=2',
  './escena-paraiso.svg?v=2',
  './escena-paraiso-m.svg?v=2',
  './fondo-boulevard-5.svg?v=1',
  './fondo-boulevard-5-m.svg?v=1',
  './fondo-boulevard-3-quieto.svg?v=1',
  './catalogo.html',
  './perfil.html',
  './admin.html',
  './styles.css?v=40',
  './styles-diamante.css?v=40',
  './tema.js?v=3', './app-movil.js?v=1', './escaner.js?v=1', './extras.js?v=7', './sam.js?v=5', './pato-secuencia.js?v=3', './desfile.js?v=3',
  './api.js?v=12',
  './app.js?v=13',
  './logo-192.png?v=2', './logo-512.png?v=2',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) =>
      // Cachear uno por uno: si uno falla, los demás siguen.
      Promise.all(ASSETS.map((url) =>
        fetch(url, { cache: 'reload' })
          .then((res) => (res && res.ok ? cache.put(url, res) : null))
          .catch(() => null)
      ))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE_VERSION).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (_) { return; }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/admin/') !== -1) return;  // el panel admin va siempre directo a la red

  const isHtml = (req.headers.get('accept') || '').includes('text/html');

  if (isHtml) {
    // HTML: network-first (siempre intenta lo mas fresco)
    event.respondWith(
      fetch(req, { cache: 'no-cache' })      // revalida siempre con el servidor (GitHub Pages guarda 10 min)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy).catch(() => {}));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
  } else {
    // Estaticos: cache-first
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy).catch(() => {}));
        }
        return res;
      }))
    );
  }
});
