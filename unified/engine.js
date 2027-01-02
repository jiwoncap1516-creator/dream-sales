/* 드림통합(정식) — 실제 장부 연결
   · 판매/킵/설정/AI발송 = shops/dream-sales      (드림 정산과 같은 장부, 같은 저장 모양)
   · 주소/CS/포장체크     = shops/dream-delivery   (드림 택배와 같은 장부, 같은 저장 모양)
   · 바뀐 문서만, 바뀐 칸만 최신 값 위에 덧써서 저장한다 (다른 폰이 고친 칸을 덮지 않게)
   · 첫 자료는 반드시 서버에서 받은 것만 쓴다. 못 받으면 화면을 열지 않는다
   · ?shop=dream-sales-test-○○ 로 열면 실제 장부가 아닌 검증 구역을 쓴다 */
(function () {
  'use strict';
  var CONF = { apiKey: 'AIzaSyBCHp7YWGhFD3lV7tHjDM5MMXDvDSv_nP4', authDomain: 'dream-karrot-shop.firebaseapp.com', projectId: 'dream-karrot-shop', storageBucket: 'dream-karrot-shop.firebasestorage.app', messagingSenderId: '388518468471', appId: '1:388518468471:web:f8d5f901ca38d6f3369f72' };
  var FB = 'https://www.gstatic.com/firebasejs/11.6.1/firebase-';
  var zone = ''; try { zone = new URLSearchParams(location.search).get('shop') || ''; } catch (e) {}
  if (!/^dream-sales-test[0-9a-z-]*$/.test(zone)) zone = '';
  var SA = zone || 'dream-sales', DE = zone ? zone.replace('dream-sales', 'dream-delivery') : 'dream-delivery';
  var LK = zone ? 'uni_' + zone + '_' : 'uni_';
  function lg(k) { try { return localStorage.getItem(LK + k); } catch (e) { return null; } }
  function ls(k, v) { try { if (v == null) localStorage.removeItem(LK + k); else localStorage.setItem(LK + k, v); } catch (e) {} }
  function J(x, d) { try { var v = JSON.parse(x); return v == null ? d : v; } catch (e) { return d; } }
  function cp(o) { return JSON.parse(JSON.stringify(o)); }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function nowIso() { return new Date().toISOString(); }
  function today() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
  var DEV = lg('dev'); if (!DEV) { DEV = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); ls('dev', DEV); }

  /* ── 서버 사본 (받은 그대로) ── */
  var R = { sales: {}, keep: {}, trash: {}, kv: {}, aiq: {}, items: {}, cs: {}, dkv: {}, dday: {}, daylog: {} };
  var D = {}, LAST = { sales: {}, kv: {}, p30: {}, aiq: {}, items: {} }, ARCH = {};
  var F = null, db = null, cfg = {}, ready = false, onChange = null, out = {}, seq = 0, bad = false;

  function id36(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  function docId(k, max) { var e = encodeURIComponent(k); return e.length <= max ? e : 'h_' + id36(k); }
  function aiId(k) { try { return 'q' + btoa(unescape(encodeURIComponent(k))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); } catch (e) { return 'q' + k.replace(/[^0-9A-Za-z_-]/g, '_'); } }

  /* ── 보내기 : 서버가 받았다고 할 때까지 이 폰에 적어 둔다 ── */
  function keepOut() { var s = {}, n = 0; Object.keys(out).forEach(function (k) { var d = out[k].d; if (d && typeof d.d === 'string' && d.d.length > 150000) return; s[k] = out[k]; n++; }); ls('outbox', n ? JSON.stringify(s) : null); paint(); }
  function send(key) {
    var o = out[key]; if (!o || !db) return;
    var ref = F.doc(db, 'shops', o.s, o.c, o.i), n = o.n;
    (o.d == null ? F.deleteDoc(ref) : F.setDoc(ref, o.d, o.m ? { merge: true } : {})).then(function () {
      if (out[key] && out[key].n === n) { delete out[key]; bad = false; keepOut(); }
    }).catch(function (e) { console.warn('[uni] write', key, e && e.message); bad = true; paint(); });
  }
  function put(s, c, i, d, merge) {
    var key = s + '/' + c + '/' + i; out[key] = { s: s, c: c, i: i, d: d, m: !!merge, n: ++seq, t: Date.now() }; keepOut(); send(key);
  }
  function flush() { Object.keys(out).forEach(send); }

  /* ── 드림 정산 장부 쓰기 ── */
  function kvPut(k, raw) {
    if (raw == null) { delete R.kv[k]; put(SA, 'kv', docId(k, 500), null); return; }
    R.kv[k] = raw; if (raw.length > 600000) return;
    put(SA, 'kv', docId(k, 500), { k: k, v: raw, t: Date.now(), by: DEV });
  }
  function kvJ(k, d) { return J(R.kv[k], d); }
  function salePut(id, rec) {
    if (!rec) { delete R.sales[id]; put(SA, 'sales', id, null); return; }
    var raw = JSON.stringify(rec); R.sales[id] = raw;
    put(SA, 'sales', id, { d: raw, t: Date.now(), by: DEV, date: rec.date || '', seller: rec.seller || '', no: rec.no || '' });
  }
  function keepMap() { var m = {}; Object.keys(R.keep).forEach(function (k) { var v = J(R.keep[k], null); if (v) m[k] = v; }); return m; }
  function keepPut(m) {
    Object.keys(m).forEach(function (k) { var v = JSON.stringify(m[k]); if (R.keep[k] !== v) { R.keep[k] = v; put(SA, 'keep', docId(k, 500), { k: k, v: v, t: Date.now(), by: DEV }); } });
    Object.keys(R.keep).forEach(function (k) { if (!(k in m)) { delete R.keep[k]; put(SA, 'keep', docId(k, 500), null); } });
  }
  function fbKey(o) { var fb = String((o && o.fb) || '').trim(); if (fb && fb !== '-') return 'fb:' + fb.toLowerCase(); return 'tt:' + String((o && o.tt) || '').trim().toLowerCase(); }
  function val(x) { return !x || x.canceled ? 0 : Math.max(0, (Math.max(0, Number(x.amount) || 0)) - Math.max(0, Number(x.refundAmount) || 0)); }
  function active(x) { return !!x && !x.canceled && (!Number(x.amount) || val(x) > 0); }
  function keepItem(x) {
    return { saleId: x.id || x.saleId || '', no: x.no || '', amount: Number(x.amount || 0), refundAmount: Math.max(0, Number(x.refundAmount) || 0), canceled: !!x.canceled, canceledAt: x.canceledAt || '', editedAt: x.editedAt || '', memo: x.memo || '', date: x.date || today(), seller: x.seller || 's1', sellerName: x.sellerName || '', paid: x.paid === 'paid' ? 'paid' : 'unpaid', tt: x.tt || '', fb: x.fb || '' };
  }
  function keepDrop(m, id) {
    var had = false;
    Object.keys(m).forEach(function (k) { var it = m[k].items || []; if (it.some(function (i) { return i && i.saleId === id; })) had = true; m[k].items = it.filter(function (i) { return !(i && i.saleId === id); }); if (!m[k].items.length) delete m[k]; });
    return had;
  }
  function days() { var a = kvJ('sb_daylog_index', []); return (Array.isArray(a) ? a : []).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d)); }); }
  function daylog(d) { var r = kvJ('sb_daylog_' + d, null); return r && r.date && Array.isArray(r.sales) ? r : null; }
  function sellerNm(s) { var o = kvJ('sb_sellers', null) || {}; return o[(s || 's1') + 'Name'] || s; }

  function saleNew(s) {
    var rec = { id: s.id, seller: s.seller || 's1', paid: 'unpaid', no: String(s.no || ''), tt: s.tt || '', fb: s.fb || '', amount: Number(s.amount) || 0, date: s.date || today() };
    if (rec.tt && rec.fb) {
      var db0 = kvJ('sb_cust_db', {}), a = Array.isArray(db0[rec.tt]) ? db0[rec.tt] : [];
      if (a.indexOf(rec.fb) < 0) { db0[rec.tt] = a.concat(rec.fb); kvPut('sb_cust_db', JSON.stringify(db0)); }
    }
    salePut(rec.id, rec);
    if (active(rec)) {
      var k = fbKey(rec), m = keepMap(), cur = m[k] || { fb: rec.fb, tt: rec.tt, items: [] };
      cur.items = (cur.items || []).filter(function (i) { return i && i.saleId !== rec.id; }).concat(keepItem(rec));
      cur.fb = rec.fb || cur.fb || ''; cur.tt = rec.tt || cur.tt || ''; cur.updatedAt = nowIso(); m[k] = cur; keepPut(m);
    }
    return rec;
  }
  /* 드림 정산 writeRecord 와 같은 규칙 : 판매 줄 · 마감기록 · 킵 · 분류표를 함께 고친다 */
  function saleEdit(id, patch) {
    var live = J(R.sales[id], null), prev = live, day = ARCH[id];
    if (!prev && day) prev = (daylog(day).sales || []).filter(function (x) { return x.id === id; })[0];
    if (!prev) return false;
    var next = Object.assign(cp(prev), patch); next.editedAt = nowIso();
    if ('seller' in patch) next.sellerName = sellerNm(next.seller);
    if (Object.keys(patch).some(function (k) { return k !== 'seller'; })) { next.amount = Number(next.amount) || 0; next.refundAmount = Number(next.refundAmount) || 0; ['no', 'tt', 'fb'].forEach(function (k) { if (next[k] != null) next[k] = String(next[k]).trim().slice(0, 160); }); }
    if (live) salePut(id, next);
    var arch = false;
    days().forEach(function (d) {
      var rec = daylog(d); if (!rec || !rec.sales.some(function (x) { return x && x.id === id; })) return;
      arch = true; rec.sales = rec.sales.map(function (x) { return x.id === id ? Object.assign({}, cp(next), { date: next.date || d }) : x; }); rec.savedAt = next.editedAt;
      kvPut('sb_daylog_' + d, JSON.stringify(rec));
    });
    var m = keepMap(), had = keepDrop(m, id);
    if ((had && !live && !arch) || ((live || had) && active(next) && !next.packed)) {
      var k = fbKey(next), g = m[k] || { tt: next.tt || '', fb: next.fb || '', items: [] };
      g.items.push(keepItem(next)); g.updatedAt = next.editedAt; m[k] = g;
    }
    if (had || live) keepPut(m);
    cls(id, next); return true;
  }
  function cls(id, next) {
    var kept = null;
    (kvJ('sb_cls_index', []) || []).forEach(function (tok) {
      var p = String(tok).split('|'), key = 'sb_cls_day_' + p[0] + '_r' + (parseInt(p[1], 10) || 1), rec = kvJ(key, null);
      if (!rec || !Array.isArray(rec.customers) || (rec.ids || []).indexOf(id) < 0) return;
      if (!kept) { kept = {}; Object.keys(R.keep).forEach(function (k) { ((J(R.keep[k], {}) || {}).items || []).forEach(function (i) { if (i && i.saleId) kept[i.saleId] = 1; }); }); }
      var dl = daylog(rec.date), by = {}; ((dl && dl.sales) || []).forEach(function (x) { by[x.id] = x; });
      var map = {}, ord = [];
      rec.ids.forEach(function (i) {
        var x = i === id ? next : J(R.sales[i], null) || by[i]; if (!active(x) || (x.date || rec.date) !== rec.date) return;
        var k = fbKey(x); if (!map[k]) { map[k] = { key: k, tt: x.tt || '-', fb: x.fb || '-', items: [] }; ord.push(k); } map[k].items.push(x);
      });
      rec.customers = ord.map(function (k) {
        var g = map[k], it = g.items, done = it.every(function (x) { return !!x.packed; }), kn = it.filter(function (x) { return !x.packed && kept[x.id]; }).length;
        return { key: g.key, tt: g.tt, fb: g.fb, nos: it.map(function (x) { return x.no || '-'; }).join(' · '), count: it.length, sum: it.reduce(function (a, x) { return a + val(x); }, 0), paid: it.every(function (x) { return x.paid === 'paid'; }), status: done ? 'done' : (kn ? 'keep' : 'todo') };
      });
      var t = { customers: rec.customers.length, items: 0, done: 0, keep: 0, todo: 0, sum: 0, paidAmt: 0, unpaidAmt: 0 };
      rec.customers.forEach(function (r) { t.items += r.count; t.sum += r.sum; t[r.status]++; if (r.paid) t.paidAmt += r.sum; else t.unpaidAmt += r.sum; });
      rec.totals = t; rec.editedAt = nowIso(); kvPut(key, JSON.stringify(rec));
    });
  }
  /* 지운 줄은 드림 정산의 '복구' 보관함에 남긴다. 마감기록에 있던 줄은 지우지 않고 취소로 표시한다 */
  function saleDel(id) {
    var live = J(R.sales[id], null);
    if (ARCH[id] || days().some(function (d) { var r = daylog(d); return r && r.sales.some(function (x) { return x && x.id === id; }); })) saleEdit(id, { canceled: true, canceledAt: nowIso(), packed: false });
    if (live) {
      var b = kvJ('sb_reset_backup', { items: [] }), by = {}; (b.items || []).forEach(function (i) { if (i && i.id) by[i.id] = i; }); by[id] = live;
      kvPut('sb_reset_backup', JSON.stringify({ at: nowIso(), items: Object.keys(by).map(function (k) { return by[k]; }) }));
      salePut(id, null);
    }
    var m = keepMap(); if (keepDrop(m, id)) keepPut(m);
  }

  /* ── 드림 택배 장부 쓰기 ── */
  function dkvPut(k, raw) { R.dkv[k] = raw; put(DE, 'kv', docId(k, 400), { k: k, v: raw, t: Date.now(), by: DEV }); }
  function docPut(coll, pre, id, rec) { var raw = JSON.stringify(rec); R[coll][pre + id] = { d: raw, t: Date.now() }; put(DE, coll, docId(id, 400), { k: pre + id, d: raw, t: Date.now(), by: DEV }); }
  function csDone(id, on) {
    var c = J((R.cs['fbcs_cs_' + id] || {}).d, null); if (!c) return;
    docPut('cs', 'fbcs_cs_', id, Object.assign(c, { cs: on ? 'done' : 'todo', csDoneAt: on ? nowIso() : null, csHold: false, csHoldAt: null, csHoldReason: '', csHoldNote: '' })); build();
  }
  function parcel(fb, raw, parse, ph) {
    ph = ph || {};
    var p = parse(raw, fb), id = 'm_' + Date.now(), at = nowIso();
    var it = { id: id, kind: 'manual', fb: fb, name: p.name || '', phone: p.phone || UNI.PHONE, zip: p.zip || '', address: p.address || '', msg: '외국인사진필수', raw: raw, jibun: p.address || '', roadSrc: p.address ? 'parse' : '', roadAt: at, amount: null, paid: null, approved: false, hold: false, csNeed: false, cs: 'todo', note: '', photos: (ph.slips || []).map(function (x) { return { kind: 'slip', src: x }; }), addrImgs: ph.imgs || [], addrThumbs: ph.thumbs || [], boxCount: 1, addedAt: at };
    docPut('items', 'fbcs_item_', id, it);
    var ids = J(R.dkv.fbcs_new_ids, []); if (!Array.isArray(ids)) ids = []; ids.push(id); dkvPut('fbcs_new_ids', JSON.stringify(ids));
    build(); return it;
  }

  function itemNow(id) { return J((R.items['fbcs_item_' + id] || {}).d, null); }
  function parcelEdit(id, patch) { var it = itemNow(id); if (!it) return null; it = Object.assign(it, patch); docPut('items', 'fbcs_item_', id, it); build(); return it; }
  /* 송장 엑셀을 뽑은 뒤 : 드림 택배 archiveShipped 와 같은 일 — 오늘 보관함에 합치기 → 되돌리기용 백업 → 송장 대상에서 빼기 */
  function shipLog(d) { var r = J((R.daylog['fbcs_daylog_' + d] || {}).d, null); return r && Array.isArray(r.items) ? r.items : []; }
  function boxes(c) { var n = Number(c.boxCount); return isFinite(n) && n >= 1 ? Math.min(99, Math.round(n)) : 1; }
  /* 오늘 보관함에 합치기 : 드림 택배 saveDaylog 와 같은 일 ('오늘 송장 등록 완료' · 송장 엑셀이 함께 쓴다) */
  function daySave(L) {
    var d = today(), m = [], has = {};
    L.map(function (c) { var a = c.amount == null || c.amount === '' ? null : Number(c.amount); return { id: c.id, manual: !!c.manual, kind: c.kind || 'addr', name: c.name || '', fb: c.fb || '', phone: c.phone || '', zip: c.zip || '', address: c.address || '', msg: c.msg || '', boxCount: boxes(c), amount: isFinite(a) ? a : null }; }).concat(shipLog(d)).forEach(function (x) { if (x && x.id && !has[x.id]) { has[x.id] = 1; m.push(x); } });
    docPut('daylog', 'fbcs_daylog_', d, { date: d, savedAt: nowIso(), items: m, cases: m.length, boxes: m.reduce(function (a, x) { return a + boxes(x); }, 0), amount: m.reduce(function (a, x) { return a + (Number(x.amount) || 0); }, 0) });
    R.dday[d] = { date: d, savedAt: nowIso(), count: m.length };
    var ix = J(R.dkv.fbcs_daylog_index, []); if (!Array.isArray(ix)) ix = []; if (ix.indexOf(d) < 0) { ix.push(d); ix.sort().reverse(); dkvPut('fbcs_daylog_index', JSON.stringify(ix)); }
  }
  /* ✅ 오늘 송장 등록 완료 : 지금 송장 대상(사장 확인됨 · 보류 아님)을 보관함에 남긴다. 송장 대상에서 빼지는 않는다 */
  function closeDay() { var L = D.items.filter(function (c) { return c.approved && !c.hold; }); if (L.length) { daySave(L); build(); } return L.length; }
  function shipped(ids) {
    var d = today(), L = ids.map(itemNow).filter(Boolean); if (!L.length) return 0;
    daySave(L);
    var b = J(R.dkv.fbcs_cj_backup, null), keep = b && Array.isArray(b.ids) && b.at && new Date(Date.parse(b.at) + 32400000).toISOString().slice(0, 10) === d ? b.ids.slice() : [];
    L.forEach(function (c) { if (keep.indexOf(c.id) < 0) keep.push(c.id); }); dkvPut('fbcs_cj_backup', JSON.stringify({ at: nowIso(), ids: keep }));
    L.forEach(function (c) { docPut('items', 'fbcs_item_', c.id, Object.assign(c, { approved: false, ownerAt: c.ownerAt || nowIso() })); });
    build(); return L.length;
  }
  /* 사진·글 → 이름·전화·우편번호·주소 : 드림 택배 oaReadCustomer · aiFill 과 같은 모델 · 같은 물음 · 같은 저장 모양 */
  var AK = '';
  function aiKey() { return AK ? Promise.resolve(AK) : F.getDoc(F.doc(db, 'shops', 'common', 'config', 'openai')).then(function (d) { AK = d.exists() ? String((d.data() || {}).apiKey || '') : ''; return AK; }); }
  function one(v) { return String(v || '').replace(/\s+/g, ' ').trim(); }
  function tel(v) { var d = String(v || '').replace(/[^0-9]/g, ''); if (d.indexOf('82') === 0 && d.length >= 10) d = '0' + d.slice(2); if (d.length === 11 && d[0] === '0') return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7); if (d.length === 10 && d[0] === '0') return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6); return String(v || '').trim(); }
  function readAddr(id) {
    var it = itemNow(id); if (!it) return Promise.resolve({ ok: false, why: 'gone' });
    var imgs = (it.addrImgs || []).filter(function (u) { return /^data:image\//.test(u); }).slice(0, 3), txt = String(it.raw || '').trim().slice(0, 1500);
    if (!imgs.length && !txt) return Promise.resolve({ ok: false, why: 'empty' });
    return aiKey().then(function (key) {
      if (!key) return { ok: false, why: 'key' };
      var say = '아래 ' + (imgs.length ? '사진' + (imgs.length > 1 ? ' ' + imgs.length + '장' : '') + (txt ? '과 사진 밑 글' : '') : '글') + '에서 받는분 정보를 읽어 JSON으로만 답해 주세요.' + (txt ? '\n\n[사진 밑 글 / 고객이 올린 글]\n' + txt : '');
      var body = JSON.stringify({ model: 'gpt-4o-mini', temperature: 0, max_tokens: 500, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: UNI_HELP.sys }, { role: 'user', content: [{ type: 'text', text: say }].concat(imgs.map(function (u) { return { type: 'image_url', image_url: { url: u, detail: 'high' } }; })) }] });
      var ac = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { if (ac) ac.abort(); }, 45000);
      return fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: body, signal: ac ? ac.signal : undefined }).then(function (r) {
        if (!r.ok) return { ok: false, why: r.status === 401 ? 'key' : r.status === 429 ? 'limit' : 'net' };
        return r.json().then(function (j) {
          var c = (((j.choices || [])[0] || {}).message || {}).content || '{}', m = /\{[\s\S]*\}/.exec(c), a = J(m ? m[0] : '', null); if (!a) return { ok: false, why: 'net' };
          var name = one(a.name), phone = tel(a.phone), zip = String(a.zip || '').replace(/[^0-9]/g, '').slice(0, 5), addr = one(a.address), memo = one(a.memo || a.msg), cur = itemNow(id); if (!cur) return { ok: false, why: 'gone' };
          var msg = String(cur.msg || '').trim(); if (memo) msg = msg.indexOf(memo) >= 0 ? msg : /외국인사진필수/.test(msg) && !/외국인사진필수/.test(memo) ? memo + ' ' + msg : msg ? msg + ' ' + memo : memo;
          var p = { name: name || cur.name || '', phone: phone || cur.phone || '', zip: zip || cur.zip || '', address: addr || cur.address || '', msg: msg, aiRead: { at: nowIso(), model: 'gpt-4o-mini', src: imgs.length ? (txt ? 'both' : 'photo') : 'text', result: { name: name, phone: phone, zip: zip, address: addr, memo: memo } } };
          if (addr && addr !== String(cur.address || '').trim()) p.ai2 = null;
          return { ok: !!(name || phone || addr), why: 'blank', it: parcelEdit(id, p) };
        });
      }).finally(function () { clearTimeout(tm); });
    }).catch(function () { return { ok: false, why: 'net' }; });
  }

  /* ── 서버 사본 → 화면용 자료 ── */
  function build() {
    var sales = [], has = {}, i, k;
    for (k in R.sales) { var s = J(R.sales[k], null); if (s && typeof s === 'object') { if (!s.id) s.id = k; if (!s.date) s.date = today(); has[s.id] = 1; sales.push(s); } }
    ARCH = {};
    days().sort().reverse().forEach(function (d) { var r = daylog(d); if (r) r.sales.forEach(function (x) { if (x && x.id && !has[x.id]) { has[x.id] = 1; ARCH[x.id] = d; sales.push(Object.assign({}, x, { date: x.date || d })); } }); });
    D.sales = sales; LAST.sales = {}; sales.forEach(function (x) { LAST.sales[x.id] = JSON.stringify(x); });
    D.keep = Object.keys(R.keep).sort().map(function (k) { return J(R.keep[k], null); }).filter(function (g) { return g && (g.items || []).length; });
    D.kv = {}; ['sb_sellers', 'sb_hold_by_fb', 'sb_ai_tags', 'sb_kr_by_fb'].forEach(function (k) { var v = kvJ(k, null); if (v) D.kv[k] = v; });
    if (R.kv.sb_notice_tpl != null) D.kv.sb_notice_tpl = R.kv.sb_notice_tpl;
    for (k in R.kv) if (/^sb_fee_s\d+$/.test(k)) D.kv[k] = Number(R.kv[k]);
    LAST.kv = cp(D.kv); D.manual = kvJ('sb_uni_manual_sales', {});
    D.aiq = {}; for (k in R.aiq) if (R.aiq[k].key) D.aiq[String(R.aiq[k].key).trim().toLowerCase()] = R.aiq[k];
    LAST.aiq = {}; for (k in D.aiq) LAST.aiq[k] = JSON.stringify(D.aiq[k]);
    var hid = J(R.dkv.fbcs_hidden, []), nid = J(R.dkv.fbcs_new_ids, []), on = {}; (Array.isArray(nid) ? nid : []).forEach(function (x) { on[x] = 1; }); (Array.isArray(hid) ? hid : []).forEach(function (x) { delete on[x]; });
    D.items = []; for (k in R.items) { var t = J(R.items[k].d, null); if (t && typeof t === 'object') D.items.push(t); }
    D.board = D.items.filter(function (x) { return on[x.id]; });
    D.cs = []; for (k in R.cs) { var c = J(R.cs[k].d, null); if (c && typeof c === 'object') D.cs.push(c); }
    D.p30 = {}; for (k in R.dkv) if (k.indexOf('fbcs_p30|') === 0) { var p = J(R.dkv[k], null); if (p) D.p30[k.slice(9)] = p; }
    LAST.p30 = {}; for (k in D.p30) LAST.p30[k] = JSON.stringify(D.p30[k]);
    D.dkv = { csdone: {}, t3done: J(R.dkv.fbcs_uni_t3done, {}) };
    D.daylog = Object.keys(R.dday).sort().map(function (d) { return R.dday[d]; });
    D.meta = { version: 1 };
  }

  /* ── 화면에서 바꾼 것 → 바뀐 칸만 찾아 저장 ── */
  function diff(a, b) { var o = {}; Object.keys(b).forEach(function (k) { if (!same(a[k], b[k])) o[k] = b[k]; }); return o; }
  function commit(key) {
    var k;
    if (key === 'sales') {
      var now = {}; D.sales.slice().forEach(function (s) {
        now[s.id] = 1; var l = LAST.sales[s.id], js = JSON.stringify(s); if (l === js) return;
        if (!l) saleNew(s); else { var p = diff(JSON.parse(l), s); delete p.editedAt; if (Object.keys(p).length) saleEdit(s.id, p); }
      });
      Object.keys(LAST.sales).forEach(function (id) { if (!now[id]) saleDel(id); });
    } else if (key === 'kv') {
      var s0 = LAST.kv.sb_sellers || {}, s1 = D.kv.sb_sellers;
      if (s1 && !same(s0, s1)) { var cur = kvJ('sb_sellers', {}) || {}; Object.assign(cur, diff(s0, s1)); Object.keys(s0).forEach(function (x) { if (!(x in s1)) delete cur[x]; }); kvPut('sb_sellers', JSON.stringify(cur)); }
      Object.keys(Object.assign({}, LAST.kv, D.kv)).forEach(function (x) { if (/^sb_fee_s\d+$/.test(x) && D.kv[x] !== LAST.kv[x]) kvPut(x, D.kv[x] == null ? null : String(D.kv[x])); });
    } else if (key === 'p30') {
      for (k in D.p30) if (JSON.stringify(D.p30[k]) !== LAST.p30[k]) dkvPut('fbcs_p30|' + k, JSON.stringify(D.p30[k]));
    } else if (key === 'dkv') { if (!same(J(R.dkv.fbcs_uni_t3done, {}), D.dkv.t3done)) dkvPut('fbcs_uni_t3done', JSON.stringify(D.dkv.t3done)); }
    build();
  }
  function manual(m) { kvPut('sb_uni_manual_sales', JSON.stringify(m || {})); build(); }

  /* 🤖 AI 대행발송 — 드림 정산 aiRequest 와 같은 문서. 같은 내용을 두 번 넣지 않는다 */
  function aiSend(g, sig, text, pick) {
    var id = aiId(g.key), ex = R.aiq[id], eq = !!(ex && ex.sig && ex.sig === sig), st = ex && (ex.status === 'sent' || ex.status === 'failed' ? ex.status : 'queued');
    if (eq && st !== 'failed') return st;
    var kr = (D.kv.sb_kr_by_fb || {})[fbKey(g)], nm = g.fb && g.fb !== '-' ? g.fb : (g.tt || '');
    var d = {
      key: g.key, date: today(), fb: g.fb || '', tt: g.tt || '', name: nm, kr: (kr && kr.kr) || UNI.krDraft(nm) || '',
      items: g.items.map(function (x) { return { id: x.id || '', no: x.no || '', amount: val(x), origAmount: Number(x.amount || 0), refundAmount: Number(x.refundAmount || 0) }; }),
      nos: g.items.map(function (x) { return x.no || '-'; }).join(', '), count: g.items.length, subtotal: g.sum, shipFee: g.shipFee, total: g.total, text: text, sig: sig,
      status: 'queued', pick: pick ? String(pick) : '', failReason: '', cand: [], attempts: ((eq && ex.attempts) || 0) + 1, requestedAt: Date.now(), updatedAt: Date.now(), lang: UNI.lang || 'ko', by: DEV
    };
    R.aiq[id] = Object.assign({}, ex || {}, d); put(SA, 'ai_send_queue', id, d, true); build(); return 'new';
  }

  /* ── 받기 ── */
  var tm = 0;
  function bump() { if (!ready || tm) return; tm = setTimeout(function () { tm = 0; build(); if (onChange) onChange(); }, 150); }
  function mine(s, c, i) { return !!out[s + '/' + c + '/' + i]; }   /* 아직 못 보낸 내 값이 있으면 서버의 옛 값으로 되돌리지 않는다 */
  function watch(s, c, fn) {
    return new Promise(function (ok, no) {
      var got = false;
      F.onSnapshot(F.collection(db, 'shops', s, c), { includeMetadataChanges: true }, function (q) {
        if (q.metadata.fromCache && !got) return;
        /* 처음에는 '바뀐 것' 이 아니라 전체를 읽는다. 자료가 많으면 일부만 담긴 첫 묶음(fromCache)이 먼저 오는데,
           그것을 건너뛰고 '바뀐 것' 만 읽으면 첫 묶음에 있던 기록이 빠진다 (2027-01-02 실제 장부에서 12/13 이 빠졌음) */
        if (!got) { q.forEach(function (d) { fn(d.id, d.data() || {}); }); got = true; ok(); return; }
        q.docChanges().forEach(function (ch) { if (mine(s, c, ch.doc.id)) return; fn(ch.doc.id, ch.type === 'removed' ? null : (ch.doc.data() || {})); });
        bump();
      }, function (e) { console.warn('[uni] watch', c, e && e.message); bad = true; paint(); if (!got) no(e); });
    });
  }
  var kOf = {};
  function kvIn(store, tag) { return function (i, o) { var n = tag + i, k = (o && typeof o.k === 'string' && o.k) || kOf[n]; if (!k) { try { k = decodeURIComponent(i); } catch (e) { k = i; } } kOf[n] = k; if (!o) delete store[k]; else if (typeof o.v === 'string') store[k] = o.v; }; }
  function docIn(store, tag) { return function (i, o) { var n = tag + i, k = (o && typeof o.k === 'string' && o.k) || kOf[n]; if (!k) return; kOf[n] = k; if (!o) { delete store[k]; return; } if (typeof o.d === 'string' && (!store[k] || (o.t || 0) >= store[k].t)) store[k] = { d: o.d, t: o.t || 0 }; }; }
  function load() {
    return Promise.all([
      watch(SA, 'sales', function (i, o) { if (!o) delete R.sales[i]; else if (typeof o.d === 'string') R.sales[i] = o.d; }),
      watch(SA, 'keep', kvIn(R.keep, 'k:')), watch(SA, 'kv', kvIn(R.kv, 'v:')),
      watch(SA, 'ai_send_queue', function (i, o) { if (!o) delete R.aiq[i]; else R.aiq[i] = o; }),
      watch(DE, 'items', docIn(R.items, 'i:')), watch(DE, 'cs', docIn(R.cs, 'c:')), watch(DE, 'kv', kvIn(R.dkv, 'd:')),
      watch(DE, 'daylog', function (i, o) { if (!o) return; var r = typeof o.d === 'string' ? J(o.d, null) : o, d = (r && r.date) || ''; if (/^\d{4}-\d{2}-\d{2}$/.test(d)) R.daylog['fbcs_daylog_' + d] = { d: JSON.stringify(r), t: o.t || 0 }, R.dday[d] = { date: d, savedAt: r.savedAt || '', count: (r.items || []).length }; })
    ]);
  }

  /* ── 입장 · 상태 표시 ── */
  var T = {
    ko: { load: '장부를 불러오는 중…', pin: '매장 비밀번호', pin2: '드림 정산과 같은 4자리예요', no: '비밀번호가 맞지 않아요', wait: '여러 번 틀렸어요. 30초 뒤에 다시 해 주세요', fail: '장부를 불러오지 못했어요', fail2: '인터넷을 확인하고 다시 눌러 주세요', re: '다시 불러오기', old: '기존 드림 정산 열기', ok: '실제 장부 · 저장됨', save: '저장 중', off: '인터넷 끊김 · 연결되면 저장돼요', err: '저장이 안 됐어요 · 누르면 다시 보내요', test: '검증용 장부' },
    th: { load: 'กำลังโหลดบัญชี…', pin: 'รหัสร้าน', pin2: 'ใช้รหัส 4 ตัวเดียวกับ Dream Sales', no: 'รหัสไม่ถูกต้อง', wait: 'ใส่ผิดหลายครั้ง รอ 30 วินาทีแล้วลองใหม่', fail: 'โหลดบัญชีไม่ได้', fail2: 'ตรวจอินเทอร์เน็ตแล้วกดอีกครั้ง', re: 'โหลดใหม่', old: 'เปิด Dream Sales เดิม', ok: 'บัญชีจริง · บันทึกแล้ว', save: 'กำลังบันทึก', off: 'เน็ตหลุด · จะบันทึกเมื่อเชื่อมต่อ', err: 'ยังไม่ได้บันทึก · แตะเพื่อส่งใหม่', test: 'บัญชีสำหรับทดสอบ' },
    en: { load: 'Loading the ledger…', pin: 'Store PIN', pin2: 'Same 4 digits as Dream Sales', no: 'Wrong PIN', wait: 'Too many tries. Wait 30 seconds', fail: 'Could not load the ledger', fail2: 'Check the internet and try again', re: 'Reload', old: 'Open the original Dream Sales', ok: 'Live ledger · saved', save: 'Saving', off: 'Offline · saves when back online', err: 'Not saved · tap to resend', test: 'Test ledger' }
  };
  function tx(k) { return (T[UNI.lang] || T.ko)[k]; }
  function paint() {
    var e = document.getElementById('uniBar'); if (!e) return;
    var n = Object.keys(out).length, st = navigator.onLine === false ? 'off' : bad ? 'err' : n ? 'save' : 'ok';
    e.className = 'uni-bar ' + st; e.textContent = (zone ? tx('test') + ' · ' : '') + tx(st) + (n && st !== 'ok' ? ' ' + n : '');
  }
  function sha(p) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode('dspw:' + p)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }); }
  function gate(html) { var g = document.getElementById('uniGate'); if (g) { g.innerHTML = '<div class="uni-g"><div class="uni-t">드림통합</div>' + html + '</div>'; } return g; }
  var tries = 0;
  function askPin() {
    return new Promise(function (ok) {
      var g = gate('<p><b>' + tx('pin') + '</b><br>' + tx('pin2') + '</p><input id="uniPin" type="password" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="' + tx('pin') + '"><div id="uniMsg" role="alert"></div>'), i = document.getElementById('uniPin'), m = document.getElementById('uniMsg');
      i.addEventListener('input', function () {
        var v = i.value; if (!/^\d{4}$/.test(v)) { if (v) m.textContent = ''; return; } i.disabled = true;
        sha(v).then(function (h) {
          i.value = '';
          if (h === cfg.pinHash || (cfg.ownerPinHash && h === cfg.ownerPinHash)) { ls('ok', h); UNI.ownerIn = !!cfg.ownerPinHash && h === cfg.ownerPinHash; return ok(); }
          var w = ++tries % 5 === 0; m.textContent = tx(w ? 'wait' : 'no'); setTimeout(function () { i.disabled = false; i.focus(); }, w ? 30000 : 300);
        });
      });
      i.focus();
    });
  }
  function ownerOk(p) { return sha(p).then(function (h) { if (!cfg.ownerPinHash) return null; if (h !== cfg.ownerPinHash) return false; ls('owner', h); return true; }); }
  function fail(e) {
    console.warn('[uni] boot', e && e.message);
    gate('<p><b>' + tx('fail') + '</b><br>' + tx('fail2') + '</p><button type="button" id="uniRe">' + tx('re') + '</button><a href="../">' + tx('old') + '</a>');
    document.getElementById('uniRe').onclick = function () { location.reload(); };
  }
  function start() {
    UNI.lang = (J(lg('settings'), {}) || {}).lang || 'ko';
    gate('<p>' + tx('load') + '</p>');
    var slow = setTimeout(function () { if (!ready && !document.getElementById('uniPin')) fail(new Error('slow')); }, 25000);
    Promise.all([import(FB + 'app.js'), import(FB + 'auth.js'), import(FB + 'firestore.js')]).then(function (m) {
      F = m[2]; var app = m[0].getApps().length ? m[0].getApp() : m[0].initializeApp(CONF), au = m[1].getAuth(app); db = F.getFirestore(app);
      return (au.authStateReady ? au.authStateReady() : Promise.resolve()).then(function () { return au.currentUser || m[1].signInAnonymously(au); });
    }).then(function () { return F.getDoc(F.doc(db, 'shops', SA, 'config', 'main')); }).then(function (s) {
      cfg = s.exists() ? (s.data() || {}) : {};
      if (!cfg.pinHash) throw new Error('no-pin');
      /* 사장님 번호를 한 번도 안 바꿨으면 드림 정산(ds2.js)과 같은 처음 번호로 연다 */
      if (!cfg.ownerPinHash) cfg.ownerPinHash = 'a348196c430801dd3b2734f51b863ff6a372b18369a5485c1521c315f220429f';
      var h = lg('ok'), other = ''; try { other = zone ? '' : localStorage.getItem('ds_pin_ok') || ''; } catch (e) {}
      if ((h && (h === cfg.pinHash || h === cfg.ownerPinHash)) || (other && other === cfg.pinHash)) return;
      return askPin();
    }).then(function () { gate('<p>' + tx('load') + '</p>'); return load(); }).then(function () {
      clearTimeout(slow);
      /* 지난번에 못 보내고 닫힌 저장이 있으면, 그 뒤로 아무도 안 고친 것만 마저 보낸다 */
      var old = J(lg('outbox'), {}) || {}; out = {};
      return Promise.all(Object.keys(old).map(function (k) {
        var o = old[k]; if (o.s !== SA && o.s !== DE) return;
        return F.getDoc(F.doc(db, 'shops', o.s, o.c, o.i)).then(function (s) { var d = s.exists() ? s.data() : null; if (o.d == null ? !d : (d && Math.max(d.t || 0, d.updatedAt || 0) >= o.t - 5)) return; if (d && Math.max(d.t || 0, d.updatedAt || 0) > o.t) return; put(o.s, o.c, o.i, o.d, o.m); });
      })).then(function () { keepOut(); });
    }).then(function () {
      ready = true; build();
      var g = document.getElementById('uniGate'); g.remove(); paint();
      document.querySelectorAll('script[type="text/x-app"]').forEach(function (x) { var n = document.createElement('script'); n.textContent = x.textContent; x.parentNode.replaceChild(n, x); });
    }).catch(function (e) { clearTimeout(slow); fail(e); });
  }
  var UNI = window.UNI = {
    D: D, zone: zone, lang: 'ko', ownerIn: false, PHONE: '', krDraft: function () { return ''; },
    commit: commit, manual: manual, aiSend: aiSend, csDone: csDone, parcel: parcel, parcelEdit: parcelEdit, readAddr: readAddr, shipped: shipped, closeDay: closeDay, shipLog: shipLog, item: itemNow, ownerOk: ownerOk, today: today,
    isOwner: function () { var h = lg('owner'); return !!h && h === cfg.ownerPinHash; }, ownerOut: function () { ls('owner', null); },
    settings: function (v) { if (v === undefined) return J(lg('settings'), null); ls('settings', JSON.stringify(v)); UNI.lang = v.lang || 'ko'; paint(); },
    onChange: function (f) { onChange = f; }, waiting: function () { return Object.keys(out).length; }, count: function () { return { sales: Object.keys(R.sales).length, keep: D.keep.length, items: D.items.length, cs: D.cs.length }; }
  };
  window.addEventListener('online', function () { bad = false; paint(); flush(); });
  window.addEventListener('offline', paint);
  window.addEventListener('beforeunload', function (e) { if (Object.keys(out).length) { e.preventDefault(); e.returnValue = ''; } });
  document.addEventListener('click', function (e) { if (e.target && e.target.id === 'uniBar' && Object.keys(out).length) { bad = false; flush(); paint(); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
