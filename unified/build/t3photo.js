
  /* ── 택배입력 : 주소 사진 · 입금 캡처 (정식판에만 · build.py 가 끼워 넣는다) ──
     저장 모양은 드림 택배와 같다 : addrImgs(긴 변 900) · addrThumbs(420) · photos[{kind:'slip'}]
     장부 한 칸은 1MB 까지라, 모두 합쳐 64만 자를 넘으면 사진을 조금씩 더 줄여서 꼭 들어가게 한다 */
  var T3 = (function () {
    var P = [], work = 0, MAX = 6, LIM = 640000;
    function draw(img, side, q) { var w = img.width || img.naturalWidth, h = img.height || img.naturalHeight, k = Math.min(1, side / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); }
    function byTag(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }
    function open(f) { var tag = function () { var u = URL.createObjectURL(f); return byTag(u).finally(function () { setTimeout(function () { URL.revokeObjectURL(u); }, 3000); }); }; return window.createImageBitmap ? createImageBitmap(f, { imageOrientation: 'from-image' }).catch(tag) : tag(); }
    function size() { return P.reduce(function (a, p) { return a + p.full.length + (p.thumb || '').length; }, 0); }
    async function fit() { var step = [[900, .6], [760, .55], [640, .5], [520, .45]], i, n; for (i = 0; i < step.length && size() > LIM; i++) for (n = 0; n < P.length; n++) P[n].full = draw(await byTag(P[n].full), step[i][0], step[i][1]); }
    async function files(list, kind) {
      var a = Array.prototype.filter.call(list || [], function (f) { return f && /^image\//.test(f.type || 'image/'); }); if (!a.length) return;
      if (P.length + a.length > MAX) { toast('사진은 한 명에 ' + MAX + '장까지예요 · ใส่รูปได้สูงสุด ' + MAX); a = a.slice(0, Math.max(0, MAX - P.length)); } if (!a.length) return;
      work++; paint();
      for (var i = 0; i < a.length; i++) { try { var im = await open(a[i]); P.push({ kind: kind, full: draw(im, 900, .75), thumb: draw(im, 420, .62) }); if (im.close) im.close(); } catch (e) { toast('열 수 없는 사진이 있어요 · เปิดรูปไม่ได้'); } paint(); }
      try { await fit(); } catch (e) {} work--; paint();
    }
    function thumbs() { return P.map(function (p, i) { return '<span><img src="' + p.thumb + '" alt="" data-t3="zoom" data-i="' + i + '"><i>' + (p.kind === 'slip' ? '입금·글' : '주소') + '</i><button type="button" data-t3="del" data-i="' + i + '" aria-label="사진 빼기">✕</button></span>'; }).join('') + (work ? '<div class="t3st">사진 준비 중…</div>' : ''); }
    function paint() { var e = document.getElementById('t3Ph'), c = document.querySelector('#t3Cap span'); if (e) e.innerHTML = thumbs(); if (c) { c.textContent = capTxt(); c.parentNode.classList.toggle('on', c.textContent.charAt(0) === '✓'); } }
    function capTxt() { return P.some(function (p) { return p.kind === 'slip'; }) ? TH('✓ 입금 캡처 추가됨', '✓ ใส่สลิปแล้ว') : '+ 입금 캡처 (선택)'; }
    /* 모양은 원래 드림통합 그대로 : 점선 칸을 누르면 사진첩, 길게 누르면 붙여넣기 */
    function html() {
      return '<div class="pastebox"><label class="t3pk"><div style="font-size:22px">📷</div><div class="pt1">주소 사진 · 글 붙여넣기</div><div class="pt2">눌러서 사진 고르기 · 길게 눌러 붙여넣기</div><input type="file" accept="image/*" multiple data-t3f="addr" aria-label="주소 사진 고르기"></label><div class="t3ph" id="t3Ph">' + thumbs() + '</div><textarea id="t3text" placeholder="고객이 준 주소 글을 여기에 붙여넣기 (이름 · 전화 · 주소)">' + esc(state.t3.text) + '</textarea></div>'
        + '<label class="capbtn" id="t3Cap"><span>' + capTxt() + '</span><input type="file" accept="image/*" multiple data-t3f="slip" aria-label="입금 캡처 고르기"></label>';
    }
    function add(fb, txt) {
      var ad = P.filter(function (p) { return p.kind === 'addr'; });
      if (size() > 680000) { toast('사진이 너무 커요. 한 장 빼고 다시 눌러 주세요 · รูปใหญ่เกินไป ลบ 1 รูป'); return null; }
      var it = UNI.parcel(fb, txt, UNI_HELP.parse, { imgs: ad.map(function (p) { return p.full; }), thumbs: ad.map(function (p) { return p.thumb; }), slips: P.filter(function (p) { return p.kind === 'slip'; }).map(function (p) { return p.full; }) });
      P = []; if (ad.length || txt) read(it.id); return it;
    }
    /* AI 가 뒤에서 읽어 채운다. 못 읽어도 사진은 이미 저장됐고, 사장님이 '🤖 AI 엑셀 만들기' 안에서 보고 채운다 */
    var RUN = {}, BAD = {};
    function read(id) {
      RUN[id] = 1; delete BAD[id]; sync();
      UNI.readAddr(id).then(function (r) {
        delete RUN[id]; if (!r.ok) BAD[id] = r.why; sync(); var it = UNI.item(id) || {}, n = it.fb || it.name || '';
        toast(r.ok ? '🤖 ' + TH('주소를 읽었어요', 'อ่านที่อยู่แล้ว') + ' · ' + n : (it.name && it.phone && it.address ? '✅ ' + TH('주소까지 저장됐어요', 'บันทึกที่อยู่แล้ว') : (it.addrImgs || []).length ? '📷 ' + TH('사진은 저장됐어요. 주소는 사장님이 보고 적어요', 'บันทึกรูปแล้ว ไม่ต้องพิมพ์ เจ้าของจะกรอกให้') : '📝 ' + TH('글은 저장됐어요. 빠진 것은 사장님이 보고 적어요', 'บันทึกข้อความแล้ว เจ้าของจะกรอกส่วนที่ขาดให้')) + ' · ' + n);
      });
    }
    var WHY = { blank: '사진에서 주소를 못 찾았어요', key: 'AI 열쇠가 없거나 막혔어요', limit: 'AI 사용 한도가 찼어요', net: 'AI에 연결하지 못했어요' };
    function photos(it) { var t = it.addrThumbs || [], o = []; (Array.isArray(it.addrImgs) ? it.addrImgs : []).forEach(function (u, i) { if (/^data:image\//.test(u)) o.push({ u: u, t: /^data:/.test(t[i] || '') ? t[i] : u, k: '주소' }); }); (Array.isArray(it.photos) ? it.photos : []).forEach(function (p) { var u = typeof p === 'string' ? p : (p && p.src) || ''; if (/^data:image\//.test(u)) o.push({ u: u, t: u, k: '입금·글' }); }); return o; }
    function big(it) { var a = photos(it); if (!a.length) return it.raw ? '<div class="t3raw">' + esc(it.raw) + '</div>' : '<div class="t3st w">사진이 없어요 · ไม่มีรูป</div>'; return '<img class="t3big" src="' + esc(a[0].u) + '" alt="' + a[0].k + ' 사진" data-t3="big" data-id="' + esc(it.id) + '" data-i="0">' + (a.length > 1 ? pics(it, 1) : '') + (it.raw ? '<div class="t3raw">' + esc(it.raw) + '</div>' : ''); }
    function TH(k, t) { return SET.lang === 'th' ? t : k; }
    function lab(it) { var l = function (n, v) { return '<div class="' + (v ? '' : 'no') + '"><small>' + n + '</small><b>' + esc(v || TH('비어 있어요', 'ว่าง')) + '</b></div>'; }; return '<div class="t3lab">' + l(TH('받는 분', 'ผู้รับ'), it.name || it.fb) + l(TH('전화', 'โทร'), it.phone) + l(TH('우편번호', 'รหัสไปรษณีย์'), it.zip) + l(TH('주소', 'ที่อยู่'), it.address) + l(TH('메모', 'หมายเหตุ'), it.msg) + '</div>'; }
    /* ── 사장 확인 : 드림 택배 drReview · owner-ok 와 같은 규칙 (그날 넣은 손님 · 보류 아님 · 아직 확인 전) ── */
    var OE = {}, OL = null;
    function okd(c) { return !!c.ownerAt || (c.approved === true && c.ownerAt === undefined); }
    function dayOf(c) { return isoDateOf(c.addedAt || c.csAt || c.holdAt || c.addrAt || c.ownerAt || ''); }
    function today(f) { return D.board.filter(function (c) { return dayOf(c) === state.date && f(c); }); }
    function wait() { return today(function (c) { return !c.hold && !okd(c); }); }
    function ship() { return today(function (c) { return !!c.approved && !c.hold && okd(c); }); }
    function held() { return today(function (c) { return !!c.hold; }); }
    function ocard(c) {
      var e = OE[c.id], i = function (k, l, x) { return '<label>' + l + (x ? '<textarea rows="2" data-t3o="' + k + '" data-id="' + esc(c.id) + '">' + esc(e[k]) + '</textarea>' : '<input data-t3o="' + k + '" data-id="' + esc(c.id) + '" value="' + esc(e[k]) + '" autocomplete="off">') + '</label>'; }, b = function (a, cls, l) { return '<button type="button" class="' + cls + '" data-t3="' + a + '" data-id="' + esc(c.id) + '">' + l + '</button>'; };
      return '<article class="v2card t3j t3o" data-oid="' + esc(c.id) + '"><div class="ch"><span>' + esc(c.fb || c.name || '-') + '</span></div>' + (RUN[c.id] ? '<div class="t3st">🤖 AI가 주소를 읽고 있어요…</div>' : BAD[c.id] ? '<div class="t3st w">' + (WHY[BAD[c.id]] || WHY.net) + '. 고치기를 눌러 적어 주세요</div>' : '') + big(c)
        + (e ? i('name', '받는 분') + i('phone', '전화') + i('zip', '우편번호') + i('address', '주소', 1) + i('msg', '메모') + '<div class="t3pb" style="margin-top:12px">' + b('osave', 'bigbtn', '저장') + b('ocancel', 't3ln', '닫기') + '</div>' : lab(c) + '<div class="t3pb">' + b('ook', 't3ok', '✅ 확인<br>송장 대상으로') + b('oedit', 't3gr', '✏️<br>고치기') + b('ohold', 't3gr', '📦<br>킵·보류') + '</div>' + (photos(c).some(function (p) { return p.k === '주소'; }) && !RUN[c.id] ? b('again', 't3ln', '🤖 사진 다시 읽기') : '')) + '</article>';
    }
    function small(c, act, l) {  return '<div class="t3sm"><span><b>' + esc(c.fb || c.name || '-') + '</b><br>' + esc([c.name, c.address].filter(Boolean).join(' · ')) + '</span>' + (act ? '<button type="button" data-t3="' + act + '" data-id="' + esc(c.id) + '">' + l + '</button>' : '') + '</div>'; }
    /* ── 🤖 AI 엑셀 만들기 : 사장 확인 → 송장 대상 → CJ 엑셀 (드림 택배와 같은 32칸 · 같은 파일 이름 · 같은 보관함) ── */
    function fold(k, l, a) { return '<details class="v2card"' + (OL === k ? ' open' : '') + '><summary data-t3l="' + k + '">' + l + '</summary>' + a + '</details>'; }
    function body(side) {
      var w = wait(), s = ship(), h = held(), g = UNI.shipLog(state.date), o = SET.owner, x = '<div id="' + (side ? 't3Side' : 't3Sheet') + '">';
      if (o) x += '<div class="t3oh"><b>👀 사장 확인</b><span>' + (w.length ? w.length + '명 남음' : '다 봤어요 ✅') + '</span></div>' + w.map(ocard).join('');
      else if (w.length) x += '<div class="t3st w">' + TH('사장님 확인을 기다리는 손님 ' + w.length + '명', 'รอเจ้าของตรวจ ' + w.length + ' คน') + '</div>' + (side ? w.map(function (c) { return small(c); }).join('') : '');
      if (s.length) x += fold('s', '🚚 ' + TH('송장 대상 ', 'รายการส่ง ') + s.length + TH('명', ' คน'), s.map(function (c) { return o ? small(c, 'oback', '↩ 되돌리기') : small(c); }).join('')) + '<button type="button" class="bigbtn" data-t3="xls">📄 ' + TH('송장 엑셀 받기 · ' + s.length + '명', 'รับไฟล์ใบส่ง · ' + s.length + ' คน') + '</button>';
      else x += '<div class="v2card t3st">' + mdLabel(state.date) + ' · ' + TH('지금 뽑을 송장이 없어요', 'ยังไม่มีใบส่ง') + '</div>';
      if (g.length) x += fold('g', '📂 ' + mdShort(state.date) + ' ' + TH('뽑은 송장 ', 'ออกใบแล้ว ') + g.length + TH('명', ' คน'), g.map(function (c) { var n = o && UNI.item(c.id); return n && !n.approved && !n.hold ? small(c, 'oredo', '↩ 다시 넣기') : small(c); }).join('') + '<button type="button" class="t3ln" data-t3="xlsre">📄 ' + TH('이 날 엑셀 다시 받기', 'รับไฟล์อีกครั้ง') + '</button>');
      if (o && h.length) x += fold('h', '📦 킵·보류 ' + h.length + '명', h.map(function (c) { return small(c, 'ofree', '보류 풀기'); }).join(''));
      return x + '</div>';
    }
    function sheet() { openSheet('🤖 AI 엑셀 만들기', body()); }
    /* 열린 창(t3Sheet)과 PC 오른쪽 칸(t3Side)을 같이 새로 그린다. 글을 치는 중인 쪽은 건드리지 않는다 */
    function sync(f) { ['t3Sheet', 't3Side'].forEach(function (id) { var e = document.getElementById(id), a = document.activeElement; if (!e || (!f && a && e.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName))) return; var P = [e.closest('.sh-b'), e.closest('.sheet'), e.closest('.pcside')].filter(Boolean), Y = P.map(function (b) { return b.scrollTop; }); e.outerHTML = body(id === 't3Side'); P.forEach(function (b, i) { b.scrollTop = Y[i]; }); }); }
    function side() { return window.matchMedia('(min-width:1000px)').matches ? '<aside class="pcside" aria-label="송장 현황"><h3>📄 ' + mdLabel(state.date) + ' ' + TH('송장 현황', 'ใบส่ง') + '</h3>' + body(1) + '</aside>' : ''; }
    function excel(list, re) {
      var R0 = UNI_HELP.cj.build(list); if (!R0 || !R0.files.length) { toast('엑셀을 만들지 못했어요. 다시 눌러 주세요'); return; }
      var done = function () { var n = re ? 0 : UNI.shipped(list.map(function (c) { return c.id; })); if (n) { render(); sync(1); } toast('📄 ' + list.length + TH('명', ' คน') + (R0.noRoadN ? ' · 도로명없음 ' + R0.noRoadN + '명은 따로' : '') + (n ? ' · ' + TH('보관함에 넣었어요', 'เก็บแล้ว') : '')); };
      (SET.owner ? UNI_HELP.cj.share(R0.files) : Promise.resolve('fallback')).then(function (k) { if (k === 'abort') { toast('공유를 취소했어요'); return; } if (k === 'fallback') UNI_HELP.cj.down(R0.files); done(); });
    }
    function zoom(u) { var z = document.createElement('div'); z.className = 't3zx'; z.innerHTML = '<img alt="" src="' + esc(u) + '"><b>✕ 닫기 · ปิด</b>'; z.addEventListener('click', function (e) { e.stopPropagation(); z.remove(); }); document.body.appendChild(z); }
    function pics(it, from) { var a = photos(it).slice(from || 0); return a.length ? '<div class="t3ph">' + a.map(function (p, i) { return '<span><img src="' + esc(p.t) + '" alt="' + p.k + ' 사진" data-t3="big" data-id="' + esc(it.id) + '" data-i="' + (i + (from || 0)) + '"><i>' + p.k + '</i></span>'; }).join('') + '</div>' : ''; }
    document.addEventListener('change', function (e) { var k = e.target && e.target.getAttribute && e.target.getAttribute('data-t3f'); if (!k) return; var l = Array.prototype.slice.call(e.target.files || []); e.target.value = ''; files(l, k); });
    document.addEventListener('paste', function (e) { if (!document.getElementById('t3Ph')) return; var d = e.clipboardData, l = []; if (!d) return; Array.prototype.forEach.call(d.items || [], function (x) { if (x.kind === 'file' && /^image\//.test(x.type)) { var f = x.getAsFile(); if (f) l.push(f); } }); if (!l.length) l = Array.prototype.filter.call(d.files || [], function (f) { return /^image\//.test(f.type); }); if (l.length) { e.preventDefault(); files(l, 'addr'); } });
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest && e.target.closest('[data-t3]'); if (!b) return; var a = b.getAttribute('data-t3'), i = +b.getAttribute('data-i');
      if (a === 'del') { P.splice(i, 1); paint(); } else if (a === 'zoom') { if (P[i]) zoom(P[i].full); } else if (a === 'big') { var it = UNI.item(b.getAttribute('data-id')); var ph = it ? photos(it)[i] : null; if (ph) zoom(ph.u); }
      else if (a === 'xls') { var L = ship(); if (L.length) excel(L); }
      else if (a === 'xlsre') excel(UNI.shipLog(state.date), 1);
      else if (a === 'again') read(b.getAttribute('data-id'));
      else if (a.charAt(0) === 'o') own(a, b.getAttribute('data-id'));
    });
    function own(a, id) {
      var c = UNI.item(id), at = new Date().toISOString(), say = ''; if (!c || !SET.owner) return;
      if (a === 'oedit') { OE[id] = { name: c.name || '', phone: c.phone || '', zip: c.zip || '', address: c.address || '', msg: c.msg || '' }; sync(1); return; }
      if (a === 'ocancel') { delete OE[id]; sync(1); return; }
      var p = null;
      if (a === 'ook') { if (!String(c.address || '').trim()) { toast('주소가 비어 있어요. 고치기를 먼저 눌러 주세요'); return; } p = { approved: true, hold: false, ownerAt: at, addrAt: at, ai2: null }; if (!String(c.phone || '').trim()) p.phone = UNI.PHONE; if (!String(c.msg || '').trim()) p.msg = '외국인사진필수'; if (!String(c.name || '').trim()) p.name = c.fb || ''; say = '✅ 송장 대상으로 보냈어요'; }
      else if (a === 'ohold') { p = { hold: true, approved: false, holdAt: at }; say = '📦 킵·보류로 옮겼어요'; }
      else if (a === 'ofree') { p = { hold: false }; say = '보류를 풀었어요'; }
      else if (a === 'oback') { p = { approved: false, ownerAt: null }; say = '사장 확인으로 되돌렸어요'; }
      else if (a === 'oredo') { p = { approved: true, hold: false }; say = '송장 대상에 다시 넣었어요'; }
      else if (a === 'osave') { p = { roadSrc: 'owner', roadAt: at, ai2: null }; var e = OE[id] || {}; ['name', 'phone', 'zip', 'address', 'msg'].forEach(function (k) { p[k] = String(e[k] || '').replace(/\s+/g, ' ').trim(); }); delete OE[id]; say = '저장했어요'; }
      if (p && UNI.parcelEdit(id, p)) { delete BAD[id]; render(); sync(1); toast(say); }
    }
    document.addEventListener('input', function (e) { var k = e.target && e.target.getAttribute && e.target.getAttribute('data-t3o'), o = k && OE[e.target.getAttribute('data-id')]; if (o) o[k] = e.target.value; });
    document.addEventListener('click', function (e) { var m = e.target && e.target.closest && e.target.closest('[data-t3l]'); if (m) { var v = m.getAttribute('data-t3l'); OL = OL === v ? null : v; } });
    return { html: html, add: add, sheet: sheet, sync: sync, side: side, pics: pics, count: function () { return P.length; }, busy: function () { return work > 0; } };
  })();
