/* ══════════════════════════════════════════════════════════════════
   Dream Sales v2 — 사장님(3535) / 직원(1515) 모드 · 간소화 (#16793)
   2026-12-16 · 확정 시안(work/_sales_design_preview/) 그대로 실제 앱에 반영

   지켜야 할 선 (지원님 확정):
   · 기존 저장값(sb_sale_*, sb_keep_by_fb, sb_daylog_*, sb_cls_day_*)은 읽기만 한다.
     새로 쓰는 키는 sb_kr_by_fb(한국어 발음) 하나뿐이다.
   · Firestore 경로·문서 구조·정산 계산은 하나도 바꾸지 않는다.
   · OpenAI 유료 호출 없음 — 이 파일은 AI 를 부르지 않는다.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── 0. 문구 (한 · 태 · 영) ───────────────────────────────── */
  var T2 = {
    v2_owner: ['사장님', 'เจ้าของ', 'Owner'],
    v2_staff: ['직원', 'พนักงาน', 'Staff'],
    v2_lock: ['🔒 잠금', '🔒 ล็อก', '🔒 Lock'],
    v2_owner_btn: ['🔑 사장님', '🔑 เจ้าของ', '🔑 Owner'],
    v2_mode_owner: ['🔓 <b>사장님 모드</b> — 매출 · 셀러 실적까지 보여요', '🔓 <b>โหมดเจ้าของ</b> — เห็นยอดขายและยอดผู้ขาย', '🔓 <b>Owner mode</b> — sales & seller totals shown'],
    v2_mode_staff: ['🔒 <b>직원 모드</b> — 오늘 매출만 보여요 <br>셀러 정산 · 과거 매출은 사장님만', '🔒 <b>โหมดพนักงาน</b> — เห็นยอดขายวันนี้ <br>ผู้ขาย · ยอดย้อนหลัง เจ้าของเท่านั้น', '🔒 <b>Staff mode</b> — today sales shown <br>Seller totals · past sales owner only'],
    v2_title_owner: ['드림 정산', 'สรุปยอด DREAM', 'Dream Sales'],
    v2_title_staff: ['드림 정산', 'สรุปยอด DREAM', 'DREAM Summary'],
    v2_tab_live_o: ['📊 실시간', '📊 ใบสรุปยอดสด', '📊 Live'],
    v2_tab_cust_o: ['📋 고객 분류표', '📋 ตารางลูกค้า', '📋 Customers'],
    v2_tab_rev_o: ['📈 매출·셀러', '📈 ยอดขาย·ผู้ขาย', '📈 Sales'],
    v2_tab_live_s: ['📊 요약', '📊 ใบสรุปยอดสด', '📊 Live'],
    v2_tab_cust_s: ['📋 고객표', '📋 ตารางลูกค้า', '📋 Customers'],
    v2_today: ['오늘 매출', 'ยอดขายวันนี้', "Today's sales"],
    v2_only_owner: ['사장님만', 'เจ้าของเท่านั้น', 'Owner only'],
    v2_paid: ['✅ 입금완료', '✅ โอนแล้ว', '✅ Paid'],
    v2_unpaid: ['⏳ 미입금', '⏳ ยังไม่โอน', '⏳ Unpaid'],
    v2_pack: ['📦 포장', '📦 แพ็ค', '📦 Packed'],
    v2_pack_left: ['남은 {n}건', 'เหลือ {n} รายการ', '{n} left'],
    v2_packed_pct: ['포장 {p}%', 'แพ็คแล้ว {p}%', 'Packed {p}%'],
    v2_avg: ['평균 {v}원', 'เฉลี่ย {v} วอน', 'avg {v}'],
    v2_seller_rank: ['👥 셀러별 실적', '👥 ยอดผู้ขาย', 'By seller'],
    v2_c_entries: ['판매수량', 'ลงรายการ', 'Entries'],
    v2_c_cust: ['손님', 'ลูกค้า', 'Customers'],
    v2_c_unpacked: ['미포장', 'ยังไม่แพ็ค', 'Not packed'],
    v2_quick: ['🛒 판매 입력', '🛒 ลงรายการขาย', '🛒 New sale'],
    v2_quick_note: ['방송 중 바로', 'ลงระหว่างไลฟ์', 'during live'],
    v2_f_no: ['상품번호', 'รหัสสินค้า', 'Item no.'],
    v2_f_price: ['가격', 'ราคา', 'Price'],
    v2_f_name: ['손님 이름 (틱톡 / 페북)', 'ชื่อลูกค้า (TikTok / Facebook)', 'Customer (TikTok / Facebook)'],
    v2_seller: ['셀러', 'ผู้ขาย', 'Seller'],
    v2_add: ['＋ 등록', '＋ เพิ่มในใบสรุปยอด', '＋ Add'],
    v2_recent: ['🧾 최근 내역', '🧾 เพิ่งลงล่าสุด', 'Recent'],
    v2_recent_n: ['{n}건', '{n} รายการ', '{n} items'],
    v2_search_o: ['이름 찾기 — 남딴 / 깐야 / น้ำ ตาล', 'ค้นหาชื่อ — ไทย / เกาหลี / ไอดี', 'Find — Thai / Korean / ID'],
    v2_search_s: ['ชื่อลูกค้า / ชื่อ TikTok', 'ชื่อลูกค้า / ชื่อ TikTok', 'Customer / TikTok name'],
    v2_tip_o: ['<b>깐야 · 제뎃 · 아이스</b> 처럼 한국어 발음으로 쳐도, 태국어로 쳐도, 페북·틱톡 아이디로 쳐도 바로 찾아요',
      '<b>깐야 · 제뎃</b> พิมพ์ชื่อเกาหลี ไทย หรือไอดี TikTok ก็เจอ', 'Search by Korean sound, Thai, or TikTok/Facebook ID'],
    v2_tip_s: ['태국어 이름이나 틱톡 이름으로 찾아요', 'พิมพ์ชื่อภาษาไทย หรือชื่อ TikTok ก็เจอ', 'Search by Thai name or TikTok name'],
    v2_f_all: ['전체', 'ทั้งหมด', 'All'],
    v2_f_todo: ['포장 전', 'ยังไม่แพ็ค', 'Not packed'],
    v2_f_unpaid: ['미입금', 'ยังไม่โอน', 'Unpaid'],
    v2_f_keep: ['📦 보류·킵', '📦 ค้าง/เก็บ', '📦 Held'],
    v2_shown: ['{n}명 보임', 'เห็น {n} คน', '{n} shown'],
    v2_copy: ['📋 정산 문구 복사', '📋 คัดลอกข้อความสรุป', '📋 Copy summary'],
    v2_keep_b: ['📦 보류', '📦 เก็บไว้', '📦 Hold'],
    v2_cancel_b: ['🚫 취소', '🚫 ยกเลิก', '🚫 Cancel'],
    v2_unpacked_msg: ['포장 표시를 풀었어요', 'ยกเลิกการแพ็คแล้ว', 'Packing cleared'],
    v2_tools: ['🧰 도구 — 정확 입력 · 엑셀 · 기간 · 마감 기록', '🧰 เครื่องมือ — กรอกละเอียด · Excel · ช่วงเวลา · ประวัติปิดยอด', '🧰 Tools — detail entry · Excel · period'],
    v2_tools_cust: ['🧾 표 · 1명씩 검수 · A4 · 안내 문구', '🧾 ตาราง · ตรวจทีละคน · A4 · ข้อความโอน', '🧾 Table · one by one · A4'],
    v2_air: ['🎥 방송 도구 — 경매 · 룰렛 · 크로마키 · 나혼자 방송', '🎥 เครื่องมือไลฟ์ — ประมูล · วงล้อ · โครมาคีย์', '🎥 Live tools — auction · roulette'],
    v2_air_open: ['열기', 'เปิด', 'Open'],
    v2_kr_title: ['한국어 발음', 'ชื่อเกาหลี', 'Korean name'],
    v2_kr_sub: ['사장님 모드에서만 보여요 · 이 발음으로도 검색돼요', 'เห็นเฉพาะเจ้าของ · ใช้ค้นหาได้', 'Owner only · searchable'],
    v2_kr_save: ['저장', 'บันทึก', 'Save'],
    v2_kr_reset: ['처음 초안으로', 'ค่าเริ่มต้น', 'Reset'],
    v2_kr_cancel: ['취소', 'ยกเลิก', 'Cancel'],
    v2_empty: ['아직 손님이 없어요', 'ยังไม่มีลูกค้า', 'No customers yet'],
    v2_bar_print: ['🖨️ A4', '🖨️ A4', '🖨️ A4'],
    v2_bar_close: ['🌙 오늘 마감', '🌙 ปิดยอดวันนี้', '🌙 Close day'],
    v2_bar_pack: ['📋 포장표', '📋 ตารางแพ็ค', '📋 Packing list'],
    v2_bar_live: ['📊 ใบสรุป', '📊 ใบสรุป', '📊 Summary'],
    v2_bar_seller: ['📤 셀러별 엑셀', '📤 Excel ผู้ขาย', '📤 Seller Excel'],
    v2_pin_owner_sub: ['사장님 비밀번호 4자리', 'รหัสเจ้าของ 4 หลัก', 'Owner PIN (4 digits)'],
    v2_pin_staff_sub: ['매장 비밀번호 4자리', 'รหัสพนักงาน 4 หลัก', 'Staff PIN (4 digits)'],
    v2_kr_ph: ['예: 깐야', 'เช่น 깐야', 'e.g. 깐야'],
    v2_kr_draft_note: ['✏️ 를 누르면 고칠 수 있어요', 'กด ✏️ เพื่อแก้', 'Tap ✏️ to edit'],
    v2_kr_foot: ['초록 알약을 누르면 한국어 발음을 고칠 수 있어요', 'แตะป้ายสีเขียวเพื่อแก้ชื่อเกาหลี', 'Tap the green pill to edit the Korean name'],
    v2_cust_badge_o: ['한국어 이름 · 검색 켜짐', 'ชื่อเกาหลี · ค้นหาได้', 'Korean names on'],
    v2_cust_badge_s: ['포장 체크', 'เช็คการแพ็ค', 'Packing check'],
    v2_people_unit: ['명', ' คน', ''],
    v2_unit_items: ['건', ' รายการ', ''],
    v2_lb_week: ['이번 주 매출', 'ยอดขายสัปดาห์นี้', 'This week'],
    v2_lb_month: ['이번 달 매출', 'ยอดขายเดือนนี้', 'This month'],
    v2_lb_all: ['전체 매출', 'ยอดขายทั้งหมด', 'All sales'],
    v2_opin: ['🔑 사장님 비밀번호', '🔑 รหัสเจ้าของ', '🔑 Owner PIN'],
    v2_opin_chg: ['사장님 비밀번호 변경', 'เปลี่ยนรหัสเจ้าของ', 'Change owner PIN'],
    v2_opin_ok: ['사장님 비밀번호를 바꿨어요', 'เปลี่ยนรหัสเจ้าของแล้ว', 'Owner PIN changed'],
    v2_opin_same: ['매장(직원) 비밀번호와 다르게 넣어 주세요', 'ต้องต่างจากรหัสพนักงาน', 'Must differ from the staff PIN'],
    v2_bd_paid: ['입금완료', 'โอนแล้ว', 'Paid'],
    v2_bd_unpaid: ['미입금', 'ยังไม่โอน', 'Unpaid']
  };
  var LANGS = ['ko', 'th', 'en'];
  Object.keys(T2).forEach(function (k) {
    LANGS.forEach(function (lang, i) {
      if (!I18N[lang]) I18N[lang] = {};
      I18N[lang][k] = T2[k][i];
    });
  });

  /* ── 1. 상태 ─────────────────────────────────────────────── */
  var ROLE = 'staff';
  try {
    var _r = localStorage.getItem('ds_role') || '';
    /* 🧪 테스트 모드(연습)에서 역할을 아직 안 고른 기기는 사장님 화면으로 (예전처럼 전부 보이게) */
    if (_r === 'owner') ROLE = 'owner';
    else if (!_r && TEST) ROLE = 'owner';
  } catch (e) {}
  var Q = { q: '', filter: 'all', open: {} };
  var OWNER_DEFAULT_PIN = '3535';

  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsPut(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function el(tag, cls, txt) {    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function byId(id) { return document.getElementById(id); }

  /* 셀러 이름 표시 — 설정에 dream/may/eye 로 돼 있으면 시안처럼 드림/메이/아이도 같이 */
  var SELLER_KR = { dream: '드림', may: '메이', eye: '아이', min: '밍', mint: '민트' };
  function sellerLabel(name) {
    var n = String(name == null ? '' : name).trim();
    var k = SELLER_KR[n.toLowerCase()];
    return k ? (k + ' (' + n + ')') : n;
  }

  /* ── 2. 한국어 발음 초안 (태국어 → 한글 음차) ──────────────── */
  var TH_R = {
    'ก': 'k', 'ข': 'kh', 'ฃ': 'kh', 'ค': 'kh', 'ฅ': 'kh', 'ฆ': 'kh', 'ง': 'ng',
    'จ': 'j', 'ฉ': 'ch', 'ช': 'ch', 'ซ': 's', 'ฌ': 'ch', 'ญ': 'y',
    'ฎ': 'd', 'ฏ': 't', 'ฐ': 'th', 'ฑ': 'th', 'ฒ': 'th', 'ณ': 'n',
    'ด': 'd', 'ต': 't', 'ถ': 'th', 'ท': 'th', 'ธ': 'th', 'น': 'n',
    'บ': 'b', 'ป': 'p', 'ผ': 'ph', 'ฝ': 'f', 'พ': 'ph', 'ฟ': 'f', 'ภ': 'ph', 'ม': 'm',
    'ย': 'y', 'ร': 'r', 'ล': 'l', 'ว': 'w',
    'ศ': 's', 'ษ': 's', 'ส': 's', 'ห': 'h', 'ฬ': 'l', 'อ': '', 'ฮ': 'h',
    'ะ': 'a', 'ั': 'a', 'า': 'a', 'ำ': 'am', 'ิ': 'i', 'ี': 'i', 'ึ': 'eu', 'ื': 'eu', 'ุ': 'u', 'ู': 'u',
    '็': '', '์': '', 'ํ': '', 'ฺ': '', 'ๅ': 'a', 'ๆ': '', 'ฯ': '',
    '๐': '', '๑': '', '๒': '', '๓': '', '๔': '', '๕': '', '๖': '', '๗': '', '๘': '', '๙': ''
  };
  var LEAD_V = { 'เ': 'e', 'แ': 'ae', 'โ': 'o', 'ใ': 'ai', 'ไ': 'ai' };
  /* 태국어는 된소리·무기음이라 ㄲㄸㅃ, 영어 이름은 ㅋㅌㅍ — 소리가 달라서 표를 둘로 나눈다 */
  var ONSET_TH = [
    ['khr', 'ㅋ'], ['khl', 'ㅋ'], ['phr', 'ㅍ'], ['phl', 'ㅍ'], ['thr', 'ㅌ'], ['str', 'ㅅ'],
    ['kh', 'ㅋ'], ['ch', 'ㅊ'], ['sh', 'ㅅ'], ['th', 'ㅌ'], ['ph', 'ㅍ'], ['ng', 'ㅇ'],
    ['tr', 'ㄸ'], ['pr', 'ㅃ'], ['kr', 'ㄲ'], ['pl', 'ㅃ'], ['kl', 'ㄲ'], ['bl', 'ㅂ'], ['br', 'ㅂ'],
    ['dr', 'ㄷ'], ['fl', 'ㅍ'], ['fr', 'ㅍ'], ['gr', 'ㄱ'], ['gl', 'ㄱ'], ['sw', 'ㅅ'], ['kw', 'ㄲ'],
    ['k', 'ㄲ'], ['g', 'ㄱ'], ['n', 'ㄴ'], ['d', 'ㄷ'], ['t', 'ㄷ'], ['r', 'ㄹ'], ['l', 'ㄹ'], ['m', 'ㅁ'],
    ['b', 'ㅂ'], ['p', 'ㅃ'], ['s', 'ㅅ'], ['j', 'ㅈ'], ['z', 'ㅈ'], ['h', 'ㅎ'], ['f', 'ㅍ'], ['v', 'ㅂ'],
    ['c', 'ㅋ'], ['y', 'ㅇ'], ['w', 'ㅇ']
  ];
  var ONSET_EN = [
    ['khr', 'ㅋ'], ['khl', 'ㅋ'], ['phr', 'ㅍ'], ['phl', 'ㅍ'], ['thr', 'ㅌ'], ['str', 'ㅅ'],
    ['kh', 'ㅋ'], ['ch', 'ㅊ'], ['sh', 'ㅅ'], ['th', 'ㅌ'], ['ph', 'ㅍ'], ['ng', 'ㅇ'],
    ['tr', 'ㅌ'], ['pr', 'ㅍ'], ['kr', 'ㅋ'], ['pl', 'ㅍ'], ['kl', 'ㅋ'], ['bl', 'ㅂ'], ['br', 'ㅂ'],
    ['dr', 'ㄷ'], ['fl', 'ㅍ'], ['fr', 'ㅍ'], ['gr', 'ㄱ'], ['gl', 'ㄱ'], ['sw', 'ㅅ'], ['kw', 'ㅋ'],
    ['k', 'ㅋ'], ['g', 'ㄱ'], ['n', 'ㄴ'], ['d', 'ㄷ'], ['t', 'ㅌ'], ['r', 'ㄹ'], ['l', 'ㄹ'], ['m', 'ㅁ'],
    ['b', 'ㅂ'], ['p', 'ㅍ'], ['s', 'ㅅ'], ['j', 'ㅈ'], ['z', 'ㅈ'], ['h', 'ㅎ'], ['f', 'ㅍ'], ['v', 'ㅂ'],
    ['c', 'ㅋ'], ['y', 'ㅇ'], ['w', 'ㅇ']
  ];
  var VOWEL = [
    ['ae', 'ㅐ'], ['ee', 'ㅣ'], ['oo', 'ㅗ'], ['aa', 'ㅏ'], ['ii', 'ㅣ'], ['uu', 'ㅜ'], ['eu', 'ㅡ'],
    ['ai', 'ㅐ'], ['ao', 'ㅗ'], ['au', 'ㅗ'], ['ay', 'ㅔ'], ['ey', 'ㅔ'], ['oi', 'ㅚ'], ['ou', 'ㅗ'],
    ['oe', 'ㅚ'], ['eo', 'ㅓ'], ['ea', 'ㅣ'], ['oa', 'ㅗ'],
    ['ia', 'ㅑ'], ['io', 'ㅛ'], ['iu', 'ㅠ'], ['ua', 'ㅘ'], ['ue', 'ㅞ'], ['ui', 'ㅟ'], ['uo', 'ㅝ'],
    ['a', 'ㅏ'], ['e', 'ㅔ'], ['i', 'ㅣ'], ['o', 'ㅗ'], ['u', 'ㅜ'], ['y', 'ㅣ']
  ];
  var GLIDE_Y = { a: 'ㅑ', ae: 'ㅒ', e: 'ㅖ', eo: 'ㅕ', o: 'ㅛ', u: 'ㅠ', i: 'ㅣ', eu: 'ㅠ' };
  var GLIDE_W = { a: 'ㅘ', ae: 'ㅙ', e: 'ㅞ', i: 'ㅟ', o: 'ㅝ', u: 'ㅜ' };
  var CODA = { k: 'ㄱ', g: 'ㄱ', t: 'ㄷ', d: 'ㄷ', p: 'ㅂ', b: 'ㅂ', n: 'ㄴ', m: 'ㅁ', ng: 'ㅇ', l: 'ㄹ', r: 'ㄹ', s: 'ㄷ' };
  var CODA_TH = { k: 'ㄱ', g: 'ㄱ', t: 'ㄷ', d: 'ㄷ', p: 'ㅂ', b: 'ㅂ', n: 'ㄴ', m: 'ㅁ', ng: 'ㅇ', l: 'ㄹ', r: 'ㄹ', s: 'ㄷ', j: 'ㄷ', y: 'ㄴ' };
  var JAMO_I = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  var JAMO_M = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
  var JAMO_F = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

  function thaiRoman(s) {
    var out = '', lead = '';
    var x = String(s == null ? '' : s);
    for (var i = 0; i < x.length; i++) {
      var ch = x.charAt(i);
      if (LEAD_V[ch] != null) { lead += LEAD_V[ch]; continue; }
      if (TH_R[ch] != null) {
        if (ch === 'ห' && /[ยนมรลว]/.test(x.charAt(i + 1))) continue;   /* ห นำ ออกเสียง */
        /* เ จ = “je” — 앞에 쓴 모음은 한국말처럼 자음 뒤에 붙인다 */
        out += TH_R[ch] + lead;
        lead = '';
        continue;
      }
      if (ch === ' ') out += ' ';
      else if (/[A-Za-z0-9]/.test(ch)) out += ch.toLowerCase();
    }
    /* ญ ญ 는 앞이 받침 ㄴ — kayya → kanya (깐야) */
    return out.replace(/yy/g, 'ny').replace(/([aeiou])y(?![aeiou])/g, '$1i');
  }

  function latinSyllables(rom, thai) {
    var ONS = thai ? ONSET_TH : ONSET_EN;
    var COD = thai ? CODA_TH : CODA;
    var s = String(rom || '').toLowerCase().replace(/([a-z])\1\1+/g, '$1$1');
    var out = [], i = 0;
    function matchOn(pos) {
      for (var n = 0; n < ONS.length; n++) {
        if (s.substr(pos, ONS[n][0].length) === ONS[n][0]) return ONS[n];
      }
      return null;
    }
    function matchV(pos) {
      for (var n = 0; n < VOWEL.length; n++) {
        if (s.substr(pos, VOWEL[n][0].length) === VOWEL[n][0]) return VOWEL[n];
      }
      return null;
    }
    while (i < s.length) {
      var c = s.charAt(i);
      if (!/[a-z]/.test(c)) { i++; continue; }
      var on = matchOn(i);
      var vFirst = matchV(i);
      /* 모음으로 시작하는 음절 — ㅇ 받침 없이 (Ice → 이) */
      if (vFirst && (!on || /^[aeiou]/.test(c))) {
        out.push({ i: 'ㅇ', m: vFirst[1], f: '' });
        i += vFirst[0].length;
        continue;
      }
      if (!on) { i++; continue; }
      i += on[0].length;
      var v = matchV(i);
      var med = '';
      if (v) { i += v[0].length; med = v[1]; }
      if (med && on[1] === 'ㅇ' && v) {
        if (on[0] === 'y') med = GLIDE_Y[v[0]] || med;
        else if (on[0] === 'w') med = GLIDE_W[v[0]] || med;
      }
      if (!med) {
        /* 모음 없이 끝난 자음 — 앞 글자 받침으로 붙인다 */
        var co0 = COD[on[0]] || COD[on[0].charAt(0)];
        if (out.length && co0 && !out[out.length - 1].f && !/[yw]/.test(on[0])) {
          out[out.length - 1].f = co0;
          continue;
        }
        med = 'ㅡ';
      }
      /* 받침 — 바로 뒤 자음이 모음 앞이 아니면 받침으로 */
      var fin = '';
      var on2 = matchOn(i);
      if (on2) {
        var afterV = /^[aeiou]/.test(s.substr(i + on2[0].length, 1));
        var co = COD[on2[0]];
        if (!afterV && co && !/[yw]/.test(on2[0])) {
          fin = co;
          i += on2[0].length;
        }
      }
      out.push({ i: on[1], m: med, f: fin });
    }
    return out;
  }

  function compose(syl) {
    var i = JAMO_I.indexOf(syl.i); if (i < 0) i = 11;
    var m = JAMO_M.indexOf(syl.m); if (m < 0) m = 0;
    var f = JAMO_F.indexOf(syl.f || ''); if (f < 0) f = 0;
    return String.fromCharCode(0xAC00 + i * 588 + m * 28 + f);
  }

  function latinToHangul(rom, thai) {
    return latinSyllables(rom, thai).map(compose).join('');
  }

  function stripEmoji(s) {
    var x = String(s == null ? '' : s);
    try { return x.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{1F900}-\u{1F9FF}]/gu, '').trim(); }
    catch (e) { return x.replace(/[^\u0E00-\u0E7F가-힣A-Za-z0-9 ]+/g, '').trim(); }
  }

  /* 태국어·영문 이름 → 한글 음차 초안 (사장님이 ✏️ 로 고치는 출발점) */
  function krDraft(name) {
    var raw = stripEmoji(name);
    if (!raw) return '';
    if (/[가-힣]{2,}/.test(raw)) return (raw.match(/[가-힣]+/g) || []).join('').slice(0, 8);
    var words = raw.split(/\s+/).filter(function (w) { return /[A-Za-z\u0E00-\u0E7F]/.test(w); }).slice(0, 2);
    if (!words.length) return '';
    var parts = words.map(function (w) {
      var thai = /[\u0E00-\u0E7F]/.test(w);
      return latinToHangul(thaiRoman(w), thai);
    }).filter(Boolean);
    if (!parts.length) return '';
    var all = parts.join('');
    var out = all.length <= 5 ? all : parts[0];
    return out.slice(0, 8);
  }

  /* ── 3. 한국어 발음 사전 (sb_kr_by_fb · kv 로 기기끼리 공유) ── */
  var KR_KEY = 'sb_kr_by_fb';
  function krAll() {
    var d = getJSON(KR_KEY, {});
    return (d && typeof d === 'object' && !Array.isArray(d)) ? d : {};
  }
  function krGet(key) {
    var d = krAll();
    var v = d[key];
    return (v && typeof v === 'object' && v.kr) ? String(v.kr) : '';
  }
  function krSet(key, val) {
    var d = krAll();
    var a = String(val == null ? '' : val).trim();
    if (!a) delete d[key];
    else d[key] = { kr: a.slice(0, 24), by: 'owner', t: Date.now() };
    setJSON(KR_KEY, d);           /* lsSet → sb_* 이라 클라우드(kv)로도 올라감 */
  }
  function krNameOf(g) {
    var key = fbKeyOf(g);
    var set = krGet(key);
    if (set) return { name: set, draft: false };
    var d = krDraft((g.fb && g.fb !== '-') ? g.fb : g.tt);
    return d ? { name: d, draft: true } : null;
  }

  /* ── 4. 화면 만들기 ────────────────────────────────────────── */
  var UI = {};
  var TABS = { owner: ['live', 'cust', 'rev'], staff: ['live', 'cust'] };
  var built = false;

  function build() {
    if (built) return;
    var app = document.querySelector('.app');
    if (!app) return;
    built = true;

    /* 헤더 */
    var hd = el('header', 'v2hd');
    hd.appendChild(el('div', 'v2logo', '🏪'));
    var ht = el('div', 'v2hd-t');
    var h1 = el('h1', '', '');
    h1.id = 'v2Title';
    var hs = el('div', 'v2hd-s');
    var chip = el('span', 'v2role', '');
    chip.id = 'v2RoleChip';
    var dt = el('span', '', '');
    dt.id = 'v2Date';
    hs.appendChild(chip); hs.appendChild(dt);    ht.appendChild(h1); ht.appendChild(hs);
    hd.appendChild(ht);

    var seg = el('div', 'v2seg');
    [['ko', '한국어'], ['th', 'ไทย'], ['en', 'EN']].forEach(function (p) {
      var b = el('b', '', p[1]);
      b.setAttribute('data-v2lang', p[0]);
      b.addEventListener('click', function () {
        lsPut('ds_lang_' + ROLE, p[0]);
        setLang(p[0]);
      });
      seg.appendChild(b);
    });
    hd.appendChild(seg);

    /* 구름 상태 줄은 헤더 한 줄 안으로 (사장님·직원 모두 같은 위치) */
    var cloud = byId('cloudBar');
    var cloudWrap = el('span', 'v2cloud');
    cloudWrap.id = 'v2CloudWrap';

    /* 역할 줄 */
    var rb = el('div', 'v2rolebar');
    rb.id = 'v2RoleBar';
    var rt = el('span', 'v2rb-txt', '');
    rt.id = 'v2RoleTxt';
    var rbtn = el('button', 'v2rb-btn', '');
    rbtn.type = 'button';
    rbtn.id = 'v2RoleBtn';
    rb.appendChild(rt); rb.appendChild(rbtn);

    /* 탭 줄 */
    var tabs = el('nav', 'v2tabs');
    tabs.id = 'v2Tabs';
    [['live', 'v2TabLive'], ['cust', 'v2TabCust'], ['rev', 'v2TabRev']].forEach(function (p, i) {
      var b = el('button', 'v2tab', '');
      b.type = 'button';
      b.id = p[1];
      b.setAttribute('data-v2tab', p[0]);
      b.addEventListener('click', function () { v2SwitchTab(p[0]); });
      b.setAttribute('hidden', '');
      tabs.appendChild(b);
    });

    if (cloud) { hs.appendChild(cloudWrap); cloudWrap.appendChild(cloud); }

    var first = app.firstChild;
    app.insertBefore(hd, first);
    app.insertBefore(rb, hd.nextSibling);
    app.insertBefore(tabs, rb.nextSibling);

    UI.title = h1; UI.chip = chip; UI.date = dt; UI.roleTxt = rt; UI.roleBtn = rbtn; UI.tabs = tabs;

    /* ── 실시간 판에 붙는 새 카드 ── */
    var secLive = byId('secLive');

    var kpi = el('section', 'v2card v2owner');
    kpi.id = 'v2Kpi';
    kpi.innerHTML =
      '<div class="v2kpi">' +
      '<div class="v2kpi-l"><span id="v2KpiLb"></span> <span class="d" id="v2KpiDate"></span><span class="only" id="v2KpiBadge"></span></div>' +
      '<div class="v2kpi-v" id="v2KpiAmt">0<small></small></div>' +
      '<div class="v2kpi-s" id="v2KpiSub"></div>' +
      '<div class="v2split">' +
      '<div class="v2sp"><i id="v2LbPaid"></i><b class="g" id="v2KpiPaid">0</b></div>' +
      '<div class="v2sp"><i id="v2LbUnpaid"></i><b class="r" id="v2KpiUnpaid">0</b></div>' +
      '<div class="v2sp"><i id="v2LbPack"></i><b id="v2KpiPack">0 / 0</b></div>' +
      '</div>' +
      '<div class="v2bar"><i id="v2KpiBar" style="width:0%"></i></div>' +
      '<div class="v2bar-l"><span id="v2KpiBarL"></span><span id="v2KpiBarR"></span></div>' +
      '</div>';

    var cnt = el('section', 'v2card v2staff');
    cnt.id = 'v2Counts';
    cnt.innerHTML =
      '<div class="v2ch"><span id="v2CntTitle"></span><span class="x" id="v2CntBadge" hidden></span></div>' +
      '<div class="v2cnts v2cnts-rev">' +
      '<div class="v2cn v2cn-rev"><em id="v2LbTodayRev"></em><b id="v2CntRev">0<i></i></b></div>' +
      '<div class="v2cn"><em id="v2LbEntries"></em><b id="v2CntEntries">0<i></i></b></div>' +
      '<div class="v2cn"><em id="v2LbCust"></em><b id="v2CntCust">0<i></i></b></div>' +
      '</div>';

    /* 빠른 입력 (시안: 번호 · 가격 · 손님 + 셀러 + 큰 등록 버튼) */
    var quick = el('section', 'v2card');
    quick.id = 'v2Quick';
    quick.innerHTML =
      '<div class="v2ch"><span id="v2QuickTitle"></span><span class="x" id="v2QuickNote"></span></div>' +
      '<div class="v2q">' +
      '<div class="v2q-fields">' +
      '<div class="v2q-f"><label id="v2LbNo"></label><input id="v2No" type="text" inputmode="numeric" autocomplete="off" /></div>' +
      '<div class="v2q-f amt"><label id="v2LbPrice"></label><input id="v2Amt" type="text" inputmode="numeric" autocomplete="off" /></div>' +
      '<div class="v2q-f wide"><label id="v2LbName"></label><input id="v2Name" type="text" autocomplete="off" /></div>' +
      '</div>' +
      '<div class="v2q-fbhit" id="v2FbHit"></div>' +
      '<div class="v2q-sell"><span id="v2LbSeller"></span><div class="v2q-sellers" id="v2Sellers"></div></div>' +
      '<button type="button" class="v2q-add" id="v2AddBtn"></button>' +
      '<div class="v2q-mini"><label><input type="checkbox" id="v2AutoNo" checked /> <span id="v2LbAutoNo"></span></label><span id="v2DateWrap"></span></div>' +
      '</div>';

    /* 최근 내역 */
    var rec = el('section', 'v2card');
    rec.id = 'v2Recent';
    rec.innerHTML =
      '<div class="v2ch"><span id="v2RecentTitle"></span><span style="color:var(--sub);font-weight:800" id="v2RecentN"></span></div>' +
      '<div class="v2recs" id="v2RecList"></div>';

    /* 셀러별 실적 (사장님) */
    var sl = el('section', 'v2card v2owner');
    sl.id = 'v2SellerCard';
    sl.innerHTML = '<div class="v2ch"><span id="v2SellerTitle"></span><span class="x" id="v2SellerBadge"></span></div><div class="v2sl-list" id="v2SellerList"></div>';

    secLive.insertBefore(kpi, secLive.firstChild);
    secLive.insertBefore(cnt, kpi.nextSibling);
    secLive.insertBefore(quick, cnt.nextSibling);
    secLive.insertBefore(rec, quick.nextSibling);
    secLive.insertBefore(sl, rec.nextSibling);

    /* ── 접힌 도구 (사장님) ── */
    var tools = el('details', 'v2fold v2owner');
    tools.id = 'v2Tools';
    var tsum = el('summary', '', '');
    tsum.id = 'v2ToolsSum';
    var tbody = el('div', 'v2fold-body');
    tools.appendChild(tsum); tools.appendChild(tbody);
    secLive.appendChild(tools);

    /* ── 방송 도구 (사장님 · AI 어드민은 여기로) ── */
    var air = el('details', 'v2fold v2owner');
    air.id = 'v2Air';
    var asum = el('summary', '', '');
    asum.id = 'v2AirSum';
    var abody = el('div', 'v2fold-body');
    var airBtn = el('button', 'v2btn primary', '');
    airBtn.type = 'button';
    airBtn.id = 'v2AirOpen';
    airBtn.style.padding = '12px';
    airBtn.addEventListener('click', function () { v2SwitchTab('admin'); });
    abody.appendChild(airBtn);
    air.appendChild(asum); air.appendChild(abody);
    secLive.appendChild(air);

    /* 기존 실시간 카드들은 접힌 도구 안으로 (기능 그대로) */
    ['daySum', 'dayClose', 'entryCard', 'listCard', 'searchFold'].forEach(function (id) {
      var n = byId(id);
      if (n) tbody.appendChild(n);
    });
    /* 기간 선택 · 마감 기록 보관함도 접어 둔다 */
    ['periodBar', 'daylogBar'].forEach(function (id) {
      var n = byId(id);
      if (n) tbody.appendChild(n);
    });
    /* 백업·비밀번호 설정(원래 매출·셀러 탭 안)도 사장님 도구로 */
    var setFold = byId('setFold');
    if (setFold) {
      var setWrap = el('details', 'v2fold');
      var setSum = el('summary', '', '');
      setSum.textContent = '⚙️ 설정 · 백업 · 비밀번호';
      var setBody = el('div', 'v2fold-body');
      setWrap.appendChild(setSum); setWrap.appendChild(setBody);
      setBody.appendChild(setFold);
      setFold.setAttribute('open', '');
      /* 🔑 사장님 비밀번호(3535) 변경 — 사장님만 보이는 자리 */
      var cs = setFold.querySelector('.cloud-set');
      if (cs) {
        var opRow = el('div', 'cs-row');
        opRow.style.marginTop = '6px';
        var opLb = el('span', 'cs-lb', '');
        opLb.id = 'v2OpLb';
        var opBtn = el('button', 'btn small', '');
        opBtn.type = 'button';
        opBtn.id = 'v2OpBtn';
        opRow.appendChild(opLb);
        opRow.appendChild(opBtn);
        var opBox = el('div', 'cs-chg');
        opBox.id = 'v2OpBox';
        opBox.hidden = true;
        var op1 = el('input', 'cs-in');
        op1.id = 'v2Op1';
        op1.type = 'password';
        op1.setAttribute('inputmode', 'numeric');
        op1.setAttribute('maxlength', '4');
        op1.setAttribute('autocomplete', 'new-password');
        op1.setAttribute('placeholder', '새 4자리');
        var op2 = el('input', 'cs-in');
        op2.id = 'v2Op2';
        op2.type = 'password';
        op2.setAttribute('inputmode', 'numeric');
        op2.setAttribute('maxlength', '4');
        op2.setAttribute('autocomplete', 'new-password');
        op2.setAttribute('placeholder', '한 번 더');
        var opSave = el('button', 'btn small primary', '');
        opSave.type = 'button';
        opSave.id = 'v2OpSave';
        opBox.appendChild(op1); opBox.appendChild(op2); opBox.appendChild(opSave);
        cs.appendChild(opRow);
        cs.appendChild(opBox);
      }
      tbody.appendChild(setWrap);
    }
    /* 나혼자 방송 전환 탭 — 🧪 테스트 모드에서는 화면에 그대로 보이게(연습 화면), 운영에서는 방송 도구 안으로 */
    var modeTabs = byId('modeTabs');
    if (modeTabs) {
      if (TEST) {
        var mw = el('div', 'v2modewrap');
        mw.appendChild(modeTabs);
        app.insertBefore(mw, tabs.nextSibling);
      } else {
        abody.insertBefore(modeTabs, airBtn);
      }
    }

    /* ── 고객 분류표 (새 카드) ── */
    var secCust = byId('secCust');
    var cc = el('section', 'v2card');
    cc.id = 'v2CustCard';
    cc.innerHTML =
      '<div class="v2ch"><span id="v2CustTitle"></span><span style="color:var(--sub);font-weight:800" id="v2CustN"></span><span class="x" id="v2CustBadge"></span></div>' +
      '<div class="v2find">' +
      '<div class="v2find-in"><em>🔍</em><input id="v2q" type="search" autocomplete="off" /></div>' +
      '<div class="v2find-tip" id="v2Tip"></div>' +
      '<div class="v2chips" id="v2Chips"></div>' +
      '</div>' +
      '<div class="v2clist" id="v2CustList"></div>' +
      '<div class="v2c-foot"><span id="v2CustFoot"></span></div>';
    secCust.insertBefore(cc, secCust.firstChild);

    /* 기존 분류표 카드(표 · 1명씩 검수 · A4 · 초기화)는 접힌 도구로 */
    var oldCard = secCust.querySelector('section.card.clip');
    var custTools = el('details', 'v2fold v2owner');
    custTools.id = 'v2CustTools';
    var cSum = el('summary', '', '');
    cSum.id = 'v2CustToolsSum';
    var cBody = el('div', 'v2fold-body');
    custTools.appendChild(cSum); custTools.appendChild(cBody);
    if (oldCard) cBody.appendChild(oldCard);
    var notice = byId('noticeFold');
    if (notice) cBody.appendChild(notice);
    secCust.appendChild(custTools);

    /* 매출·셀러의 날짜·기간 검색은 접어 둔다 (시안: 화면은 타일·셀러 위주) */
    var rs = byId('revSearch');
    if (rs && rs.parentNode) {
      var rsFold = el('details', 'v2fold');
      rsFold.id = 'v2RevSearchFold';
      var rsSum = el('summary', '', '');
      rsSum.id = 'v2RevSearchSum';
      var rsBody = el('div', 'v2fold-body');
      rsBody.style.padding = '8px';
      rsFold.appendChild(rsSum);
      rsFold.appendChild(rsBody);
      rs.parentNode.insertBefore(rsFold, rs);
      rsBody.appendChild(rs);
      rs.style.border = '0';
      rs.style.background = 'transparent';
      rs.style.padding = '0';
    }

    /* ── 하단 고정 바 ── */    var bar = el('div', 'v2barfix');
    bar.id = 'v2BarFix';
    var bPrint = el('button', 'v2btn ghost', '');
    bPrint.type = 'button'; bPrint.id = 'v2BarPrint';
    var bMain = el('button', 'v2btn primary', '');
    bMain.type = 'button'; bMain.id = 'v2BarMain';
    bar.appendChild(bPrint); bar.appendChild(bMain);
    document.body.appendChild(bar);

    /* ── 한국어 발음 편집창 ── */
    var kbox = el('div', 'v2krbox');
    kbox.id = 'v2KrBox';
    kbox.hidden = true;
    kbox.innerHTML =
      '<div class="v2kr-card" role="dialog" aria-modal="true">' +
      '<div class="v2kr-t" id="v2KrName"></div>' +
      '<div class="v2kr-s" id="v2KrSub"></div>' +
      '<input id="v2KrInput" type="text" autocomplete="off" maxlength="24" />' +
      '<div class="v2kr-acts">' +
      '<button type="button" class="ok" id="v2KrSave"></button>' +
      '<button type="button" id="v2KrReset"></button>' +
      '<button type="button" id="v2KrCancel"></button>' +
      '</div>' +
      '</div>';
    document.body.appendChild(kbox);

    wire();
  }

  /* ── 5. 연결 ───────────────────────────────────────────────── */
  var SEL_SELLER = '';
  var CUR_KR = '';

  function wire() {
    var b;

    b = byId('v2RoleBtn');
    if (b) b.addEventListener('click', function () {
      if (ROLE === 'owner') lockToStaff();
      else openOwnerGate();
    });

    var noEl = byId('v2No'), amtEl = byId('v2Amt'), nameEl = byId('v2Name');
    if (noEl) noEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); amtEl.focus(); } });
    if (amtEl) amtEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); nameEl.focus(); } });
    if (nameEl) {
      nameEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); quickAdd(); }
      });
      nameEl.addEventListener('input', function () { paintFbHit(); });
    }
    b = byId('v2AddBtn');
    if (b) b.addEventListener('click', quickAdd);

    var q = byId('v2q');
    if (q) q.addEventListener('input', function () { Q.q = q.value; paintCust(); });

    b = byId('v2BarPrint');
    if (b) b.addEventListener('click', function () {
      var kind = currentTab === 'cust' ? 'cust' : 'live';
      var t = document.querySelector('[data-print="' + kind + '"]');
      if (t) t.click();
    });
    b = byId('v2BarMain');
    if (b) b.addEventListener('click', function () {
      if (ROLE === 'staff') {
        v2SwitchTab(currentTab === 'cust' ? 'live' : 'cust');
        return;
      }
      if (currentTab === 'rev') {
        var s = byId('sellerSheetBtn');
        if (s) s.click();
        return;
      }
      var c = byId('dayCloseBtn');
      if (c) c.click();
    });

    b = byId('v2AirOpen');
    if (b) b.addEventListener('click', function () { v2SwitchTab('admin'); });

    /* 🔑 사장님 비밀번호 변경 */
    b = byId('v2OpBtn');
    if (b) b.addEventListener('click', function () {
      var box = byId('v2OpBox');
      box.hidden = !box.hidden;
      if (!box.hidden) { try { byId('v2Op1').focus(); } catch (e) {} }
    });
    b = byId('v2OpSave');
    if (b) b.addEventListener('click', saveOwnerPin);
    ['v2Op1', 'v2Op2'].forEach(function (id) {
      var e2 = byId(id);
      if (e2) e2.addEventListener('input', function () { e2.value = e2.value.replace(/\D/g, '').slice(0, 4); });
    });

    /* 한국어 발음 편집창 */
    b = byId('v2KrSave');
    if (b) b.addEventListener('click', function () {
      var v = byId('v2KrInput').value;
      krSet(CUR_KR, v);
      closeKr();
      renderAll();
    });
    b = byId('v2KrReset');
    if (b) b.addEventListener('click', function () {
      krSet(CUR_KR, '');
      closeKr();
      renderAll();
    });
    b = byId('v2KrCancel');
    if (b) b.addEventListener('click', closeKr);
    b = byId('v2KrBox');
    if (b) b.addEventListener('click', function (e) { if (e.target === b) closeKr(); });
  }

  function saveOwnerPin() {
    var a = (byId('v2Op1').value || '').trim();
    var b = (byId('v2Op2').value || '').trim();
    if (!/^\d{4}$/.test(a)) { flashMsg(t('pin_need4')); return; }
    if (a !== b) { flashMsg(t('pin_mismatch')); return; }
    Promise.all([sha256Hex('dspw:' + a), sha256Hex('dspw:1515')]).then(function (r) {
      var h = r[0], defStaff = r[1];
      if (h === (CL.pinHash || defStaff)) { flashMsg(t('v2_opin_same')); return; }
      var done = function () {
        CL.ownerPinHash = h;
        lsPut('ds_owner_ok', h);
        byId('v2Op1').value = '';
        byId('v2Op2').value = '';
        byId('v2OpBox').hidden = true;
        flashMsg(t('v2_opin_ok'));
      };
      if (CL.db && CL.fs && CL.cfgRef) {
        CL.fs.setDoc(CL.cfgRef, { ownerPinHash: h, ownerUpdatedAt: Date.now() }, { merge: true }).then(done).catch(done);
      } else { done(); }
    }).catch(function () { flashMsg(t('pin_need4')); });
  }

  function openKr(key, g) {
    CUR_KR = key;
    var kb = byId('v2KrBox');
    if (!kb) return;
    var nm = (g.fb && g.fb !== '-') ? g.fb : (g.tt || '');
    byId('v2KrName').textContent = nm;
    byId('v2KrSub').textContent = t('v2_kr_sub');
    byId('v2KrInput').value = krGet(key) || krDraft(nm);
    byId('v2KrInput').setAttribute('placeholder', t('v2_kr_ph'));
    byId('v2KrSave').textContent = t('v2_kr_save');
    byId('v2KrReset').textContent = t('v2_kr_reset');
    byId('v2KrCancel').textContent = t('v2_kr_cancel');
    kb.hidden = false;
    try { byId('v2KrInput').focus(); } catch (e) {}
  }
  function closeKr() {
    var kb = byId('v2KrBox');
    if (kb) kb.hidden = true;
    CUR_KR = '';
  }

  /* ── 6. 역할 ───────────────────────────────────────────────── */
  function ownerHashP() {
    if (CL && CL.ownerPinHash) return Promise.resolve(CL.ownerPinHash);
    return fetchOwnerHash().then(function (h) { return h || sha256Hex('dspw:' + OWNER_DEFAULT_PIN); });
  }
  function fetchOwnerHash() {
    if (!CL || !CL.db || !CL.fs) return Promise.resolve('');
    try {
      var ref = CL.fs.doc(CL.db, 'shops', 'dream-sales', 'config', 'main');
      return CL.fs.getDoc(ref).then(function (d) {
        var c = (d && d.exists && d.exists()) ? (d.data() || {}) : {};
        if (c && c.ownerPinHash) { CL.ownerPinHash = String(c.ownerPinHash); return CL.ownerPinHash; }
        return '';
      }).catch(function () { return ''; });
    } catch (e) { return Promise.resolve(''); }
  }

  /* 매장 PIN 게이트 — 어느 PIN 으로 들어왔는지에 따라 역할을 정한다 */
  function v2CheckPin(pin) {
    if (window.pinBusy) return;
    window.pinBusy = true;
    if (CL.bootP && !CL.bootDone) gateWait(t('pin_checking'));
    var go = function () {
      var staffP;
      if (CL.pinHash) staffP = Promise.resolve(CL.pinHash);
      else {
        var loc = lsGet('ds_pin_local');
        staffP = loc ? Promise.resolve(loc) : sha256Hex('dspw:1515').then(function (h) { lsPut('ds_pin_local', h); return h; });
      }
      Promise.all([sha256Hex('dspw:' + pin), staffP, ownerHashP()]).then(function (a) {
        var h = a[0], staffH = a[1], ownerH = a[2];
        var role = (staffH && h === staffH) ? 'staff' : ((ownerH && h === ownerH) ? 'owner' : '');
        if (!role) { pinFail(); return; }
        lsPut('ds_pin_ok', h);
        if (staffH) lsPut('ds_pin_local', staffH);
        lsPut('ds_owner_ok', role === 'owner' ? h : (lsGet('ds_owner_ok') || ''));
        window.pinBusy = false;
        hideGate();
        gateReady();
        setRole(role, true);
        if (CL.db && !CL.on) startCloudSync();
        else if (!CL.db) setCloud('local');
        try { renderAll(); } catch (e) {}
        fetchOwnerHash();
      }).catch(function () { pinFail(); });
    };
    if (CL.bootP && !CL.bootDone) CL.bootP.then(go); else go();
  }
  function pinFail() {
    window.pinBusy = false;
    window.pinBuf = '';
    try { paintPin(); } catch (e) {}
    var m = byId('pinMsg');
    if (m) m.textContent = t('pin_wrong');
    var card = document.querySelector('.pin-card');
    if (card) { card.classList.add('shake'); setTimeout(function () { card.classList.remove('shake'); }, 420); }
  }

  function openOwnerGate() {
    showGate(!CL.on && !CL.db);
    var sub = byId('pinSub');
    if (sub) sub.textContent = t('v2_pin_owner_sub');
  }

  function lockToStaff() {
    lsPut('ds_role', 'staff');
    ROLE = 'staff';
    document.documentElement.classList.remove('role-owner');
    document.documentElement.classList.add('role-staff');
    var lang = lsGet('ds_lang_staff') || 'th';
    setLang(lang);
    v2SwitchTab('live');
    paint();
    flashMsg(t('v2_mode_staff').replace(/<[^>]+>/g, ''));
  }

  function setRole(role, fromPin) {
    ROLE = role === 'owner' ? 'owner' : 'staff';
    lsPut('ds_role', ROLE);
    var root = document.documentElement;
    root.classList.toggle('role-owner', ROLE === 'owner');
    root.classList.toggle('role-staff', ROLE === 'staff');
    var lang = lsGet('ds_lang_' + ROLE) || (ROLE === 'owner' ? 'ko' : 'th');
    if (fromPin || LANG !== lang) {
      try { setLang(lang); } catch (e) {}
    }
    if (TABS[ROLE].indexOf(currentTab) < 0) v2SwitchTab('live');
    paint();
  }

  /* ── 7. 탭 ─────────────────────────────────────────────────── */
  function v2SwitchTab(tb) {
    if (tb !== 'cust' && tb !== 'rev' && tb !== 'admin') tb = 'live';
    if (TABS[ROLE].indexOf(tb) < 0 && tb !== 'admin') tb = 'live';
    if (tb === 'admin' && ROLE !== 'owner') tb = 'live';
    currentTab = tb;
    document.documentElement.setAttribute('data-v2tab', tb);
    try { sessionStorage.setItem('sb_tab2', tb); } catch (e) {}
    ['tabLiveBtn', 'tabCustBtn', 'tabRevBtn'].forEach(function (id) {
      var n = byId(id);
      if (n) n.classList.toggle('active', id === 'tab' + tb.charAt(0).toUpperCase() + tb.slice(1) + 'Btn');
    });
    var ab = byId('tabAdminBtn');
    if (ab) ab.classList.toggle('active', tb === 'admin');
    var live = byId('secLive'), cust = byId('secCust'), rev = byId('secRev'), adm = byId('secAdmin');
    if (live) live.style.display = tb === 'live' ? 'flex' : 'none';
    if (cust) cust.style.display = tb === 'cust' ? 'flex' : 'none';
    if (rev) rev.style.display = tb === 'rev' ? 'flex' : 'none';
    if (adm) adm.style.display = tb === 'admin' ? 'flex' : 'none';
    if (tb === 'cust') { try { renderCust(); } catch (e) {} }
    if (tb === 'rev') { try { renderMgr(); } catch (e) {} }
    if (tb === 'admin' && typeof admEnter === 'function') { try { admEnter(); } catch (e) {} }
    paintTabs();
    paint();
  }

  function paintTabs() {
    if (!UI.tabs) return;
    var allowed = TABS[ROLE];
    Array.prototype.forEach.call(UI.tabs.children, function (b) {
      var tbName = b.getAttribute('data-v2tab');
      var on = allowed.indexOf(tbName) >= 0;
      b.hidden = !on;
      b.style.display = on ? '' : 'none';
      b.classList.toggle('on', tbName === currentTab);
      b.textContent = t(ROLE === 'owner'
        ? ({ live: 'v2_tab_live_o', cust: 'v2_tab_cust_o', rev: 'v2_tab_rev_o' })[tbName]
        : ({ live: 'v2_tab_live_s', cust: 'v2_tab_cust_s' })[tbName]);
    });
  }

  /* ── 8. 그리기 ─────────────────────────────────────────────── */
  function paintShell() {
    var owner = ROLE === 'owner';
    if (UI.title) UI.title.textContent = t(owner ? 'v2_title_owner' : 'v2_title_staff');
    if (UI.chip) UI.chip.textContent = t(owner ? 'v2_owner' : 'v2_staff');
    if (UI.date) {
      var d = new Date();
      var wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
      var wdt = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'][d.getDay()];
      UI.date.textContent = LANG === 'th'
        ? (d.getDate() + ' ' + ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][d.getMonth()] + ' · ' + wdt)
        : ((d.getMonth() + 1) + '/' + d.getDate() + ' (' + wd + ')');
    }
    if (UI.roleTxt) {
      /* 문구 안에 <b> 가 있어 innerHTML — 우리가 만든 고정 문자열만 들어간다 */
      UI.roleTxt.innerHTML = t(owner ? 'v2_mode_owner' : 'v2_mode_staff');
    }
    if (UI.roleBtn) UI.roleBtn.textContent = t(owner ? 'v2_lock' : 'v2_owner_btn');
    var ol = byId('v2OpLb'); if (ol) ol.textContent = t('v2_opin');
    var ob = byId('v2OpBtn'); if (ob) ob.textContent = t('v2_opin_chg');
    var osv = byId('v2OpSave'); if (osv) osv.textContent = t('pin_save');
    var rss = byId('v2RevSearchSum');
    if (rss) rss.textContent = t('rev_search_lb');
    var seg = document.querySelectorAll('[data-v2lang]');
    Array.prototype.forEach.call(seg, function (b) {
      b.classList.toggle('on', b.getAttribute('data-v2lang') === LANG);
    });
    paintTabs();
    paintBar();
  }

  function paintBar() {
    var pr = byId('v2BarPrint'), mn = byId('v2BarMain');
    if (!pr || !mn) return;
    pr.textContent = t('v2_bar_print');
    pr.hidden = currentTab === 'rev' || currentTab === 'admin';
    if (ROLE === 'staff') {
      mn.textContent = currentTab === 'cust' ? t('v2_bar_live') : t('v2_bar_pack');
    } else if (currentTab === 'rev') {
      mn.textContent = t('v2_bar_seller');
    } else {
      mn.textContent = t('v2_bar_close');
    }
  }

  function periodRows(pk) {
    var sales = (typeof periodAllSales === 'function') ? periodAllSales(pk || period) : [];
    var a = agg(sales);
    var paid = 0, unpaid = 0, paidN = 0;
    sales.forEach(function (x) {
      var amt = Number(x.amount || 0);
      if (x.paid === 'paid') { paid += amt; paidN++; } else unpaid += amt;
    });
    return { sales: sales, agg: a, paid: paid, unpaid: unpaid, paidN: paidN };
  }

  function paintLive() {
    /* 직원 모드는 언제나 오늘(day) 기준 — 사장님이 보던 기간이 남아 있어도 당일 매출만 센다 */
    var pr = periodRows(ROLE === 'staff' ? 'day' : null);
    var sales = pr.sales;
    /* 기간 안의 상품·손님을 같은 기준으로 센다 (금액과 숫자가 안 어긋나게) */
    var items = sales.length;
    var packedItems = 0;
    var keys = {};
    sales.forEach(function (x) {
      keys[fbKeyOf(x)] = 1;
      if (isPacked(x)) packedItems++;
    });
    var custN = Object.keys(keys).length;
    var perKey = period === 'week' ? 'v2_lb_week' : (period === 'month' ? 'v2_lb_month' : (period === 'all' ? 'v2_lb_all' : ''));

    /* ── 사장님 KPI ── */
    var kb = byId('v2KpiLb'); if (kb) kb.textContent = perKey ? t(perKey) : t('v2_today');
    var kbadge = byId('v2KpiBadge'); if (kbadge) kbadge.textContent = t('v2_only_owner');
    var kdate = byId('v2KpiDate'); if (kdate) kdate.textContent = perKey ? '' : mmdd(refToday());
    var kAmt = byId('v2KpiAmt');
    if (kAmt) {
      kAmt.textContent = num(pr.agg.sum);
      var s = el('small', '', t('won'));
      kAmt.appendChild(s);
    }
    var kSub = byId('v2KpiSub');
    if (kSub) {
      kSub.innerHTML = '';
      kSub.appendChild(el('b', '', String(pr.agg.n) + t('unit_row')));
      kSub.appendChild(document.createTextNode(' · ' + t('v2_c_cust') + ' '));
      kSub.appendChild(el('b', '', String(custN)));
      kSub.appendChild(document.createTextNode(t('v2_people_unit')));
      if (pr.agg.n) kSub.appendChild(document.createTextNode(' · ' + t('v2_avg').replace('{v}', num(Math.round(pr.agg.sum / pr.agg.n)))));
    }
    var lp = byId('v2LbPaid'); if (lp) lp.textContent = t('v2_paid');
    var lu = byId('v2LbUnpaid'); if (lu) lu.textContent = t('v2_unpaid');
    var lk = byId('v2LbPack'); if (lk) lk.textContent = t('v2_pack');
    var kp = byId('v2KpiPaid'); if (kp) kp.textContent = num(pr.paid);
    var ku = byId('v2KpiUnpaid'); if (ku) ku.textContent = num(pr.unpaid);
    var kk = byId('v2KpiPack'); if (kk) kk.textContent = packedItems + ' / ' + items;
    var pct = items ? Math.round(packedItems / items * 100) : 0;
    var bar = byId('v2KpiBar'); if (bar) bar.style.width = pct + '%';
    var bl = byId('v2KpiBarL'); if (bl) bl.textContent = t('v2_packed_pct').replace('{p}', String(pct));
    var br = byId('v2KpiBarR');
    if (br) br.textContent = items ? t('v2_pack_left').replace('{n}', String(items - packedItems)) : '';

    /* ── 직원 요약 카드 — 오늘 매출(당일 합계) + 건수·손님 ── */
    var ct = byId('v2CntTitle');
    if (ct) {
      var d2 = new Date();
      var wd2 = ['일', '월', '화', '수', '목', '금', '토'][d2.getDay()];
      ct.textContent = LANG === 'th'
        ? '📊 วันนี้'
        : '📊 ' + (d2.getMonth() + 1) + '/' + d2.getDate() + ' (' + wd2 + ')';
    }
    var cb = byId('v2CntBadge');
    if (cb) { cb.hidden = true; cb.textContent = ''; }   /* '사장님만' 배지 → 당일 매출이 보이므로 뺀다 */
    var ltr = byId('v2LbTodayRev'); if (ltr) ltr.textContent = t('v2_today');
    var le = byId('v2LbEntries'); if (le) le.textContent = t('v2_c_entries');
    var lc = byId('v2LbCust'); if (lc) lc.textContent = t('v2_c_cust');
    setCount('v2CntRev', num(pr.agg.sum), t('won'));
    setCount('v2CntEntries', items, t('v2_unit_items'));
    setCount('v2CntCust', custN, t('v2_people_unit'));

    /* ── 빠른 입력 문구 ── */
    var qc = byId('v2Quick');
    if (qc) qc.style.display = archiveRec ? 'none' : '';
    var q1 = byId('v2QuickTitle'); if (q1) q1.textContent = t('v2_quick');
    var q2 = byId('v2QuickNote'); if (q2) q2.textContent = t('v2_quick_note');
    var q3 = byId('v2LbNo'); if (q3) q3.textContent = t('v2_f_no');
    var q4 = byId('v2LbPrice'); if (q4) q4.textContent = t('v2_f_price');
    var q5 = byId('v2LbName'); if (q5) q5.textContent = t('v2_f_name');
    var q6 = byId('v2LbSeller'); if (q6) q6.textContent = t('v2_seller');
    var q7 = byId('v2AddBtn'); if (q7) q7.textContent = t('v2_add');
    var q8 = byId('v2LbAutoNo'); if (q8) q8.textContent = t('auto_no');
    var noEl = byId('v2No'), amtEl = byId('v2Amt'), nmEl = byId('v2Name');
    if (noEl) noEl.setAttribute('placeholder', LANG === 'th' ? 'เช่น 45' : '80');
    if (amtEl) amtEl.setAttribute('placeholder', LANG === 'th' ? 'เช่น 24000' : '8=8,000');
    if (nmEl) nmEl.setAttribute('placeholder', LANG === 'th' ? 'เช่น น้ำ ตาล' : (LANG === 'en' ? 'e.g. Namtan' : '예: 남딴'));
    paintSellers();
    paintDateChip();
    paintFbHit();

    /* ── 최근 내역 ── */
    var rt = byId('v2RecentTitle'); if (rt) rt.textContent = t('v2_recent');
    var rn = byId('v2RecentN');
    var list = pr.sales.slice().reverse();
    if (rn) rn.textContent = t('v2_recent_n').replace('{n}', String(list.length));
    var rl = byId('v2RecList');
    if (rl) {
      rl.innerHTML = '';
      if (!list.length) {
        rl.appendChild(el('div', 'v2rec-empty', t('empty_live')));
      }
      list.slice(0, 8).forEach(function (x) {
        var row = el('div', 'v2rec');
        row.appendChild(el('span', 'no', x.no || '-'));
        row.appendChild(el('span', 'nm', (x.fb && x.fb !== '-') ? x.fb : (x.tt || '-')));
        row.appendChild(el('span', 'sl2', x.sellerName || sellerName(x, getSellers())));
        var am = el('span', 'am', num(x.amount) + t('won'));
        row.appendChild(am);
        if (!archiveRec) {
          var del = el('button', 'del', '✕');
          del.type = 'button';
          del.setAttribute('aria-label', t('btn_delete'));
          del.addEventListener('click', function () {
            dsRemoveSale(x.id);
            renderAll();
            flashMsg(t('msg_deleted'));
          });
          row.appendChild(del);
        }
        rl.appendChild(row);
      });
    }

    /* ── 셀러별 실적 ── */
    var st = byId('v2SellerTitle'); if (st) st.textContent = t('v2_seller_rank');
    var sb = byId('v2SellerBadge'); if (sb) sb.textContent = t('v2_only_owner');
    var sl = byId('v2SellerList');
    if (sl) {
      sl.innerHTML = '';
      var s = getSellers();
      var sellers = getSellerList(s);
      var total = pr.agg.sum || 0;
      sellers.forEach(function (ss) {
        var v = Number(pr.agg.by[ss.id] || 0);
        var share = total ? Math.round(v / total * 100) : 0;
        var n = pr.sales.filter(function (x) { return (x.seller || 's1') === ss.id; }).length;
        var row = el('div', 'v2sl');
        row.appendChild(el('div', 'v2sl-av', ss.name.slice(0, 1)));
        var nn = el('div', 'v2sl-n');
        nn.appendChild(el('b', '', sellerLabel(ss.name)));
        var bb = el('div', 'v2sl-b');
        var bi = el('i', '');
        bi.style.width = share + '%';
        bb.appendChild(bi);
        nn.appendChild(bb);
        row.appendChild(nn);
        var aa = el('div', 'v2sl-a', num(v));
        aa.appendChild(el('span', '', share + '% · ' + n + t('unit_row')));
        row.appendChild(aa);
        sl.appendChild(row);
      });
    }
  }

  function setCount(id, n, unit) {
    var e = byId(id);
    if (!e) return;
    e.textContent = String(n);
    e.appendChild(el('i', '', unit || ''));
  }

  function paintSellers() {
    var box = byId('v2Sellers');
    var sel = byId('saleSeller');
    if (!box) return;
    if (!SEL_SELLER && sel) SEL_SELLER = sel.value;
    var sellers = getSellerList(getSellers());
    if (!SEL_SELLER) SEL_SELLER = sellers[0] ? sellers[0].id : 's1';
    if (!sellers.some(function (s) { return s.id === SEL_SELLER; })) SEL_SELLER = sellers[0].id;
    var sig = sellers.map(function (s) { return s.id + s.name; }).join('|') + '#' + SEL_SELLER;
    if (box.getAttribute('data-sig') === sig) return;
    box.setAttribute('data-sig', sig);
    box.innerHTML = '';
    sellers.forEach(function (s) {
      var lab = (LANG === 'ko' && SELLER_KR[s.name.toLowerCase()]) ? SELLER_KR[s.name.toLowerCase()] : s.name;
      var b = el('button', 'v2q-sl' + (s.id === SEL_SELLER ? ' on' : ''), lab);
      b.type = 'button';
      b.addEventListener('click', function () {
        SEL_SELLER = s.id;
        if (sel) sel.value = s.id;
        box.setAttribute('data-sig', '');
        paintSellers();
      });
      box.appendChild(b);
    });
  }

  function paintDateChip() {
    var w = byId('v2DateWrap');
    var d = byId('saleDate');
    if (!w || !d) return;
    if (!w.firstChild) {
      var btn = el('button', 'v2chip', '');
      btn.type = 'button';
      btn.style.padding = '5px 9px';
      btn.addEventListener('click', function () {
        try { d.showPicker ? d.showPicker() : d.focus(); } catch (e) { try { d.focus(); } catch (e2) {} }
      });
      w.appendChild(btn);
      d.addEventListener('change', function () { v2Paint(); });
    }
    var b = w.firstChild;
    b.textContent = '📅 ' + (d.value || todayStr()).slice(5).replace('-', '/');
  }

  /* 손님 이름 → 틱톡/페북 자동 짝 (기존 고객 DB 재사용) */
  function nameHit() {
    var nm = (byId('v2Name') || {}).value || '';
    var v = String(nm).trim();
    if (!v) return null;
    var map = {};
    try { map = buildMap(); } catch (e) { return null; }
    var lv = v.toLowerCase();
    var hit = null;
    Object.keys(map).forEach(function (tt) {
      var fbs = (map[tt] || []).filter(Boolean);
      if (tt.toLowerCase() === lv) hit = { tt: tt, fb: fbs[0] || '', exact: true };
      else if (!hit || !hit.exact) {
        if (fbs.some(function (f) { return f.toLowerCase() === lv; })) hit = { tt: tt, fb: v, exact: true };
        else if (!hit && (tt.toLowerCase().indexOf(lv) >= 0 || fbs.some(function (f) { return f.toLowerCase().indexOf(lv) >= 0; }))) {
          hit = { tt: tt, fb: fbs[0] || '', exact: false };
        }
      }
    });
    return hit;
  }

  function paintFbHit() {
    var box = byId('v2FbHit');
    if (!box) return;
    var h = nameHit();
    box.textContent = (h && h.fb) ? ('→ ' + t('h_fb') + ': ' + h.fb) : '';
  }

  function quickAdd() {
    if (archiveRec) { flashMsg(t('dl_arch_note') || ''); return; }
    var no = (byId('v2No').value || '').trim();
    var amt = normalizePrice(byId('v2Amt').value || '');
    var nm = (byId('v2Name').value || '').trim();
    if (!amt && !nm) { flashMsg(t('msg_need')); return; }
    var hit = nameHit();
    var tt = nm, fb = '';
    if (hit && hit.exact) { tt = hit.tt; fb = hit.fb || ''; }
    else if (hit && hit.fb) { tt = hit.tt; fb = hit.fb; }
    var date = (byId('saleDate') && byId('saleDate').value) || todayStr();
    dsCommitSale({ no: no, tt: tt, fb: fb, amount: amt, date: date, seller: SEL_SELLER || null });
    byId('v2Amt').value = '';
    byId('v2Name').value = '';
    if (byId('v2AutoNo').checked) {
      var m = String(no || '').match(/^(.*?)(\d+)$/);
      byId('v2No').value = m ? (m[1] + (parseInt(m[2], 10) + 1)) : '1';
    } else {
      byId('v2No').value = '';
    }
    renderAll();
    flashMsg(t('msg_saved').replace('{amt}', num(amt)));
    try { byId('v2Name').focus(); } catch (e) {}
  }

  /* ── 9. 고객 분류표 (새 목록) ─────────────────────────────── */
  function squash(s) {
    var x = String(s == null ? '' : s).toLowerCase();
    try { return x.replace(/[^\p{L}\p{N}]+/gu, ''); } catch (e) { return x.replace(/[^0-9a-z\u0E00-\u0E7F가-힣]+/g, ''); }
  }

  function hayOf(g) {
    var parts = [g.fb, g.tt];
    var kr = krNameOf(g);
    if (kr && ROLE === 'owner') parts.push(kr.name);
    g.items.forEach(function (x) { if (x.item) parts.push(x.item); });
    return squash(parts.join(' '));
  }

  function filteredGroups() {
    var all = [];
    try { all = custGroupsNow(); } catch (e) { all = []; }
    var q = squash(Q.q);
    var out = all.filter(function (o) {
      var g = o.g;
      if (Q.filter === 'todo' && groupDone(g)) return false;
      if (Q.filter === 'unpaid' && !g.items.some(function (x) { return x.paid !== 'paid'; })) return false;
      if (Q.filter === 'keep' && !isKeptGroup(g)) return false;
      if (!q) return true;
      if (hayOf(g).indexOf(q) >= 0) return true;
      /* 한국어 발음 초안으로도 (사장님 모드) */
      if (ROLE === 'owner') {
        var d = krDraft((g.fb && g.fb !== '-') ? g.fb : g.tt);
        if (d && squash(d).indexOf(q) >= 0) return true;
      }
      return false;
    });
    return { all: all, shown: out };
  }

  function paintCust() {
    var box = byId('v2CustList');
    if (!box) return;
    var f = filteredGroups();
    var all = f.all, shown = f.shown;

    var title = byId('v2CustTitle');
    if (title) title.textContent = t('tab_cust');
    var cn = byId('v2CustN');
    if (cn) cn.textContent = all.length + (LANG === 'th' ? ' คน' : '명');
    var cbadge = byId('v2CustBadge');
    if (cbadge) cbadge.textContent = t(ROLE === 'owner' ? 'v2_cust_badge_o' : 'v2_cust_badge_s');

    var input = byId('v2q');
    if (input) {
      input.setAttribute('placeholder', t(ROLE === 'owner' ? 'v2_search_o' : 'v2_search_s'));
      if (input.value !== Q.q) input.value = Q.q;
    }
    var tip = byId('v2Tip');
    if (tip) tip.innerHTML = t(ROLE === 'owner' ? 'v2_tip_o' : 'v2_tip_s');

    /* 칩 */
    var chips = byId('v2Chips');
    if (chips) {
      var counts = {
        all: all.length,
        todo: all.filter(function (o) { return !groupDone(o.g); }).length,
        unpaid: all.filter(function (o) { return o.g.items.some(function (x) { return x.paid !== 'paid'; }); }).length,
        keep: all.filter(function (o) { return isKeptGroup(o.g); }).length
      };
      var defs = [['all', t('v2_f_all')], ['todo', t('v2_f_todo')], ['unpaid', t('v2_f_unpaid')], ['keep', t('v2_f_keep')]];
      var sig = defs.map(function (d) { return d[1] + counts[d[0]]; }).join('|') + '#' + Q.filter;
      if (chips.getAttribute('data-sig') !== sig) {
        chips.setAttribute('data-sig', sig);
        chips.innerHTML = '';
        defs.forEach(function (d) {
          var b = el('button', 'v2chip' + (Q.filter === d[0] ? ' on' : ''), d[1]);
          b.type = 'button';
          var n = el('b', '', String(counts[d[0]]));
          b.appendChild(n);
          b.addEventListener('click', function () {
            Q.filter = d[0];
            chips.setAttribute('data-sig', '');
            paintCust();
          });
          chips.appendChild(b);
        });
      }
    }

    box.innerHTML = '';
    if (!shown.length) {
      box.appendChild(el('div', 'v2c-empty', all.length ? t('v2_shown').replace('{n}', '0') : t('v2_empty')));
    }
    shown.forEach(function (o) { box.appendChild(custRow(o)); });

    var foot = byId('v2CustFoot');
    if (foot) {
      var base = Q.q
        ? t('v2_shown').replace('{n}', String(shown.length)) + ' · 「' + Q.q + '」'
        : t('v2_shown').replace('{n}', String(shown.length)) + ' · ' + t('v2_f_todo') + ' ' + all.filter(function (o) { return !groupDone(o.g); }).length;
      foot.textContent = ROLE === 'owner' ? base + ' · ' + t('v2_kr_foot') : base;
    }
  }

  function custRow(o) {
    var g = o.g, key = o.key;
    var art = el('article', 'v2cust');
    art.setAttribute('data-key', key);

    var main = el('div', 'v2c-main');
    var who = el('div', 'v2c-who');
    var nm = (g.fb && g.fb !== '-') ? g.fb : (g.tt || '-');
    var nmEl = el('span', 'v2c-th', nm);
    nmEl.title = nm;
    who.appendChild(nmEl);

    if (ROLE === 'owner') {
      var kr = krNameOf(g);
      if (kr) {
        var pill = el('button', 'v2c-kr' + (kr.draft ? ' draft' : ''), kr.name);
        pill.type = 'button';
        pill.title = t('v2_kr_title') + (kr.draft ? ' · ' + t('v2_kr_draft_note') : '');
        pill.addEventListener('click', function (ev) {
          ev.stopPropagation();
          openKr(key, g);
        });
        who.appendChild(pill);
      }
    }
    main.appendChild(who);

    var meta = el('div', 'v2c-meta');
    var nos = g.items.map(function (x) { return x.no || '-'; }).join(' · ');
    var nosEl = el('span', 'nos', nos);
    nosEl.title = nos;
    meta.appendChild(nosEl);
    meta.appendChild(el('span', 'dot', '·'));
    meta.appendChild(el('span', 'cnt', g.items.length + (LANG === 'th' ? ' รายการ' : t('unit_row'))));
    if (g.tt && g.tt !== '-' && g.tt !== nm) {
      meta.appendChild(el('span', 'dot', '·'));
      var ttEl = el('span', 'tt', g.tt);
      ttEl.title = g.tt;
      meta.appendChild(ttEl);
    }
    main.appendChild(meta);

    var bd = el('div', 'v2c-bd');
    if (groupPaid(g)) bd.appendChild(el('span', 'v2bd pay', t('v2_bd_paid')));
    else bd.appendChild(el('span', 'v2bd unpay', t('v2_bd_unpaid')));
    if (isKeptGroup(g)) bd.appendChild(el('span', 'v2bd keep', t('v2_f_keep')));
    if (groupDone(g)) bd.appendChild(el('span', 'v2bd pay', '📦 ' + t('cls_st_done')));
    main.appendChild(bd);
    art.appendChild(main);

    var side = el('div', 'v2c-side');
    var amt = el('div', 'v2c-amt', num(g.sum));
    amt.appendChild(el('span', '', t('won')));
    side.appendChild(amt);
    var done = groupDone(g);
    var chk = el('button', 'v2c-chk' + (done ? ' on' : ''), done ? '✓' : '○');
    chk.type = 'button';
    chk.setAttribute('aria-label', done ? t('cls_st_done') : t('cls_st_todo'));
    chk.addEventListener('click', function (ev) {
      ev.stopPropagation();
      togglePack(key);
    });
    side.appendChild(chk);
    art.appendChild(side);

    /* 줄을 누르면 상세 (상품 · 입금 · 보류/취소 · 정산 문구) */
    if (Q.open[key]) art.appendChild(custDetail(g, key));
    art.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('button')) return;
      Q.open[key] = !Q.open[key];
      paintCust();
    });
    return art;
  }

  function custDetail(g, key) {
    var d = el('div', 'v2c-det');
    var items = el('div', 'v2c-items');
    g.items.forEach(function (x) {
      var it = el('span', 'v2c-item' + (x.paid === 'paid' ? ' pay' : ''), (x.no || '-') + ' · ' + num(x.amount) + t('won'));
      items.appendChild(it);
    });
    d.appendChild(items);
    var acts = el('div', 'v2c-acts');

    var cp = el('button', 'v2c-act', t('v2_copy'));
    cp.type = 'button';
    cp.addEventListener('click', function (ev) { ev.stopPropagation(); copyText(thaiSettleMsg(g), cp); });
    acts.appendChild(cp);

    if (!archiveRec) {
      var kb = el('button', 'v2c-act keep', t('v2_keep_b'));
      kb.type = 'button';
      kb.addEventListener('click', function (ev) { ev.stopPropagation(); groupKeep(key); });
      acts.appendChild(kb);

      var cb = el('button', 'v2c-act cancel', t('v2_cancel_b'));
      cb.type = 'button';
      cb.addEventListener('click', function (ev) { ev.stopPropagation(); groupCancel(key); });
      acts.appendChild(cb);
    }
    d.appendChild(acts);
    return d;
  }

  function togglePack(key) {
    var o = null;
    try { o = custGroupsNow().filter(function (x) { return x.key === key; })[0]; } catch (e) { o = null; }
    if (!o) return;
    if (groupDone(o.g)) {
      o.g.items.forEach(function (x) { setItemPacked(x, false); });
      renderAll();
      flashMsg(t('v2_unpacked_msg'));
      return;
    }
    groupPack(key);
  }

  /* ── 10. paint 전체 ───────────────────────────────────────── */
  function paint() {
    if (!built) return;
    paintShell();
    if (currentTab === 'live' || currentTab === 'cust') {
      paintLive();
      paintCust();
    }
  }

  /* 앱의 renderAll 을 감싼다 — 데이터가 바뀔 때마다 새 화면도 같이 */
  var _renderAll = window.renderAll;
  if (typeof _renderAll === 'function') {
    window.renderAll = function () {
      var r = _renderAll.apply(this, arguments);
      try { paint(); } catch (e) { console.warn('[v2] paint', e); }
      return r;
    };
  }
  window.switchTab = v2SwitchTab;
  window.checkPin = v2CheckPin;

  /* ── 11. 시작 ─────────────────────────────────────────────── */
  function start() {
    build();
    var root = document.documentElement;
    root.classList.toggle('role-owner', ROLE === 'owner');
    root.classList.toggle('role-staff', ROLE === 'staff');
    var lang = lsGet('ds_lang_' + ROLE) || (ROLE === 'owner' ? 'ko' : 'th');
    if (LANG !== lang) { try { setLang(lang); } catch (e) {} }
    if (byId('saleSeller')) SEL_SELLER = byId('saleSeller').value || '';
    if (TABS[ROLE].indexOf(currentTab) < 0) v2SwitchTab('live');
    else v2SwitchTab(currentTab);
    paint();
    fetchOwnerHash().then(function (h) {
      if (h && lsGet('ds_owner_ok') && lsGet('ds_owner_ok') !== h && ROLE === 'owner') setRole('staff', true);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  /* 시험용 손잡이 (역할 전환은 넣지 않는다) */
  window.__ds2 = {
    role: function () { return ROLE; },
    kr: function (s) { return krDraft(s); },
    rom: function (s) { return thaiRoman(s); },
    q: function (s) { Q.q = String(s || ''); paintCust(); return filteredGroups().shown.length; },
    open: function () { return { q: Q.q, filter: Q.filter, tab: currentTab }; },
    krMap: function () { return krAll(); }
  };
})();
