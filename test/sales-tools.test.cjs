const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace(/<script src="\.\/(ds2|sales-tools)\.js"><\/script>/g, (_, name) => '<script>' + fs.readFileSync(path.join(root, name + '.js'), 'utf8').replaceAll('</script', '<\\/script') + '</script>');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function boot(storage) {
  const errors = [], drawCalls = [], downloads = [];
  const console = new VirtualConsole();
  console.on('jsdomError', error => { if (error.type === 'unhandled-exception') errors.push(error.cause || error); });
  const dom = new JSDOM(source, {
    url: 'http://localhost/?test=1', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: console,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: false, addEventListener() {} });
      w.scrollTo = () => {}; w.alert = () => {};
      w.URL.createObjectURL = () => 'blob:receipt-fixture'; w.URL.revokeObjectURL = () => {};
      w.Image = class {
        constructor() { this.naturalWidth = 1000; this.naturalHeight = 600; }
        set src(value) { this._src = value; Promise.resolve().then(() => this.onload && this.onload()); }
      };
      w.HTMLCanvasElement.prototype.getContext = function () {
        return { clearRect() {}, save() {}, restore() {}, beginPath() {}, arc() {}, fill() {}, stroke() {}, translate() {}, rotate() {},
          fillText(value, x, y) { drawCalls.push({ value, x, y }); }, measureText(value) { return { width: Array.from(String(value)).length * 20 }; },
          fillRect() {}, drawImage(...args) { drawCalls.push({ image: true, args }); } };
      };
      w.HTMLCanvasElement.prototype.toBlob = function (callback) { callback(new w.Blob(['PNG fixture'], { type: 'image/png' })); };
      w.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/jpeg;base64,QUJDRA==';
      if (storage) Object.entries(storage).forEach(([key, value]) => w.localStorage.setItem(key, value));
    }
  });
  if (dom.window.document.readyState !== 'complete') await new Promise(resolve => dom.window.addEventListener('load', resolve, { once: true }));
  await delay(15);
  const w = dom.window;
  w.downloadBlob = (blob, filename) => downloads.push({ blob, filename });
  const q = selector => w.document.querySelector(selector);
  const K = w.eval('K');
  const get = id => w.getJSON(K.salePrefix + id, null) || w.__dsTools.index(true).get(id);
  const click = selector => { const element = q(selector); assert.ok(element, selector); element.click(); };
  const fill = async (selector, value, event = 'change') => {
    const element = q(selector); assert.ok(element, selector); element.focus(); element.value = value;
    element.dispatchEvent(new w.Event(event, { bubbles: true })); element.blur(); await delay(10);
  };
  const selectDay = (date, seller = 's1', end = null) => {
    w.document.activeElement?.blur();
    w.__ds2.rvState({ seller, month: date.slice(0, 7), selStart: date, selEnd: end }); w.switchTab('rev');
  };
  const snapshot = () => Object.fromEntries(Array.from({ length: w.localStorage.length }, (_, i) => w.localStorage.key(i)).map(key => [key, w.localStorage.getItem(key)]));
  return { dom, w, K, q, get, click, fill, selectDay, snapshot, errors, drawCalls, downloads, close: () => w.close() };
}
function seed(app, data) {
  const { w, K } = app;
  w.setJSON(K.saleIds, []); w.setJSON(K.keep, {}); w.setJSON(K.daylogIdx, []); w.setJSON(K.clsIdx, []);
  const defaults = { seller: 's1', paid: 'unpaid', tt: 'demo-id', fb: 'Example Customer', date: '2026-12-16', amount: 8000 };
  const rows = (data || [{ id: 'one', no: '1' }, { id: 'two', no: '2', amount: 12000 }]).map(row => Object.assign({}, defaults, row));
  rows.forEach(row => w.setJSON(K.salePrefix + row.id, row));
  w.setJSON(K.saleIds, rows.map(row => row.id)); rows.forEach(row => w.keepAdd(row)); w.renderAll();
  return rows;
}

test('starts the complete app and replaces the Excel footer with the statement entry', async () => {
  const app = await boot();
  try {
    seed(app); app.selectDay('2026-12-16');
    assert.ok(app.q('[data-se-search]'));
    assert.match(app.q('#v2BarMain').textContent, /셀러 정산 보드/);
    assert.equal(app.q('[data-se-undo]').hidden, false);
    app.w.switchTab('live'); assert.equal(app.q('[data-se-undo]').hidden, true);
    assert.deepEqual(app.errors, []);
  } finally { app.close(); }
});

test('edits past sale names, IDs, seller and zero amounts; persists on reload', async () => {
  const app = await boot();
  let snapshot;
  try {
    seed(app); app.selectDay('2026-12-16');
    await app.fill('[data-se-row="one"] [data-se-field="amount"]', '0');
    assert.equal(app.get('one').amount, 0);
    await app.fill('[data-se-row="one"] [data-se-field="fb"]', '');
    assert.equal(app.get('one').fb, '');
    await app.fill('[data-se-row="one"] [data-se-field="tt"]', 'new-demo');
    assert.equal(app.get('one').tt, 'new-demo');
    const detail = app.q('[data-se-detail] details');
    assert.ok(detail, JSON.stringify(app.w.__dsTools.editor) + ' ' + app.q('#rvDetailCard').innerHTML.slice(-1500));
    detail.open = true;
    await app.fill('[data-se-detail] [data-se-field="memo"]', 'Example note');
    await app.fill('[data-se-detail] [data-se-field="seller"]', 's2');
    assert.equal(app.get('one').sellerName, '민님');
    assert.equal(app.get('one').memo, 'Example note');
    assert.equal(app.w.__ds2.rvAmt('2026-12-16', 's1'), 12000);
    snapshot = app.snapshot(); assert.deepEqual(app.errors, []);
  } finally { app.close(); }
  const reload = await boot(snapshot);
  try { assert.equal(reload.get('one').amount, 0); assert.equal(reload.get('one').tt, 'new-demo'); assert.equal(reload.get('one').seller, 's2'); }
  finally { reload.close(); }
});

test('searches either ID and exposes single-sale payment and refund actions', async () => {
  const app = await boot();
  try {
    seed(app); app.selectDay('2026-12-16');
    await app.fill('[data-se-search]', 'demo-id', 'input');
    assert.equal(app.q('[data-se-detail] .se-detail-head span').textContent.includes('1건'), true);
    app.click('[data-se-action="paid"]'); await delay(10);
    assert.equal(app.get('one').paid, 'paid'); assert.equal(app.get('two').paid, 'unpaid');
    app.click('[data-se-action="unpaid"]'); await delay(10);
    assert.equal(app.get('one').paid, 'unpaid');
    assert.equal(app.w.__ds2.rvAmt('2026-12-16', 's1'), 20000);
  } finally { app.close(); }
});

test('partial refund and cancellation preserve gross amounts and adjust all totals', async () => {
  const app = await boot();
  try {
    seed(app); app.selectDay('2026-12-16');
    await app.fill('[data-se-search]', 'Example', 'input');
    app.click('[data-se-action="refund"]');
    await app.fill('[data-se-refund-input]', '3000', 'input');
    app.click('[data-se-action="refundApply"]'); await delay(10);
    assert.equal(app.get('one').amount, 8000); assert.equal(app.get('one').refundAmount, 3000);
    assert.equal(app.w.__ds2.rvAmt('2026-12-16', 's1'), 17000);
    assert.equal(app.w.agg(app.w.periodAllSales('all')).sum, 17000);
    app.click('[data-se-action="cancel"]'); await delay(10);
    assert.equal(app.get('one').canceled, true);
    assert.equal(app.w.__ds2.rvAmt('2026-12-16', 's1'), 12000);
    assert.ok(app.q('[data-se-row="one"].se-canceled'));
    app.w.DreamSalesTools.undo(); await delay(10);
    assert.equal(app.w.__ds2.rvAmt('2026-12-16', 's1'), 17000);
    app.w.DreamSalesTools.undo(); await delay(10);
    assert.equal(app.w.__ds2.rvAmt('2026-12-16', 's1'), 20000);
  } finally { app.close(); }
});

test('rejects invalid or excessive amounts without altering any saved row', async () => {
  const app = await boot();
  try {
    seed(app);
    for (const patch of [{ amount: -1 }, { amount: NaN }, { amount: 1.5 }, { refundAmount: 9000 }, { date: '2026-02-30' }]) {
      assert.equal(app.w.DreamSalesTools.saveRecord('one', patch), false);
      assert.equal(app.get('one').amount, 8000); assert.equal(app.get('one').refundAmount || 0, 0);
    }
    assert.equal(app.w.__dsTools.literalAmount('1,000'), 1000);
    assert.ok(Number.isNaN(app.w.__dsTools.literalAmount('1,00')));
  } finally { app.close(); }
});

test('updates archived copies, moves dates and restores them with Undo', async () => {
  const app = await boot();
  try {
    seed(app, []);
    const archived = { id: 'past', no: '42', tt: 'old-id', fb: 'Archive Example', amount: 15000, paid: 'unpaid', seller: 's1', date: '2026-12-14' };
    app.w.setJSON(app.K.daylogIdx, ['2026-12-14']);
    app.w.setJSON(app.K.daylogPrefix + '2026-12-14', { date: '2026-12-14', sales: [archived], memos: {} });
    assert.equal(app.w.DreamSalesTools.saveRecord('past', { amount: 18000, date: '2026-12-15' }), true);
    assert.equal(app.w.getDaylog('2026-12-14').sales.length, 0);
    assert.equal(app.w.getDaylog('2026-12-15').sales[0].amount, 18000);
    app.w.DreamSalesTools.undo();
    assert.equal(app.w.getDaylog('2026-12-14').sales[0].amount, 15000);
    assert.equal(app.w.getDaylog('2026-12-15').sales.length, 0);
    assert.equal(app.w.getDaylogIndex().filter(day => day === '2026-12-14').length, 1);
  } finally { app.close(); }
});

test('a live canceled row overrides an older active archive instead of reappearing in totals', async () => {
  const app = await boot();
  try {
    const rows = seed(app);
    app.w.setJSON(app.K.daylogIdx, ['2026-12-16']);
    app.w.setJSON(app.K.daylogPrefix + '2026-12-16', { date: '2026-12-16', sales: rows, memos: {} });
    assert.equal(app.w.DreamSalesTools.saveRecord('one', { canceled: true }), true);
    assert.equal(app.w.agg(app.w.periodAllSales('all')).sum, 12000);
    app.selectDay('2026-12-16');
    assert.equal(app.w.__ds2.rvAmt('2026-12-16', 's1'), 12000);
    assert.equal(app.w.getDaylog('2026-12-16').sales.find(row => row.id === 'one').canceled, true);
  } finally { app.close(); }
});

test('classification completion does not set an unpaid customer to paid', async () => {
  const app = await boot();
  try {
    const today = app.w.todayStr(); seed(app, [{ id: 'one', no: '1', date: today }]);
    app.w.groupPack('fb:example customer');
    assert.equal(app.get('one').packed, true); assert.equal(app.get('one').paid, 'unpaid');
  } finally { app.close(); }
});

test('statement uses one seller, net sales and fractional commission rates', async () => {
  const app = await boot();
  try {
    seed(app, [{ id: 'one', no: '1', amount: 8000 }, { id: 'two', no: '2', amount: 12000 }, { id: 'other', no: '3', amount: 100000, seller: 's2' }]);
    app.w.DreamSalesTools.saveRecord('one', { refundAmount: 3000 });
    app.w.DreamSalesTools.openBoard({ seller: 's1', from: '2026-12-14', to: '2026-12-20' });
    await app.fill('[data-pb-rate]', '12.5', 'input');
    const data = app.w.__dsTools.boardData();
    assert.equal(data.gross, 20000); assert.equal(data.refunded, 3000); assert.equal(data.net, 17000); assert.equal(data.payout, 2125);
    assert.equal(app.w.localStorage.getItem('sb_fee_s1'), '12.5');
    await app.fill('[data-pb-rate]', '101', 'input'); assert.equal(app.q('[data-pb-save]').disabled, true);
    await app.fill('[data-pb-rate]', '20', 'input');
    await app.fill('[data-pb-from]', '2026-12-21'); assert.equal(app.q('[data-pb-save]').disabled, true);
    await app.fill('[data-pb-from]', '2026-12-14'); assert.equal(app.q('[data-pb-save]').disabled, false);
  } finally { app.close(); }
});

test('receipt survives reopen/reload and is scoped by seller and date range', async () => {
  const app = await boot(); let saved;
  try {
    seed(app); app.w.DreamSalesTools.openBoard({ seller: 's1', from: '2026-12-16', to: '2026-12-16' });
    const input = app.q('[data-pb-file]');
    Object.defineProperty(input, 'files', { value: [new app.w.File(['fixture'], 'transfer-example.png', { type: 'image/png' })] });
    input.dispatchEvent(new app.w.Event('change', { bubbles: true })); await delay(15);
    assert.equal(app.w.__dsTools.boardData().image, 'data:image/jpeg;base64,QUJDRA==');
    app.w.DreamSalesTools.openBoard({ seller: 's2', from: '2026-12-16', to: '2026-12-16' });
    assert.equal(app.w.__dsTools.boardData().image, '');
    app.w.DreamSalesTools.openBoard({ seller: 's1', from: '2026-12-16', to: '2026-12-16' });
    assert.ok(app.q('[data-pb-image]')); saved = app.snapshot();
  } finally { app.close(); }
  const reload = await boot(saved);
  try {
    reload.w.DreamSalesTools.openBoard({ seller: 's1', from: '2026-12-16', to: '2026-12-16' });
    assert.equal(reload.w.__dsTools.boardData().image, 'data:image/jpeg;base64,QUJDRA==');
    reload.click('[data-pb-remove]'); assert.equal(reload.w.__dsTools.boardData().image, '');
  } finally { reload.close(); }
});

test('saves a single board image containing the receipt and offers a sharing fallback', async () => {
  const app = await boot();
  try {
    seed(app); app.w.DreamSalesTools.openBoard({ seller: 's1', from: '2026-12-16', to: '2026-12-16' });
    app.w.__dsTools.boardState.image = 'data:image/jpeg;base64,QUJDRA==';
    app.w.__dsTools.boardState.rate = 20;
    app.click('[data-pb-share]'); await delay(20);
    assert.equal(app.downloads.length, 1);
    assert.match(app.downloads[0].filename, /^DREAM_s1_2026-12-16_2026-12-16\.png$/);
    assert.equal(app.downloads[0].blob.type, 'image/png');
    assert.ok(app.drawCalls.some(call => call.image));
    assert.ok(app.drawCalls.some(call => call.value === '4,000원'));
    assert.match(app.q('#seNotice').textContent, /대화방/);
  } finally { app.close(); }
});

test('Undo refuses to overwrite changes made after the saved edit', async () => {
  const app = await boot();
  try {
    seed(app); app.w.DreamSalesTools.saveRecord('one', { amount: 9000 });
    const row = app.get('one'); row.amount = 10000; row.editedAt = 'other-device'; app.w.setJSON(app.K.salePrefix + row.id, row);
    app.w.DreamSalesTools.undo(); assert.equal(app.get('one').amount, 10000); assert.match(app.q('#seNotice').textContent, /다른 기기/);
    assert.equal(app.w.DreamSalesTools.saveRecord('one', { amount: 11000 }, { expected: { amount: 9000 } }), false);
  } finally { app.close(); }
});

test('a storage quota error rolls back the operation and queues no success', async () => {
  const app = await boot();
  try {
    seed(app);
    const proto = app.w.Storage.prototype, original = proto.setItem;
    proto.setItem = function (key, value) { if (String(key).includes('sb_keep_by_fb') && String(value).includes('9000')) throw new app.w.DOMException('quota', 'QuotaExceededError'); return original.call(this, key, value); };
    assert.equal(app.w.DreamSalesTools.saveRecord('one', { amount: 9000 }), false);
    assert.equal(app.get('one').amount, 8000);
    assert.equal(app.w.getKeep()['fb:example customer'].items.find(item => item.saleId === 'one').amount, 8000);
    proto.setItem = original; assert.match(app.q('#seNotice').textContent, /부족/);
  } finally { app.close(); }
});

test('staff cannot open seller statements; test writes stay out of production keys', async () => {
  const app = await boot();
  try {
    seed(app); app.w.DreamSalesTools.saveRecord('one', { amount: 9000 });
    const keys = Object.keys(app.snapshot()); assert.equal(keys.some(key => key.startsWith('sb_')), false);
    app.w.document.documentElement.classList.remove('role-owner'); app.w.document.documentElement.classList.add('role-staff');
    app.w.DreamSalesTools.openBoard({ seller: 's1' }); assert.equal(app.q('#seBoardDialog'), null);
  } finally { app.close(); }
});

test('day closing keeps cancellation/refund details and never revives canceled sales', async () => {
  const app = await boot();
  try {
    const today = app.w.todayStr();
    seed(app, [{ id: 'one', no: '1', date: today }, { id: 'two', no: '2', amount: 12000, date: today }]);
    app.w.DreamSalesTools.saveRecord('one', { refundAmount: 3000 });
    app.w.DreamSalesTools.saveRecord('two', { canceled: true });
    app.w.closeDayAndStart();
    assert.equal(app.w.getSales(true).length, 0);
    const saved = app.w.getDaylog(today);
    assert.equal(saved.sales.find(row => row.id === 'one').refundAmount, 3000);
    assert.equal(saved.sales.find(row => row.id === 'two').canceled, true);
    assert.equal(app.w.agg(app.w.periodAllSales('all')).sum, 5000);
  } finally { app.close(); }
});

test('full refunds leave the audit row while free items remain in customer sorting', async () => {
  const app = await boot();
  try {
    const today = app.w.todayStr();
    seed(app, [{ id: 'one', no: '1', date: today }, { id: 'free', no: '2', amount: 0, date: today }]);
    app.w.DreamSalesTools.saveRecord('one', { refundAmount: 8000 });
    assert.equal(app.w.getSales().length, 1);
    assert.equal(app.w.getSales()[0].id, 'free');
    assert.equal(app.w.__dsTools.index().size, 2);
    assert.equal(app.w.buildGroups()[0].items.length, 1);
    assert.equal(app.w.buildGroups()[0].sum, 0);
  } finally { app.close(); }
});

test('corrections refresh previously saved classification totals and customer names', async () => {
  const app = await boot();
  try {
    const today = app.w.todayStr();
    seed(app, [{ id: 'one', no: '1', date: today }]);
    app.w.saveDaylog(true);
    const token = app.w.clsIdx()[0], parsed = app.w.clsTokParse(token);
    app.w.DreamSalesTools.saveRecord('one', { fb: 'Corrected Example', refundAmount: 3000 });
    const round = app.w.getClsRound(parsed.date, parsed.round);
    assert.equal(round.customers[0].fb, 'Corrected Example');
    assert.equal(round.totals.sum, 5000);
    assert.equal(app.w.getDaylog(today).sales[0].refundAmount, 3000);
  } finally { app.close(); }
});

test('closing and clearing after a full refund does not put the item back into keep', async () => {
  const app = await boot();
  try {
    const today = app.w.todayStr();
    seed(app, [{ id: 'one', no: '1', date: today }, { id: 'free', no: '2', amount: 0, date: today }]);
    assert.equal(app.w.DreamSalesTools.saveRecord('one', { refundAmount: 8000 }), true);
    app.w.saveDaylog(true); app.w.resetAll();
    const kept = Object.values(app.w.getKeep()).flatMap(group => group.items || []);
    assert.equal(kept.some(item => item.saleId === 'one'), false);
    assert.equal(kept.some(item => item.saleId === 'free'), true);
    assert.equal(app.w.getDaylog(today).sales.find(row => row.id === 'one').refundAmount, 8000);
  } finally { app.close(); }
});

test('search keeps the input in place while Korean or Thai text is being composed', async () => {
  const app = await boot();
  try {
    seed(app); app.selectDay('2026-12-16');
    const input = app.q('[data-se-search]'); input.focus();
    input.dispatchEvent(new app.w.CompositionEvent('compositionstart', { bubbles: true }));
    input.value = '고';
    input.dispatchEvent(new app.w.InputEvent('input', { bubbles: true, isComposing: true, data: '고' }));
    assert.equal(input.isConnected, true);
    input.value = '고객';
    input.dispatchEvent(new app.w.CompositionEvent('compositionend', { bubbles: true, data: '고객' }));
    assert.equal(app.q('[data-se-search]').value, '고객');
    assert.equal(app.q('[data-se-row]'), null);
  } finally { app.close(); }
});

test('legacy keep-only corrections and cancellation retain an undoable audit record', async () => {
  const app = await boot();
  try {
    const [row] = seed(app, [{ id: 'legacy', no: '1' }]);
    app.w.setJSON(app.K.saleIds, []); app.w.lsRemove(app.K.salePrefix + row.id);
    assert.equal(app.w.DreamSalesTools.saveRecord(row.id, { memo: 'Keep note' }), true);
    assert.equal(app.w.__dsTools.index(true).get(row.id).memo, 'Keep note');
    assert.equal(app.w.DreamSalesTools.saveRecord(row.id, { canceled: true }), true);
    assert.equal(app.w.__dsTools.index(true).get(row.id).canceled, true);
    app.w.DreamSalesTools.undo(); await delay(10);
    assert.equal(app.w.__dsTools.index(true).get(row.id).canceled, false);
  } finally { app.close(); }
});
