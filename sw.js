/* one minute — service worker
   الهدف: أي نشر جديد يوصل للمستخدم أول ما يفتح التطبيق، والقديم ميتعلّقش.
   - الشبكة الأول دايمًا (الكاش للطوارئ بس لما النت يقطع).
   - نسخة الكاش بتتغيّر مع كل تعديل في الملف ده، والقديمة بتتمسح.
   - skipWaiting + clients.claim عشان النسخة الجديدة تاخد مكان القديمة فورًا.
   - الكاش بتاع المتصفح (HTTP cache) بيتخطّاه لصفحة التطبيق و version.json. */
const CACHE = 'one-minute-v6';
const SHELL = [
  './',
  './index.html',
  './bundle.js',
  './bundle.css',
  './cairo-arabic.woff2',
  './cairo-latin.woff2',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) =>
        Promise.all(
          SHELL.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('one-minute-') && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // بيانات Supabase مبنلمسهاش

  // نسخة التطبيق: من الشبكة على طول، من غير كاش.
  if (url.pathname.endsWith('/version.json')) {
    e.respondWith(
      fetch(new Request(req.url, { cache: 'no-store' })).catch(() => caches.match(req)),
    );
    return;
  }

  // صفحة التطبيق: شبكة أولًا مع تخطّي كاش المتصفح، عشان النسخة الجديدة تظهر فورًا.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(new Request(req.url, { cache: 'no-store' }))
        .then((res) => {
          const copy = res.clone();
          caches
            .open(CACHE)
            .then((c) => c.put('./index.html', copy))
            .catch(() => {});
          return res;
        })
        .catch(() =>
          caches.match('./index.html').then((r) => r || caches.match('./')),
        ),
    );
    return;
  }

  // باقي الملفات: شبكة أولًا، والكاش للطوارئ فقط.
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches
            .open(CACHE)
            .then((c) => c.put(req, copy))
            .catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('./index.html'))),
  );
});
