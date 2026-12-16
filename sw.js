/* Dream Sales — 서비스 워커
   앱 껍데기(index.html · manifest · 아이콘)를 캐시해 오프라인에서도 열린다.
   · 화면 이동(navigation): 네트워크 우선 → 실패하면 그 주소의 캐시 → 없으면 index.html
   · 그 밖의 정적 파일: 캐시 우선 → 없으면 네트워크(받으면 캐시에 저장)
   데이터는 기기(localStorage)에 먼저 저장되고, 공용 저장소(Firebase Firestore) 요청은
   바깥 오리진이라 이 워커가 건드리지 않는다. Firebase SDK(www.gstatic.com)만 따로 캐시한다. */
const CACHE = 'dream-sales-v28';   /* v28: 12/16 판매 입력 한 줄(틱톡·페북 분리·셀러 헤더) · 최근 내역 엑셀형 전체 스크롤·인라인 수정 · 고객 분류표 개편(고정멘트 수정·포장완료/문구복사·보류/취소) · 직원 한국어 검색 안내 */
const ASSETS = [
  './',
  './index.html',
  './ds2.css',
  './ds2.js',
  './manifest.webmanifest',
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
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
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
          .then((hit) => hit || caches.match('./index.html'))
          .then((hit) => hit || caches.match('./')))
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
