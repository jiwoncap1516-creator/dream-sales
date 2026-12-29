/* Dream Sales v34 — editable sales, reversible adjustments and seller statements.
 * Existing sale amounts stay intact. refundAmount is cumulative; canceled is a flag.
 * All writes use the existing local-first Firestore queue. No customer data is code.
 */
(function () {
  'use strict';

  const LABELS = {
    search: ['아이디 · 이름 · 상품번호 검색', 'ค้นหาไอดี · ชื่อ · รหัสสินค้า', 'Search ID · name · item no.'],
    editHint: ['칸을 눌러 수정 · Enter 저장', 'แตะช่องเพื่อแก้ · Enter บันทึก', 'Tap a cell · Enter to save'],
    no: ['번호', 'รหัส', 'No.'], customer: ['손님 · 아이디', 'ลูกค้า · ไอดี', 'Customer · ID'],
    amount: ['금액 (원)', 'ราคา (วอน)', 'Amount (KRW)'], date: ['판매일', 'วันที่ขาย', 'Sale date'],
    seller: ['셀러', 'ผู้ขาย', 'Seller'], memo: ['메모', 'บันทึก', 'Note'],
    paid: ['입금완료', 'โอนแล้ว', 'Paid'], unpaid: ['미입금', 'ยังไม่โอน', 'Unpaid'],
    cancel: ['취소 처리', 'ยกเลิกรายการ', 'Cancel sale'], restore: ['취소 복구', 'คืนรายการ', 'Restore sale'],
    canceled: ['취소', 'ยกเลิก', 'Canceled'], refund: ['환불 처리', 'คืนเงิน', 'Refund'],
    refunded: ['환불', 'คืนเงินแล้ว', 'Refunded'], refundTotal: ['기존 환불액', 'ยอดคืนเงินสะสม', 'Refunded amount'],
    refundInput: ['추가 환불할 금액', 'ยอดคืนเงินเพิ่ม', 'Additional refund'],
    remaining: ['환불 가능', 'คืนได้อีก', 'Refund available'], apply: ['적용', 'ยืนยัน', 'Apply'],
    details: ['아이디 · 날짜 · 셀러 · 메모 수정', 'แก้ไอดี · วันที่ · ผู้ขาย · บันทึก', 'Edit IDs · date · seller · note'],
    close: ['닫기', 'ปิด', 'Close'], edit: ['수정', 'แก้ไข', 'Edit'],
    undo: ['↶ 되돌리기', '↶ ย้อนกลับ', '↶ Undo'], more: ['더 보기', 'ดูเพิ่ม', 'Show more'],
    empty: ['검색 결과가 없어요', 'ไม่พบรายการ', 'No matching sales'],
    saved: ['수정했어요 · 합계에 반영됐어요', 'บันทึกแล้ว · ปรับยอดรวมแล้ว', 'Saved · totals updated'],
    undone: ['이전 상태로 되돌렸어요', 'ย้อนกลับแล้ว', 'Previous state restored'],
    conflict: ['다른 기기에서 바뀐 내역입니다. 다시 확인해 주세요.', 'รายการเปลี่ยนจากเครื่องอื่น กรุณาตรวจอีกครั้ง', 'This sale changed on another device. Please check again.'],
    invalid: ['금액과 환불액을 확인해 주세요. 0원부터 입력할 수 있어요.', 'ตรวจราคาและยอดคืนเงิน ใส่ได้ตั้งแต่ 0 วอน', 'Check sale and refund amounts. Zero is allowed.'],
    missing: ['이 내역을 찾지 못했어요. 목록을 다시 열어 주세요.', 'ไม่พบรายการ กรุณาเปิดรายการใหม่', 'Sale not found. Reopen the list.'],
    storage: ['저장 공간이 부족해 저장하지 못했어요. 기존 내역은 유지했습니다.', 'พื้นที่ไม่พอ บันทึกไม่สำเร็จ ข้อมูลเดิมยังอยู่', 'Not enough space to save. Previous data was preserved.'],
    selected: ['선택한 상품', 'สินค้าที่เลือก', 'Selected item'], one: ['1건', '1 รายการ', '1 sale'],
    board: ['셀러 정산 보드', 'ใบสรุปผู้ขาย', 'Seller statement'],
    boardTitle: ['셀러 정산서', 'ใบสรุปค่าคอมผู้ขาย', 'Seller statement'],
    day: ['날짜별', 'รายวัน', 'Day'], range: ['기간별', 'ช่วงวันที่', 'Date range'],
    from: ['시작일', 'ตั้งแต่', 'From'], to: ['종료일', 'ถึง', 'To'],
    rate: ['수수료율', 'อัตราค่าคอม', 'Commission rate'], gross: ['판매 합계', 'ยอดขายก่อนปรับ', 'Gross sales'],
    cancelAmount: ['취소 금액', 'ยอดยกเลิก', 'Canceled sales'], refundAmount: ['환불 금액', 'ยอดคืนเงิน', 'Refunds'],
    net: ['정산 매출', 'ยอดขายสุทธิ', 'Net sales'], payout: ['지급 예정액', 'ยอดจ่าย', 'Payment amount'],
    invalidBoard: ['기간과 수수료율(0~100%)을 확인해 주세요.', 'ตรวจช่วงวันที่และค่าคอม (0–100%)', 'Check the dates and commission rate (0–100%).'],
    boardMemo: ['정산서 메모', 'บันทึกใบสรุป', 'Statement note'],
    receipt: ['입금 확인자료', 'หลักฐานโอนเงิน', 'Payment receipt'],
    addReceipt: ['계좌 입금 캡처 추가', 'แนบรูปหลักฐานโอนเงิน', 'Attach transfer screenshot'],
    remove: ['삭제', 'ลบ', 'Remove'], saveBoard: ['보드 저장', 'บันทึกใบสรุป', 'Save image'],
    sendBoard: ['셀러에게 보내기', 'ส่งให้ผู้ขาย', 'Share with seller'],
    boardSaved: ['입금 캡처와 정산 내역을 함께 저장했어요.', 'บันทึกใบสรุปพร้อมหลักฐานแล้ว', 'Statement and receipt saved together.'],
    attachSaved: ['이 기간의 입금 캡처를 저장했어요.', 'บันทึกหลักฐานของช่วงนี้แล้ว', 'Receipt saved for this period.'],
    attachFail: ['이미지를 읽지 못했어요. 다른 이미지로 다시 선택해 주세요.', 'อ่านรูปไม่ได้ กรุณาเลือกรูปใหม่', 'Could not read the image. Please choose another.'],
    shareFallback: ['저장한 보드 이미지를 셀러 대화방에 첨부해 주세요.', 'แนบภาพที่บันทึกในแชตผู้ขาย', 'Attach the saved image to the seller conversation.'],
    saveFail: ['이미지를 저장하지 못했어요. 다시 시도해 주세요.', 'บันทึกรูปไม่สำเร็จ กรุณาลองใหม่', 'Could not save the image. Please try again.'],
    daily: ['날짜별 매출', 'ยอดขายรายวัน', 'Daily sales'],
    unnamed: ['이름 없음', 'ไม่มีชื่อ', 'No name'], all: ['전체', 'ทั้งหมด', 'All'],
    copied: ['정산 내역 복사', 'คัดลอกใบสรุป', 'Copy statement']
  };
  function tx(key) { const a = LABELS[key]; return a ? a[LANG === 'th' ? 1 : LANG === 'en' ? 2 : 0] : key; }
  function html(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
  function money(value) { return Math.round(Number(value) || 0).toLocaleString('ko-KR'); }
  function owner() { return document.documentElement.classList.contains('role-owner'); }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function validDate(value) { return /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(Date.parse(value + 'T12:00:00Z')) && new Date(value + 'T12:00:00Z').toISOString().slice(0, 10) === value; }
  function literalAmount(value) {
    const text = String(value == null ? '' : value).trim();
    if (!/^\d+(?:,\d{3})*$/.test(text) && !/^\d+$/.test(text)) return NaN;
    const amount = Number(text.replace(/,/g, ''));
    return Number.isSafeInteger(amount) && amount >= 0 && amount <= 999999999 ? amount : NaN;
  }
  const undoStack = [];
  const editor = { context: '', query: '', selected: '', refund: false, limit: 60, fixedIds: null };
  let customerDialog = null;
  let boardDialog = null;
  let boardState = null;
  let renderTimer = 0;
  let noticeTimer = 0;

  /* Live rows take precedence over archived copies, as in revAllSales(). */
  function index(includeKeep) {
    const result = new Map();
    getDaylogIndex().slice().reverse().forEach(day => {
      const rec = getDaylog(day);
      (rec && rec.sales || []).forEach(row => { if (row && row.id) result.set(row.id, Object.assign({}, row, { date: row.date || day })); });
    });
    getSales(true, true).forEach(row => result.set(row.id, Object.assign({}, row, { date: row.date || todayStr() })));   /* v48 — 매출 보드는 전체 날짜 */
    if (includeKeep) Object.values(getKeep()).forEach(group => (group.items || []).forEach(item => {
      if (item && item.saleId && !result.has(item.saleId)) result.set(item.saleId, Object.assign({}, item, { id: item.saleId }));
    }));
    return result;
  }

  /* v41 — localStorage 5MB 가 꽉 차(QuotaExceededError)도 수정이 실패·롤백되지 않게:
   *   ① 전역 lsSetRaw (v36 안전 정리 → 재시도) 로 저장
   *   ② 그래도 안 되면 메모리 사본(STORE_GC.hydrated) — getJSON/lsGet 이 먼저 읽는다
   *   ③ 어느 쪽이든 성공으로 보고 Firestore(cloudPush) 로 새 값을 바로 올린다
   * 이전에는 localStorage.setItem 이 던지면 통째로 되돌리고 '저장 공간이 부족해…'를 띄워
   * 셀러 변경이 드림으로 롤백됐다(2026-12-22 지원님 캡처 83번 줄). */
  function safeSet(key, raw) {
    if (raw == null) {
      try { localStorage.removeItem(key); } catch (_) {}
      if (typeof STORE_GC !== 'undefined' && STORE_GC) {
        if (STORE_GC.hydrated) delete STORE_GC.hydrated[key];
        if (STORE_GC.pruned) delete STORE_GC.pruned[key];
      }
      return true;
    }
    if (typeof lsSetRaw === 'function') {
      if (lsSetRaw(key, raw)) return true;
    } else {
      try { localStorage.setItem(key, raw); return true; } catch (_) {}
    }
    if (typeof STORE_GC !== 'undefined' && STORE_GC && STORE_GC.hydrated) {
      STORE_GC.hydrated[key] = raw;
      return true;
    }
    return false;
  }

  /* 한 번의 묶음 쓰기 — 로컬(안전 정리·메모리 사본) 성공 뒤 Firestore 로 밀어 올린다. */
  function writeBatch(values) {
    const failed = [];
    values.forEach((raw, key) => { if (!safeSet(key, raw)) failed.push(key); });
    if (failed.length) throw new Error('storage');
    values.forEach((raw, key) => { try { cloudPush(key, raw); } catch (_) {} });
  }

  function writeRecord(previous, next) {
    const writes = new Map();
    const live = getJSON(K.salePrefix + previous.id, null);
    if (live) writes.set(K.salePrefix + previous.id, JSON.stringify(next));
    const days = getDaylogIndex();
    let archived = false;
    days.forEach(day => {
      const rec = getDaylog(day);
      if (!rec || !rec.sales.some(row => row.id === previous.id)) return;
      archived = true;
      rec.sales = next.date === previous.date
        ? rec.sales.map(row => row.id === previous.id ? clone(next) : row)
        : rec.sales.filter(row => row.id !== previous.id);
      rec.savedAt = next.editedAt;
      writes.set(K.daylogPrefix + day, JSON.stringify(rec));
    });
    if (live && !archived && next.date !== todayStr()) {
      const rec = getDaylog(next.date) || { date: next.date, sales: [], memos: {} };
      rec.sales = rec.sales.filter(row => row.id !== next.id).concat(clone(next));
      rec.savedAt = next.editedAt;
      writes.set(K.daylogPrefix + next.date, JSON.stringify(rec));
      if (!days.includes(next.date)) writes.set(K.daylogIdx, JSON.stringify(days.concat(next.date).sort().reverse()));
    }
    if (archived && next.date !== previous.date) {
      const key = K.daylogPrefix + next.date;
      const rec = writes.has(key) ? JSON.parse(writes.get(key)) : (getDaylog(next.date) || { date: next.date, sales: [], memos: {} });
      rec.sales = rec.sales.filter(row => row.id !== previous.id).concat(clone(next));
      rec.savedAt = next.editedAt;
      writes.set(key, JSON.stringify(rec));
      if (!days.includes(next.date)) writes.set(K.daylogIdx, JSON.stringify(days.concat(next.date).sort().reverse()));
    }
    const keep = getKeep();
    let hadKeep = false;
    Object.keys(keep).forEach(key => {
      const group = keep[key];
      const items = group.items || [];
      if (items.some(item => item.saleId === next.id)) hadKeep = true;
      group.items = items.filter(item => item.saleId !== next.id);
      if (!group.items.length) delete keep[key];
    });
    /* Older carry-over items may exist only in keep. Retain their audit row
     * after cancellation/refund; active customer views filter it separately. */
    const keepOnly = hadKeep && !live && !archived;
    if (keepOnly || ((live || hadKeep) && !next.canceled && !next.packed && (next.amount === 0 || saleValue(next) > 0))) {
      const key = fbKeyOf(next);
      const group = keep[key] || { tt: next.tt || '', fb: next.fb || '', items: [] };
      group.items.push(keepItemOf(next)); group.updatedAt = next.editedAt; keep[key] = group;
    }
    if (hadKeep || live) writes.set(K.keep, JSON.stringify(keep));
    if (!live && !archived && !hadKeep) throw new Error('missing');

    /* Rebuild affected saved classification rows from their sale IDs, so corrected
     * names, amounts and refunds also reach the saved classification/A4 views. */
    const all = index(false); all.set(next.id, next);
    clsIdx().forEach(token => {
      const parsed = clsTokParse(token);
      if (!parsed) return;
      const rec = getClsRound(parsed.date, parsed.round);
      if (!rec || !(rec.ids || []).includes(next.id)) return;
      const source = (rec.ids || []).map(id => all.get(id)).filter(row => row && !row.canceled && row.date === rec.date);
      rec.customers = clsRowsFromSales(source);
      rec.totals = clsTotals(rec.customers);
      rec.editedAt = next.editedAt;
      writes.set(K.clsDayPrefix + rec.date + '_r' + rec.round, JSON.stringify(rec));
    });
    writeBatch(writes);
    revCache = null;
    if (archiveRec) archiveRec = getDaylog(archiveRec.date) || archiveRec;
  }

  /* v41 — 여러 판매 줄의 셀러를 한 번에 바꾼다 (행 시트의 #N번부터 끝까지 · 이 1줄만 · 시트의 이 날짜 전체 · ↩️ 복구).
   * writeRecord 와 같은 규칙(판매 줄 · 마감기록 · keep · 분류표)을 쓰되 로컬 저장은 한 번의 writeBatch,
   * 클라우드 밀어 올리기도 한 번에 한다. changes: [{ id, seller }] — seller 는 's1'/'s3'… 또는 '' (예전 값 복원) */
  function changeSellers(changes) {
    const list = Array.isArray(changes) ? changes.filter(c => c && c.id) : [];
    if (!list.length) return 0;
    const all = index(true);
    const sellers = getSellers();
    const plans = [];
    const seen = new Set();
    list.forEach(c => {
      if (seen.has(c.id)) return;
      seen.add(c.id);
      const prev = all.get(c.id);
      if (!prev) return;
      const next = clone(prev);
      const seller = c.seller == null ? '' : String(c.seller);
      next.seller = seller;
      next.sellerName = sellers[(seller || 's1') + 'Name'] || seller;
      next.editedAt = new Date().toISOString();
      plans.push({ prev, next });
    });
    if (!plans.length) return 0;

    const writes = new Map();
    const days = getDaylogIndex();
    const dayRecs = {}, idDay = {};
    days.forEach(day => {
      const rec = getDaylog(day);
      if (!rec) return;
      dayRecs[day] = rec;
      (rec.sales || []).forEach(row => { if (row && row.id) idDay[row.id] = day; });
    });
    const dayIdx = days.slice();
    const keep = getKeep();
    let keepChanged = false;
    plans.forEach(({ prev, next }) => {
      const live = getJSON(K.salePrefix + prev.id, null);
      let archived = false;
      if (live) writes.set(K.salePrefix + prev.id, JSON.stringify(next));
      const day = idDay[prev.id];
      if (day && dayRecs[day]) {
        archived = true;
        const rec = dayRecs[day];
        rec.sales = (rec.sales || []).map(row => row && row.id === prev.id ? clone(next) : row);
        rec.savedAt = next.editedAt;
        writes.set(K.daylogPrefix + day, JSON.stringify(rec));
      }
      /* 지난 날짜의 진행 중 판매 줄(live, 마감기록 없음)은 마감기록에도 반영 (writeRecord 와 같은 규칙) */
      if (live && !archived && next.date !== todayStr()) {
        const key = K.daylogPrefix + next.date;
        const rec = dayRecs[next.date] || getDaylog(next.date) || { date: next.date, sales: [], memos: {} };
        dayRecs[next.date] = rec; idDay[next.id] = next.date;
        rec.sales = (rec.sales || []).filter(row => row.id !== next.id).concat(clone(next));
        rec.savedAt = next.editedAt;
        writes.set(key, JSON.stringify(rec));
        if (!dayIdx.includes(next.date)) {
          dayIdx.push(next.date); dayIdx.sort().reverse();
          writes.set(K.daylogIdx, JSON.stringify(dayIdx));
        }
      }
      /* 📦 keep 장부 — writeRecord 와 같은 규칙: 옛 줄을 빼고 새 셀러로 다시 넣는다 */
      let hadKeep = false;
      Object.keys(keep).forEach(key => {
        const group = keep[key];
        if (!group || !Array.isArray(group.items)) return;
        if (group.items.some(item => item && item.saleId === next.id)) hadKeep = true;
        group.items = group.items.filter(item => !item || item.saleId !== next.id);
        if (!group.items.length) delete keep[key];
      });
      const keepOnly = hadKeep && !live && !archived;
      if (keepOnly || ((live || hadKeep) && !next.canceled && !next.packed && (next.amount === 0 || saleValue(next) > 0))) {
        const key = fbKeyOf(next);
        const group = keep[key] || { tt: next.tt || '', fb: next.fb || '', items: [] };
        group.items.push(keepItemOf(next)); group.updatedAt = next.editedAt; keep[key] = group;
      }
      if (hadKeep || live) keepChanged = true;
    });
    if (keepChanged) writes.set(K.keep, JSON.stringify(keep));

    /* 분류표 저장본 중 이 줄들을 담은 회차는 합계·상태를 다시 계산 (셀러는 분류표에 안 들어감) */
    const updated = index(false);
    plans.forEach(({ next }) => updated.set(next.id, next));
    clsIdx().forEach(token => {
      const parsed = clsTokParse(token);
      if (!parsed) return;
      const rec = getClsRound(parsed.date, parsed.round);
      if (!rec || !(rec.ids || []).some(id => seen.has(id))) return;
      const source = (rec.ids || []).map(id => updated.get(id)).filter(row => row && !row.canceled && row.date === rec.date);
      rec.customers = clsRowsFromSales(source);
      rec.totals = clsTotals(rec.customers);
      rec.editedAt = new Date().toISOString();
      writes.set(K.clsDayPrefix + rec.date + '_r' + rec.round, JSON.stringify(rec));
    });

    writeBatch(writes);
    revCache = null;
    if (archiveRec) archiveRec = getDaylog(archiveRec.date) || archiveRec;
    return plans.filter(p => (p.prev.seller || 's1') !== (p.next.seller || 's1')).length;
  }

  function saveRecord(id, patch, options) {
    options = options || {};
    const previous = index(true).get(id);
    if (!previous) { notify(tx('missing')); return false; }
    if (options.expected && Object.keys(options.expected).some(key => previous[key] !== options.expected[key])) {
      notify(tx('conflict')); return false;
    }
    const allowed = ['no', 'tt', 'fb', 'amount', 'seller', 'date', 'memo', 'refundAmount', 'paid', 'canceled'];
    const next = clone(previous);
    Object.keys(patch).forEach(key => { if (allowed.includes(key)) next[key] = patch[key]; });
    next.amount = next.amount == null ? 0 : Number(next.amount);
    next.refundAmount = next.refundAmount == null ? 0 : Number(next.refundAmount);
    if (!Number.isSafeInteger(next.amount) || next.amount < 0 || next.amount > 999999999 ||
        !Number.isSafeInteger(next.refundAmount) || next.refundAmount < 0 || next.refundAmount > next.amount || !validDate(next.date)) {
      notify(tx('invalid')); return false;
    }
    ['no', 'tt', 'fb', 'memo'].forEach(key => { if (next[key] != null) next[key] = String(next[key]).trim().slice(0, key === 'memo' ? 1000 : 160); });
    if (Object.prototype.hasOwnProperty.call(patch, 'seller')) next.sellerName = getSellers()[(next.seller || 's1') + 'Name'] || next.seller;
    next.editedAt = new Date().toISOString();
    if (next.canceled && !previous.canceled) next.canceledAt = next.editedAt;
    if (!next.canceled) delete next.canceledAt;
    if (next.refundAmount !== (Number(previous.refundAmount) || 0)) next.refundedAt = next.editedAt;
    try { writeRecord(previous, next); }
    catch (error) { notify(tx(error.message === 'missing' ? 'missing' : 'storage')); return false; }
    if (!options.undoing) { undoStack.push({ id, before: clone(previous), after: clone(next) }); if (undoStack.length > 30) undoStack.shift(); }
    updateUndo();
    notify(tx('saved'), true);
    return true;
  }

  function undo() {
    const item = undoStack[undoStack.length - 1];
    if (!item) return;
    const current = index(true).get(item.id);
    const fingerprint = row => JSON.stringify([
      row.no || '', row.tt || '', row.fb || '', Number(row.amount) || 0, row.seller || 's1', row.date || '',
      row.memo || '', Number(row.refundAmount) || 0, row.paid || 'unpaid', !!row.canceled
    ]);
    if (!current || fingerprint(current) !== fingerprint(item.after)) { notify(tx('conflict')); return; }
    const patch = {};
    ['no', 'tt', 'fb', 'amount', 'seller', 'date', 'memo', 'refundAmount', 'paid', 'canceled'].forEach(key => {
      patch[key] = item.before[key];
    });
    if (!saveRecord(item.id, patch, { undoing: true })) return;
    undoStack.pop(); updateUndo(); repaint(); notify(tx('undone'));
  }
  function updateUndo() { document.querySelectorAll('[data-se-undo]').forEach(button => { button.disabled = !undoStack.length; button.textContent = tx('undo'); }); }
  function notify(message, canUndo) {
    let box = document.getElementById('seNotice');
    if (!box) { box = document.createElement('div'); box.id = 'seNotice'; box.className = 'se-notice'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    box.textContent = '';
    const text = document.createElement('span'); text.textContent = message; box.appendChild(text);
    if (canUndo && undoStack.length) { const button = document.createElement('button'); button.type = 'button'; button.textContent = tx('undo'); button.addEventListener('click', undo); box.appendChild(button); }
    box.hidden = false; clearTimeout(noticeTimer); noticeTimer = setTimeout(() => { box.hidden = true; }, 6500);
  }
  function repaint() {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(() => {
      renderAll();
      if (customerDialog && !customerDialog.hidden) renderCustomer();
      if (boardState && boardDialog && !boardDialog.hidden) paintBoard();
      updateUndo();
    }, 0);
  }

  function editorRows(context) {
    const needle = editor.query.trim().toLocaleLowerCase();
    return Array.from(index(!!context.ids).values()).filter(row => {
      if (context.ids) { if (!context.ids.includes(row.id)) return false; }
      else if (row.date < context.from || row.date > context.to || (context.seller !== 'all' && (row.seller || 's1') !== context.seller)) return false;
      return !needle || [row.no, row.tt, row.fb, row.memo].join(' ').toLocaleLowerCase().includes(needle);
    }).sort((a, b) => a.date.localeCompare(b.date) || String(a.no || '').localeCompare(String(b.no || ''), 'en', { numeric: true }));
  }
  function fieldInput(row, field, cls, label) {
    const value = field === 'amount' ? money(row.amount) : String(row[field] || '');
    return '<input class="se-cell ' + (cls || '') + '" data-se-field="' + field + '" data-se-id="' + html(row.id) + '" aria-label="' + html((row.no || '') + ' ' + label) + '" value="' + html(value) + '"' + (field === 'no' || field === 'amount' ? ' inputmode="numeric"' : '') + ' autocomplete="off">';
  }
  function rowMarkup(row) {
    const badge = row.canceled ? '<span class="se-badge canceled">' + tx('canceled') + '</span>' : row.refundAmount ? '<span class="se-badge refunded">' + tx('refunded') + ' ' + money(row.refundAmount) + '</span>' : '';
    return '<tr data-se-row="' + html(row.id) + '" class="' + (row.canceled ? 'se-canceled ' : '') + (row.id === editor.selected ? 'se-selected' : '') + '">' +
      '<td>' + fieldInput(row, 'no', 'se-number', tx('no')) + '</td><td>' + fieldInput(row, 'fb', '', 'Facebook') +
      fieldInput(row, 'tt', 'se-tt' + (row.tt ? '' : ' se-empty-tt'), 'TikTok') + badge + '</td><td>' + fieldInput(row, 'amount', 'se-money', tx('amount')) + '</td></tr>';
  }
  function detailMarkup(row) {
    const optionList = getSellerList(getSellers());
    if (!optionList.some(seller => seller.id === row.seller)) optionList.push({ id: row.seller || 's1', name: sellerName(row, getSellers()) });
    const fields = ['tt', 'fb', 'date', 'seller', 'refundAmount', 'memo'].map(field => {
      const label = ({ tt: 'TikTok ID', fb: 'Facebook ID', date: tx('date'), seller: tx('seller'), refundAmount: tx('refundTotal'), memo: tx('memo') })[field];
      let input;
      if (field === 'seller') input = '<select data-se-field="seller" data-se-id="' + html(row.id) + '" aria-label="' + label + '">' + optionList.map(seller => '<option value="' + html(seller.id) + '"' + (seller.id === (row.seller || 's1') ? ' selected' : '') + '>' + html(seller.name) + '</option>').join('') + '</select>';
      else input = '<input type="' + (field === 'date' ? 'date' : 'text') + '" data-se-field="' + field + '" data-se-id="' + html(row.id) + '" aria-label="' + label + '" value="' + html(row[field] == null ? (field === 'refundAmount' ? 0 : '') : row[field]) + '"' + (field === 'refundAmount' ? ' inputmode="numeric"' : '') + '>';
      return '<label>' + label + input + '</label>';
    }).join('');
    const refund = editor.refund ? '<div class="se-refund-form"><label>' + tx('refundInput') + ' · ' + tx('remaining') + ' ' + money(Math.max(0, row.amount - (row.refundAmount || 0))) + '</label><input data-se-refund-input inputmode="numeric" aria-label="' + tx('refundInput') + '" value="' + Math.max(0, row.amount - (row.refundAmount || 0)) + '"><button type="button" data-se-action="refundApply">' + tx('apply') + '</button><button type="button" data-se-action="refundClose">' + tx('close') + '</button></div>' : '';
    return '<tr data-se-detail><td colspan="3"><div class="se-detail"><div class="se-detail-head"><span>' + tx('selected') + ' ' + html(row.no || '-') + ' · ' + tx('one') + '</span><button type="button" data-se-action="close">' + tx('close') + '</button></div><div class="se-actions">' +
      '<button type="button" data-se-action="paid" class="' + (row.paid === 'paid' ? 'is-paid' : '') + '">' + tx('paid') + '</button><button type="button" data-se-action="unpaid" class="' + (row.paid !== 'paid' ? 'is-unpaid' : '') + '">' + tx('unpaid') + '</button>' +
      '<button type="button" data-se-action="cancel" class="se-danger">' + tx(row.canceled ? 'restore' : 'cancel') + '</button><button type="button" data-se-action="refund" class="se-danger"' + (row.canceled ? ' disabled' : '') + '>' + tx('refund') + '</button></div>' + refund +
      '<details><summary>' + tx('details') + '</summary><div class="se-fields">' + fields + '</div></details></div></td></tr>';
  }

  function renderEditor(host, context) {
    const signature = JSON.stringify([context.from, context.to, context.seller, context.ids]);
    if (editor.context !== signature) { editor.context = signature; editor.query = ''; editor.selected = ''; editor.refund = false; editor.limit = 60; }
    const rows = editorRows(context);
    host.className = 'se-editor';
    host.innerHTML = '<div class="se-search"><span aria-hidden="true">⌕</span><input type="search" data-se-search placeholder="' + tx('search') + '" aria-label="' + tx('search') + '" value="' + html(editor.query) + '" autocomplete="off"><button type="button" data-se-clear aria-label="' + tx('close') + '"' + (editor.query ? '' : ' hidden') + '>×</button></div>' +
      '<div class="se-caption"><span>' + rows.length + ' ' + html(t('unit_row')) + '</span><span>' + tx('editHint') + '</span></div>' +
      '<table class="se-table"><colgroup><col class="se-col-no"><col><col class="se-col-money"></colgroup><thead><tr><th>' + tx('no') + '</th><th>' + tx('customer') + '</th><th>' + tx('amount') + '</th></tr></thead><tbody>' + rows.slice(0, editor.limit).map(rowMarkup).join('') + (rows.length ? '' : '<tr><td colspan="3" class="se-empty">' + tx('empty') + '</td></tr>') + '</tbody></table>' +
      (rows.length > editor.limit ? '<button type="button" data-se-more class="se-more">' + tx('more') + ' (' + (rows.length - editor.limit) + ')</button>' : '');
    if (editor.selected) insertDetail(host);
    const searchInput = host.querySelector('[data-se-search]');
    let composing = false;
    function search(event) {
      if (composing || event.isComposing) return;
      editor.query = event.target.value; editor.limit = 60; editor.refund = false;
      editor.selected = editor.query.trim() ? (editorRows(context)[0] || {}).id || '' : '';
      const start = event.target.selectionStart;
      renderEditor(host, context);
      const input = host.querySelector('[data-se-search]'); input.focus();
      try { input.setSelectionRange(start, start); } catch (_) {}
    }
    searchInput.addEventListener('compositionstart', () => { composing = true; });
    searchInput.addEventListener('compositionend', event => { composing = false; search(event); });
    searchInput.addEventListener('input', search);
    host.querySelector('[data-se-clear]').addEventListener('click', () => { editor.query = ''; editor.selected = ''; renderEditor(host, context); host.querySelector('[data-se-search]').focus(); });
    const more = host.querySelector('[data-se-more]');
    if (more) more.addEventListener('click', () => { editor.limit += 100; renderEditor(host, context); });
    if (host._seFocusHandler) host.removeEventListener('focusin', host._seFocusHandler);
    host._seFocusHandler = event => {
      const input = event.target.closest('[data-se-field]');
      if (!input) return;
      const row = index(true).get(input.dataset.seId);
      if (!row) return;
      input._seBefore = row[input.dataset.seField];
      if (input.closest('[data-se-row]') && editor.selected !== row.id) { editor.selected = row.id; editor.refund = false; insertDetail(host); }
      if (input.dataset.seField === 'amount') { input.value = String(row.amount); input.select(); }
    };
    host.addEventListener('focusin', host._seFocusHandler);
    host.onchange = event => { if (event.target.matches('[data-se-field]')) commitInput(event.target); };
    host.onkeydown = event => {
      const input = event.target;
      if (!input.matches('[data-se-field]')) return;
      if (event.isComposing) return;
      if (event.key === 'Enter') { event.preventDefault(); input.blur(); }
      if (event.key === 'Escape') {
        const row = index(true).get(input.dataset.seId);
        input.value = row ? (row[input.dataset.seField] == null ? '' : row[input.dataset.seField]) : input.value;
        input.blur();
      }
    };
    host.onclick = event => { const button = event.target.closest('[data-se-action]'); if (button) perform(button.dataset.seAction, host); };
  }
  function insertDetail(host) {
    const row = index(true).get(editor.selected);
    host.querySelector('[data-se-detail]')?.remove();
    host.querySelectorAll('[data-se-row]').forEach(tr => tr.classList.toggle('se-selected', tr.dataset.seRow === editor.selected));
    const tr = Array.from(host.querySelectorAll('[data-se-row]')).find(element => element.dataset.seRow === editor.selected);
    if (row && tr) tr.insertAdjacentHTML('afterend', detailMarkup(row));
  }
  function commitInput(input) {
    const row = index(true).get(input.dataset.seId);
    if (!row) return;
    const key = input.dataset.seField;
    let value = input.value.trim();
    if (key === 'amount' || key === 'refundAmount') value = literalAmount(value);
    if (value === row[key] || (value === '' && row[key] == null)) { if (key === 'amount') input.value = money(row.amount); return; }
    const expected = {};
    if (Object.prototype.hasOwnProperty.call(input, '_seBefore')) expected[key] = input._seBefore;
    if (!Number.isNaN(value) && saveRecord(row.id, { [key]: value }, { expected })) repaint();
    else { input.value = row[key] == null ? '' : row[key]; if (Number.isNaN(value)) notify(tx('invalid')); }
  }
  function perform(action, host) {
    const row = index(true).get(editor.selected);
    if (!row) return;
    if (action === 'close') { editor.selected = ''; editor.refund = false; host.querySelector('[data-se-detail]')?.remove(); host.querySelectorAll('.se-selected').forEach(tr => tr.classList.remove('se-selected')); return; }
    if (action === 'refund' || action === 'refundClose') { editor.refund = action === 'refund'; insertDetail(host); return; }
    let patch;
    if (action === 'refundApply') {
      const amount = literalAmount(host.querySelector('[data-se-refund-input]').value);
      if (!Number.isFinite(amount) || amount <= 0 || row.canceled || amount > row.amount - (row.refundAmount || 0)) { notify(tx('invalid')); return; }
      patch = { refundAmount: (row.refundAmount || 0) + amount }; editor.refund = false;
    } else if (action === 'cancel') patch = { canceled: !row.canceled };
    else patch = { paid: action === 'paid' ? 'paid' : 'unpaid' };
    if (saveRecord(row.id, patch)) repaint();
  }

  function renderRevenue(box, context) {
    footer();
    box.querySelectorAll('.rv-d-tbl,.rv-d-tcap,.rv-d-empty').forEach(element => element.remove());
    let host = box.querySelector('.se-editor');
    if (!host) { host = document.createElement('div'); const sub = box.querySelector('.rv-d-sub'); if (sub) sub.after(host); else box.appendChild(host); }
    renderEditor(host, context);
  }
  function isEditing(box) { return !!box && box.contains(document.activeElement) && document.activeElement.matches('[data-se-field],[data-se-refund-input],[data-se-search]'); }

  function makeDialog(id, title) {
    const overlay = document.createElement('div'); overlay.id = id; overlay.className = 'se-overlay'; overlay.hidden = true;
    overlay.innerHTML = '<section class="se-dialog" role="dialog" aria-modal="true" aria-label="' + html(title) + '"><header><strong>' + html(title) + '</strong><button type="button" data-se-dialog-close>' + tx('close') + '</button></header><div class="se-dialog-body"></div></section>';
    const close = () => { overlay.hidden = true; if (id === 'seBoardDialog') boardState = null; };
    overlay.querySelector('[data-se-dialog-close]').addEventListener('click', close);
    overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
    overlay.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !event.target.matches('input,textarea,select')) close();
      if (event.key === 'Tab') {
        const controls = Array.from(overlay.querySelectorAll('button,input,select,textarea,summary')).filter(element => !element.disabled && element.getClientRects().length);
        if (!controls.length) return;
        if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls[controls.length - 1].focus(); }
        else if (!event.shiftKey && document.activeElement === controls[controls.length - 1]) { event.preventDefault(); controls[0].focus(); }
      }
    });
    document.body.appendChild(overlay); return overlay;
  }
  function openCustomer(ids) {
    if (!customerDialog) customerDialog = makeDialog('seCustomerDialog', tx('edit'));
    editor.fixedIds = ids.slice(); editor.context = ''; customerDialog.hidden = false; renderCustomer();
    customerDialog.querySelector('[data-se-dialog-close]').focus();
  }
  function renderCustomer() { renderEditor(customerDialog.querySelector('.se-dialog-body'), { ids: editor.fixedIds }); }

  function boardKey() { return 'sb_payboard_' + boardState.seller + '_' + boardState.from + '_' + boardState.to; }
  function boardData() {
    const s = boardState;
    const list = Array.from(index(false).values()).filter(row => (row.seller || 's1') === s.seller && row.date >= s.from && row.date <= s.to);
    const gross = list.reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const canceled = list.filter(row => row.canceled).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const refunded = list.filter(row => !row.canceled).reduce((sum, row) => sum + Math.min(Number(row.amount) || 0, Math.max(0, Number(row.refundAmount) || 0)), 0);
    const net = gross - canceled - refunded;
    const days = {};
    list.forEach(row => { days[row.date] = (days[row.date] || 0) + saleValue(row); });
    return { seller: getSellers()[s.seller + 'Name'] || s.seller, from: s.from, to: s.to, rate: s.rate, gross, canceled, refunded, net, payout: Math.round(net * s.rate / 100), days, memo: s.memo || '', image: s.image || '', valid: validDate(s.from) && validDate(s.to) && s.from <= s.to && Number.isFinite(s.rate) && s.rate >= 0 && s.rate <= 100 };
  }
  function periodLabel(data) { return data.from === data.to ? data.from.replace(/-/g, '.') : data.from.replace(/-/g, '.') + ' – ' + data.to.replace(/-/g, '.'); }
  function loadBoardAttachment() {
    const saved = getJSON(boardKey(), null);
    boardState.memo = saved && saved.memo || '';
    boardState.image = saved && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(saved.image || '') ? saved.image : '';
  }
  function saveBoardAttachment(extra) {
    const data = boardData();
    const record = Object.assign({ seller: boardState.seller, from: data.from, to: data.to, memo: data.memo, image: data.image, updatedAt: new Date().toISOString() }, extra || {});
    const raw = JSON.stringify(record);
    if (raw.length > 550000) throw new Error('storage');
    writeBatch(new Map([[boardKey(), raw]]));
  }
  function openBoard(options) {
    if (!owner()) return;
    const sellers = getSellerList(getSellers());
    if (!sellers.length) return;
    options = options || {};
    const seller = options.seller && options.seller !== 'all' ? options.seller : sellers[0].id;
    const from = validDate(options.from || '') ? options.from : todayStr();
    const to = validDate(options.to || '') ? options.to : from;
    const rawRate = Number(localStorage.getItem('sb_fee_' + seller) || 0);
    boardState = { seller, from, to, mode: from === to ? 'day' : 'range', rate: Math.max(0, Math.min(100, isFinite(rawRate) ? rawRate : 0)), memo: '', image: '', busy: false };
    loadBoardAttachment();
    if (!boardDialog) boardDialog = makeDialog('seBoardDialog', tx('board'));
    boardDialog.hidden = false; buildBoard(); boardDialog.querySelector('[data-se-dialog-close]').focus();
  }
  function buildBoard() {
    const s = boardState, body = boardDialog.querySelector('.se-dialog-body');
    const sellers = getSellerList(getSellers());
    if (!sellers.some(seller => seller.id === s.seller)) sellers.push({ id: s.seller, name: getSellers()[s.seller + 'Name'] || s.seller });
    body.innerHTML = '<div class="se-board-controls"><div class="se-board-top"><label>' + tx('seller') + '<select data-pb-seller aria-label="' + tx('seller') + '">' + sellers.map(seller => '<option value="' + html(seller.id) + '"' + (seller.id === s.seller ? ' selected' : '') + '>' + html(seller.name) + '</option>').join('') + '</select></label><div class="se-period-mode"><button type="button" data-pb-mode="day" aria-pressed="' + (s.mode === 'day') + '">' + tx('day') + '</button><button type="button" data-pb-mode="range" aria-pressed="' + (s.mode === 'range') + '">' + tx('range') + '</button></div></div>' +
      '<div class="se-board-dates"><label>' + tx(s.mode === 'day' ? 'date' : 'from') + '<input type="date" data-pb-from aria-label="' + tx('from') + '" value="' + s.from + '"></label>' + (s.mode === 'range' ? '<span>~</span><label>' + tx('to') + '<input type="date" data-pb-to aria-label="' + tx('to') + '" value="' + s.to + '"></label>' : '') + '</div><label class="se-rate-label">' + tx('rate') + '<span><input type="number" min="0" max="100" step="0.1" data-pb-rate aria-label="' + tx('rate') + '" value="' + s.rate + '"> %</span></label><div data-pb-error class="se-error" role="alert" hidden></div></div>' +
      '<div data-pb-paper class="se-pay-paper"></div><div class="se-share-actions"><button type="button" data-pb-save>' + tx('saveBoard') + '</button><button type="button" class="se-primary" data-pb-share>' + tx('sendBoard') + '</button></div>';
    body.querySelector('[data-pb-seller]').addEventListener('change', event => { s.seller = event.target.value; s.rate = Number(localStorage.getItem('sb_fee_' + s.seller) || 0); loadBoardAttachment(); buildBoard(); });
    body.querySelectorAll('[data-pb-mode]').forEach(button => button.addEventListener('click', () => {
      s.mode = button.dataset.pbMode; if (s.mode === 'day') s.to = s.from; loadBoardAttachment(); buildBoard();
    }));
    body.querySelectorAll('[data-pb-from],[data-pb-to]').forEach(input => input.addEventListener('change', () => {
      s.from = body.querySelector('[data-pb-from]').value;
      s.to = s.mode === 'day' ? s.from : body.querySelector('[data-pb-to]').value;
      loadBoardAttachment(); paintBoard();
    }));
    body.querySelector('[data-pb-rate]').addEventListener('input', event => {
      s.rate = event.target.value === '' ? NaN : Number(event.target.value);
      if (Number.isFinite(s.rate) && s.rate >= 0 && s.rate <= 100) {
        try { writeBatch(new Map([['sb_fee_' + s.seller, String(s.rate)]])); } catch (_) { notify(tx('storage')); }
      }
      paintBoard();
    });
    body.querySelector('[data-pb-save]').addEventListener('click', () => exportBoard(false));
    body.querySelector('[data-pb-share]').addEventListener('click', () => exportBoard(true));
    paintBoard();
  }
  function paintBoard() {
    if (!boardState || !boardDialog || boardDialog.hidden) return;
    const data = boardData(), body = boardDialog.querySelector('.se-dialog-body');
    const error = body.querySelector('[data-pb-error]'); error.hidden = data.valid; error.textContent = tx('invalidBoard');
    body.querySelectorAll('[data-pb-save],[data-pb-share]').forEach(button => { button.disabled = !data.valid || boardState.busy; });
    const paper = body.querySelector('[data-pb-paper]');
    if (paper.contains(document.activeElement) && document.activeElement.matches('[data-pb-memo]')) {
      paper.querySelector('[data-pb-amount]').textContent = data.valid ? money(data.payout) : '—'; return;
    }
    const daily = data.from !== data.to && Object.keys(data.days).length > 1
      ? '<details class="se-daily"><summary>' + tx('daily') + '</summary>' + Object.keys(data.days).sort().map(day => '<div><span>' + html(day) + '</span><span>' + money(data.days[day]) + '</span></div>').join('') + '</details>' : '';
    paper.innerHTML = '<div class="se-paper-brand">DREAM STUDIO VINTAGE</div><h2>' + tx('boardTitle') + '</h2><div class="se-paper-person"><strong>' + html(data.seller) + '</strong><span>' + html(periodLabel(data)) + '</span></div>' + daily +
      '<div class="se-paper-lines"><div><span>' + tx('gross') + '</span><strong>' + money(data.gross) + '원</strong></div><div class="se-muted"><span>' + tx('cancelAmount') + '</span><span>' + (data.canceled ? '−' : '') + money(data.canceled) + '원</span></div><div class="se-muted"><span>' + tx('refundAmount') + '</span><span>' + (data.refunded ? '−' : '') + money(data.refunded) + '원</span></div><div class="se-net-line"><span>' + tx('net') + '</span><strong>' + money(data.net) + '원</strong></div><div><span>' + tx('rate') + '</span><strong>' + (data.valid ? data.rate : '—') + '%</strong></div></div>' +
      '<div class="se-payout"><span>' + tx('payout') + '</span><strong><span data-pb-amount>' + (data.valid ? money(data.payout) : '—') + '</span><small>원</small></strong><span>' + money(data.net) + '원 × ' + (data.valid ? data.rate : '—') + '%</span></div>' +
      '<input class="se-board-memo" data-pb-memo aria-label="' + tx('boardMemo') + '" placeholder="' + tx('boardMemo') + '" value="' + html(data.memo) + '" maxlength="1000">' +
      '<div class="se-receipt-head"><strong>' + tx('receipt') + '</strong>' + (data.image ? '<button type="button" data-pb-remove>' + tx('remove') + '</button>' : '') + '</div>' +
      (data.image ? '<img class="se-receipt" data-pb-image src="' + html(data.image) + '" alt="' + tx('receipt') + '">' : '<label class="se-attach">＋ ' + tx('addReceipt') + '<input type="file" accept="image/*" data-pb-file aria-label="' + tx('addReceipt') + '"></label>') +
      '<div class="se-paper-footer">드림스튜디오빈티지' + (TEST ? ' · TEST' : '') + '</div>';
    paper.querySelector('[data-pb-memo]').addEventListener('change', event => {
      boardState.memo = event.target.value;
      try { saveBoardAttachment(); } catch (_) { notify(tx('storage')); }
    });
    const file = paper.querySelector('[data-pb-file]');
    if (file) file.addEventListener('change', async event => {
      const selected = event.target.files && event.target.files[0]; if (!selected) return;
      const expectedKey = boardKey(), expectedState = boardState;
      try {
        const image = await compressReceipt(selected);
        if (boardState !== expectedState || boardKey() !== expectedKey) return;
        const previous = boardState.image; boardState.image = image;
        try { saveBoardAttachment(); } catch (error) { boardState.image = previous; throw error; }
        paintBoard(); notify(tx('attachSaved'));
      } catch (error) { notify(tx(error.message === 'storage' ? 'storage' : 'attachFail')); }
    });
    const remove = paper.querySelector('[data-pb-remove]');
    if (remove) remove.addEventListener('click', () => {
      const previous = boardState.image; boardState.image = '';
      try { saveBoardAttachment(); paintBoard(); } catch (_) { boardState.image = previous; notify(tx('storage')); }
    });
  }

  function loadImage(url) { return new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = url; }); }
  async function compressReceipt(file) {
    if (!file.type.startsWith('image/') || file.size > 25000000) throw new Error('image');
    const url = URL.createObjectURL(file);
    try {
      const image = await loadImage(url);
      const scale = Math.min(1, 1200 / image.naturalWidth, 2400 / image.naturalHeight);
      const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d'); context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height); context.drawImage(image, 0, 0, canvas.width, canvas.height);
      let quality = 0.86, data = canvas.toDataURL('image/jpeg', quality);
      while (data.length > 350000 && quality > 0.35) { quality -= 0.1; data = canvas.toDataURL('image/jpeg', quality); }
      if (data.length > 350000) throw new Error('image');
      return data;
    } finally { URL.revokeObjectURL(url); }
  }
  function canvasLines(context, text, width) {
    const lines = []; let line = '';
    Array.from(String(text || '')).forEach(character => {
      if (character === '\n' || (line && context.measureText(line + character).width > width)) { lines.push(line); line = character === '\n' ? '' : character; }
      else line += character;
    });
    if (line) lines.push(line); return lines;
  }
  async function makeBoardImage(data) {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const image = data.image ? await loadImage(data.image) : null;
    const receiptScale = image ? Math.min(912 / image.naturalWidth, 2400 / image.naturalHeight) : 0;
    const receiptWidth = image ? image.naturalWidth * receiptScale : 0;
    const receiptHeight = image ? image.naturalHeight * receiptScale : 0;
    const canvas = document.createElement('canvas'); canvas.width = 1080;
    let context = canvas.getContext('2d'); context.font = '28px sans-serif';
    const memoLines = canvasLines(context, data.memo, 912);
    context.font = '700 40px sans-serif';
    const nameLines = canvasLines(context, data.seller, 912);
    const dayEntries = data.from !== data.to ? Object.entries(data.days).sort((a, b) => a[0].localeCompare(b[0])) : [];
    canvas.height = 1260 + nameLines.length * 45 + memoLines.length * 40 + dayEntries.length * 42 + (image ? receiptHeight + 140 : 0);
    if (canvas.height > 16000) throw new Error('image');
    context = canvas.getContext('2d'); context.fillStyle = '#fffdf8'; context.fillRect(0, 0, canvas.width, canvas.height); context.fillStyle = '#096d46'; context.fillRect(0, 0, canvas.width, 12);
    const text = (value, x, y, size, color, weight) => { context.font = (weight || 500) + ' ' + size + 'px sans-serif'; context.fillStyle = color || '#25261e'; context.textAlign = 'left'; context.fillText(String(value), x, y); };
    text('DREAM STUDIO VINTAGE', 84, 100, 25, '#096d46', 700); text(tx('boardTitle'), 84, 195, 56, null, 800);
    let y = 282;
    nameLines.forEach(line => { text(line, 84, y, 40, null, 700); y += 48; });
    text(periodLabel(data), 84, y + 10, 29, '#7b7968'); y += 65;
    if (dayEntries.length > 1) {
      text(tx('daily'), 84, y, 28, '#7b7968'); y += 45;
      dayEntries.forEach(([day, value]) => { text(day, 84, y, 26, '#7b7968'); context.textAlign = 'right'; context.fillText(money(value) + '원', 996, y); y += 42; }); y += 15;
    }
    context.fillStyle = '#e4e2d5'; context.fillRect(84, y, 912, 2); y += 62;
    [[tx('gross'), data.gross], [tx('cancelAmount'), -data.canceled], [tx('refundAmount'), -data.refunded], [tx('net'), data.net], [tx('rate'), data.rate + '%']].forEach(([label, value]) => {
      text(label, 84, y, 33); context.font = '700 35px sans-serif'; context.textAlign = 'right'; context.fillText(typeof value === 'number' ? money(value) + '원' : value, 996, y); y += 66;
    });
    y += 8; context.fillStyle = '#e6f3eb'; context.fillRect(84, y, 912, 230); text(tx('payout'), 114, y + 55, 31, '#096d46', 650);
    context.font = '800 78px sans-serif'; context.fillStyle = '#096d46'; context.textAlign = 'right'; context.fillText(money(data.payout) + '원', 963, y + 146); context.font = '27px sans-serif'; context.fillText(money(data.net) + '원 × ' + data.rate + '%', 963, y + 196); y += 291;
    memoLines.forEach(line => { text(line, 84, y, 28, '#7b7968'); y += 40; });
    if (image) { y += 35; text(tx('receipt'), 84, y, 31, null, 650); y += 35; context.drawImage(image, 84 + (912 - receiptWidth) / 2, y, receiptWidth, receiptHeight); }
    text('드림스튜디오빈티지' + (TEST ? ' · TEST' : ''), 84, canvas.height - 45, 23, '#7b7968');
    return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('image')), 'image/png'));
  }
  async function exportBoard(share) {
    if (!boardState || boardState.busy || !owner()) return;
    const data = boardData(); if (!data.valid) { notify(tx('invalidBoard')); return; }
    const originalState = boardState; boardState.busy = true; paintBoard();
    try {
      saveBoardAttachment({ snapshot: { gross: data.gross, canceled: data.canceled, refunded: data.refunded, net: data.net, rate: data.rate, payout: data.payout } });
      const blob = await makeBoardImage(data);
      const filename = 'DREAM_' + originalState.seller + '_' + data.from + '_' + data.to + '.png';
      const file = new File([blob], filename, { type: 'image/png' });
      if (share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: data.seller + ' · ' + tx('boardTitle') }); }
        catch (error) { if (error.name === 'AbortError') return; downloadBlob(blob, filename); notify(tx('shareFallback')); }
      } else { downloadBlob(blob, filename); notify(tx(share ? 'shareFallback' : 'boardSaved')); }
    } catch (error) { notify(tx(error.message === 'storage' ? 'storage' : 'saveFail')); }
    finally { if (boardState === originalState) { boardState.busy = false; paintBoard(); } }
  }

  function footer() {
    if (!owner() && boardDialog) { boardDialog.hidden = true; boardState = null; }
    const bar = document.getElementById('v2BarFix');
    if (!bar) return;
    let button = bar.querySelector('[data-se-undo]');
    if (!button) { button = document.createElement('button'); button.type = 'button'; button.className = 'se-footer-undo'; button.dataset.seUndo = ''; button.addEventListener('click', undo); bar.prepend(button); }
    button.hidden = currentTab !== 'rev' || !owner(); updateUndo();
  }
  window.DreamSalesTools = {
    saveRecord, changeSellers, openBoard, openCustomer, renderRevenue, isEditing, undo, paintFooter: footer,
    cancel(id) { const row = index(true).get(id); if (row && saveRecord(id, { canceled: !row.canceled })) repaint(); },
    refresh: repaint
  };
  const originalRender = window.renderAll;
  window.renderAll = function () { const result = originalRender.apply(this, arguments); footer(); return result; };
  const originalSwitch = window.switchTab;
  window.switchTab = function () { const result = originalSwitch.apply(this, arguments); footer(); return result; };
  document.addEventListener('DOMContentLoaded', footer);
  if (document.readyState !== 'loading') footer();

  if (TEST || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    window.__dsTools = { index, boardData, writeBatch, literalAmount, validDate, makeBoardImage, undoStack, editor, get boardState() { return boardState; } };
  }
})();
