/* 클로드 테스트판 공용 분리막
   · 실서비스와 주소(오리진)가 같아도 저장공간을 섞지 않는다: 메모리 + 전용 IndexedDB 만 쓰고 localStorage 는 건드리지 않는다
   · 외부 창·외부 링크는 열지 않는다 (외부 통신은 페이지의 CSP 가 막는다) */
(function () {
  'use strict';
  var APP = document.currentScript.getAttribute('data-app'), DBN = 'claude_test_' + APP, db = null, hooks = {};
  function put(store, k, v) { if (!db) return; try { var s = db.transaction(store, 'readwrite').objectStore(store); if (v === null) s.delete(k); else s.put(v, k); } catch (e) {} }
  function mk(store) {
    var m = new Map();
    var o = {
      getItem: function (k) { k = String(k); return m.has(k) ? m.get(k) : null; },
      setItem: function (k, v) { k = String(k); v = String(v); m.set(k, v); put(store, k, v); },
      removeItem: function (k) { k = String(k); m.delete(k); put(store, k, null); },
      key: function (i) { return Array.from(m.keys())[i] || null; },
      clear: function () { Array.from(m.keys()).forEach(o.removeItem); }, _m: m
    };
    Object.defineProperty(o, 'length', { get: function () { return m.size; } });
    return o;
  }
  var LS = window.TLS = mk('ls'), FS = window.TFS = mk('fs');
  window.TSS = (function () { var P = DBN + ':'; return { getItem: function (k) { try { return sessionStorage.getItem(P + k); } catch (e) { return null; } }, setItem: function (k, v) { try { sessionStorage.setItem(P + k, v); } catch (e) {} }, removeItem: function (k) { try { sessionStorage.removeItem(P + k); } catch (e) {} } }; })();
  window.TIDB = { open: function (n, v) { return indexedDB.open(DBN + '_' + n, v); }, deleteDatabase: function (n) { return indexedDB.deleteDatabase(DBN + '_' + n); } };
  window.TDONE = function () { return new Promise(function (r) { if (!db) return r(false); var t = db.transaction('ls', 'readwrite'); t.objectStore('ls').get('_'); t.oncomplete = function () { r(true); }; t.onerror = t.onabort = function () { r(false); }; }); };
  function load(store, o) { return new Promise(function (res) { var c = db.transaction(store).objectStore(store).openCursor(); c.onsuccess = function () { var r = c.result; if (r) { o._m.set(r.key, r.value); r.continue(); } else res(); }; c.onerror = function () { res(); }; }); }
  var ready = new Promise(function (res) {
    try { var q = indexedDB.open(DBN, 1); q.onupgradeneeded = function () { q.result.createObjectStore('ls'); q.result.createObjectStore('fs'); }; q.onsuccess = function () { db = q.result; res(); }; q.onerror = q.onblocked = function () { res(); }; } catch (e) { res(); }
  }).then(function () { return db ? Promise.all([load('ls', LS), load('fs', FS)]) : null; });
  function note(t) { var d = document.createElement('div'); d.className = 'ct-note'; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600); }
  window.open = function () { note('🧪 연습용이라 외부 창은 열지 않아요'); return { closed: false, close: function () {}, focus: function () {} }; };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href') || ''; if (/^(https?:|intent:|kakao|fb|tel:|sms:|mailto:|\/\/)/i.test(h) && h.indexOf(location.origin) !== 0) { e.preventDefault(); e.stopPropagation(); note('🧪 연습용이라 외부 창은 열지 않아요'); }
  }, true);
  function badge() {
    var st = document.createElement('style');
    st.textContent = '.ct-b{position:fixed;left:0;top:38%;writing-mode:vertical-rl;z-index:2147483000;border:0;border-radius:0 8px 8px 0;background:#FFB400;color:#3A2600;font:800 10px/1 system-ui,sans-serif;padding:9px 2px;opacity:.92}.ct-note{position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:2147483001;background:#222;color:#fff;font:700 14px/1.4 system-ui,sans-serif;padding:11px 16px;border-radius:12px;width:max-content;max-width:86vw}.ct-o{position:fixed;inset:0;z-index:2147483002;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:20px}.ct-o div{background:#fff;color:#222;border-radius:18px;padding:20px;max-width:330px;font:600 15px/1.5 system-ui,sans-serif}.ct-o button{display:block;width:100%;min-height:48px;margin-top:10px;border:0;border-radius:12px;font:800 15px system-ui,sans-serif;background:#eee;color:#222}.ct-o .r{background:#D83A2E;color:#fff}';
    document.head.appendChild(st);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ct-b'; b.textContent = '🧪 연습용 · 가짜 데이터'; document.body.appendChild(b);
    b.onclick = function () {
      var o = document.createElement('div'); o.className = 'ct-o';
      o.innerHTML = '<div>연습용이에요. 입력한 값은 이 폰에만 남고 실제 장부에는 들어가지 않아요.<button class="r">처음 상태로 되돌리기</button><button class="c">닫기</button></div>';
      o.onclick = function (e) { if (e.target === o || e.target.className === 'c') o.remove(); if (e.target.className === 'r') window.TRESET(); };
      document.body.appendChild(o);
    };
  }
  window.TRESET = function () {
    LS._m.clear(); FS._m.clear();
    var ps = [new Promise(function (r) { if (!db) return r(); var t = db.transaction(['ls', 'fs'], 'readwrite'); t.objectStore('ls').clear(); t.objectStore('fs').clear(); t.oncomplete = t.onerror = r; })];
    if (indexedDB.databases) ps.push(indexedDB.databases().then(function (l) { l.forEach(function (x) { if (x.name && x.name.indexOf(DBN + '_') === 0) indexedDB.deleteDatabase(x.name); }); }).catch(function () {}));
    Promise.all(ps).then(function () { location.reload(); });
  };
  /* 저장된 값을 모두 읽은 다음 앱 스크립트를 순서대로 실행한다 */
  function start() {
    ready.then(function () {
      if (window.TMIGRATE) window.TMIGRATE(LS);
      /* 당근 연습판은 날짜별 목록이라 하루가 지나면 새 가짜 주문으로 다시 채운다 (안 그러면 오늘 목록이 비어 보인다) */
      var day = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
      if (APP === 'karrot' && window.TSEED && FS._m.size && LS.getItem('__ctday') !== day) { var again = ''; try { again = sessionStorage.getItem('__ctre'); sessionStorage.setItem('__ctre', day); } catch (e) { again = day; } if (again !== day) return window.TRESET(); }
      if (APP === 'karrot' && !FS._m.size) LS.setItem('__ctday', day);
      if (window.TSEED && !FS._m.size) { var s = window.TSEED(); Object.keys(s).forEach(function (p) { FS.setItem(p, JSON.stringify(s[p])); }); }
      document.querySelectorAll('script[type="text/x-app"]').forEach(function (x) { var n = document.createElement('script'); if (x.hasAttribute('data-module')) n.type = 'module'; n.textContent = x.textContent; x.parentNode.replaceChild(n, x); });
      if (APP !== 'dream') badge();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
