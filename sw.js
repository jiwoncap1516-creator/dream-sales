/* Dream Sales — 서비스 워커
   앱 껍데기(index.html · manifest · 아이콘)를 캐시해 오프라인에서도 열린다.
   · 화면 이동(navigation): 네트워크 우선 → 실패하면 그 주소의 캐시 → 없으면 index.html
   · 그 밖의 정적 파일: 캐시 우선 → 없으면 네트워크(받으면 캐시에 저장)
   데이터는 기기(localStorage)에 먼저 저장되고, 공용 저장소(Firebase Firestore) 요청은
   바깥 오리진이라 이 워커가 건드리지 않는다. Firebase SDK(www.gstatic.com)만 따로 캐시한다. */
const CACHE = 'dream-sales-v51';   /* v51: 자동으로 채운 페북 이름 칸을 누르면 통째로 골라 이름이 섞이지 않게 */   /* v50: 다른 드림 앱(통합·스튜디오)과 저장 공간 분리 */   /* v49: QA 치명 버그 4개+가격 검증 수정 — B1 수정 다이얼로그 · B2 부분 daylog 병합 · B3 1건짜리 daylog 금지 · B4 자정 입력일 자동 롤오버 · 음수/쉼표 가격 — v48: 오늘 날짜 필터 */
/* v43: CS/AI 배지 제거 · 0원 가격 확인 알약 · 📋 페북발송복사 / 🤖 AI 대행발송 / 📦 보류 · 선택 N명 일괄 AI 대행발송 */
const ASSETS = [
  './',
  './index.html',
  './ds2.css',
  './ds2.js',
  './sales-tools.css',
  './sales-tools.js',
  './manifest.webmanifest',
  './icon-192.png?v=icon1',
  './icon-512.png?v=icon1',
  './icon-180.png?v=icon1',
  './icon-192.png',
  './icon-512.png',
  './icon-180.png',
  './hub.html',
  './test-board.html',
  './hub.webmanifest',
  './hub-icon-192.png',
  './hub-icon-512.png',
  './hub-icon-180.png',
  './live.html',
  './live.webmanifest',
  './live-icon-192.png',
  './live-icon-512.png',
  './live-icon-180.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.indexOf('dream-sales-v') === 0).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* v36: 앱이 새 버전을 준비되면 바로 적용하라고 보내는 신호 */
self.addEventListener('message', (e) => {
  if (e && e.data === 'skipWaiting') { try { self.skipWaiting(); } catch (err) {} }
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (err) { return; }

  /* Firebase SDK: 한 번 받으면 캐시에서 (오프라인에서도 앱이 뜨게) */
  if (url.hostname === 'www.gstatic.com' && url.pathname.indexOf('/firebasejs/') === 0) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => hit))
    );
    return;
  }

  if (url.origin !== self.location.origin) return;
  /* 같은 폴더 아래의 다른 앱은 건드리지 않는다 */
  if (/\/dream-sales\/(unified|studio|claude-test)\//.test(url.pathname)) return;
  const mine = /\/dream-sales\/(index\.html)?$/.test(url.pathname);

  if (req.mode === 'navigate') {
    /* 화면 이동: 네트워크 우선으로 그 주소를 그 주소 이름으로 캐시하고,
       끊겼을 때는 같은 주소의 캐시 → 없으면 앱 첫 화면(index.html) 순서로 보여 준다.
       (허브·출고보드는 자기 주소로 캐시되어 오프라인에서도 자기 화면이 뜬다.) */
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(url.href, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(url.href)
          .then((hit) => hit || (mine ? caches.match('./index.html').then((h) => h || caches.match('./')) : Response.error())))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => hit))
  );
});
