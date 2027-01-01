/* 드림통합 전용 : 옛 드림 정산의 서비스 워커(../sw.js)는 인터넷이 끊기면 이 주소에서도 옛 앱을 보여 준다.
   이 파일이 /unified/ 를 맡아서 언제나 드림통합만 나오게 한다. 늘 새 것을 먼저 받고, 못 받을 때만 저장해 둔 것을 쓴다. */
const C = 'dream-unified-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url), nav = q.mode === 'navigate';
  if (q.method !== 'GET' || u.origin !== self.location.origin || !(nav || /\/engine(-next)?\.js$/.test(u.pathname))) return;
  const key = nav ? u.origin + u.pathname.replace(/index\.html$/, '') : u.href;
  e.respondWith(fetch(u.href, { cache: 'no-cache', credentials: 'same-origin' }).then((r) => {
    if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then((c) => c.put(key, k)).catch(() => {})); }
    return r;
  }).catch(() => caches.open(C).then((c) => c.match(key)).then((h) => h || Response.error())));
});
