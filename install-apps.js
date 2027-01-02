/* 허브에서 설치할 수 있는 앱 목록. 허브(live.html)와 설치 화면(install.html)이 같이 쓴다 */
var DREAM_APPS = {
  unified: { name: '드림통합', url: '/dream-sales/unified/index.html', manifest: '/dream-sales/unified/manifest.webmanifest?v=app1', icon: '/dream-sales/unified/icon-180.png', id: '/dream-sales/unified/' },
  sales: { name: '드림 정산', url: '/dream-sales/index.html', manifest: '/dream-sales/manifest.webmanifest?v=app1', icon: '/dream-sales/icon-180.png', id: '/dream-sales/' },
  delivery: { name: '드림 택배', url: '/dream-delivery/', manifest: '/dream-delivery/manifest.webmanifest?v=app1', icon: '/dream-delivery/icon-180.png', id: '/dream-delivery/' },
  karrot: { name: '드림당근', url: '/dream-karrot/pick.html', manifest: '/dream-karrot/pick.webmanifest?v=app1', icon: '/dream-karrot/pick-icon-180.png', id: '/dream-karrot/pick.html' },
  naesu: { name: '내수 계산기', url: '/dream-naesu/index.html', manifest: '/dream-naesu/manifest.webmanifest?v=app1', icon: '/dream-naesu/icon-180.png', id: '/dream-naesu/' },
  duck: { name: '오리털 계산기', url: '/dream-naesu/duck/', manifest: '/dream-naesu/duck/manifest.webmanifest?v=app1', icon: '/dream-naesu/duck/icon-180.png', id: '/dream-naesu/duck/' },
  studio: { name: '드림 스튜디오', url: '/dream-sales/studio/', manifest: '/dream-sales/studio/manifest.json?v=app1', icon: '/dream-sales/studio/icon-180.png', id: '/dream-sales/studio/' },
  shopth: { name: 'ดรีมห้องเสื้อ', url: 'https://dreamstudiovintage.pages.dev/', out: 'https://dreamstudiovintage.pages.dev/install?app=shopth', manifest: '', icon: 'https://dreamstudiovintage.pages.dev/shop-th/img/icon-180.png' },
  shopkr: { name: '드림스튜디오', url: 'https://dreamstudiovintage.pages.dev/kr?lang=ko&mode=kr', out: 'https://dreamstudiovintage.pages.dev/install?app=shopkr', manifest: '', icon: 'https://dreamstudiovintage.pages.dev/shop-kr/img/icon-180.png' },
  hub: { name: '드림 매장', url: '/dream-sales/live.html', manifest: '/dream-sales/live.webmanifest?v=app1', icon: '/dream-sales/live-icon-180.png', id: '/live.html' }
};
/* 카톡·라인 안이나 설치한 허브 안에서 크롬(사파리)으로 내보내는 주소 */
function dreamOutside(u) {
  var ua = navigator.userAgent;
  if (/KAKAOTALK/i.test(ua)) return 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u);
  if (/Line\//i.test(ua)) return u + (u.indexOf('?') < 0 ? '?' : '&') + 'openExternalBrowser=1';
  if (/Android/.test(ua)) return 'intent://' + u.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end';
  return u;
}
