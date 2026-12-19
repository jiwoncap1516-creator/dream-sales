from pathlib import Path
from argparse import ArgumentParser
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import json
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
parser = ArgumentParser(description='Offline browser checks using sample sales only')
parser.add_argument('--browser-path', help='Optional installed Chromium executable')
parser.add_argument('--output', type=Path, default=ROOT / 'test-output/browser')
options = parser.parse_args()
OUT = options.output.resolve()
OUT.mkdir(parents=True, exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT)))
Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'
receipt = Image.new('RGB', (900, 500), '#f2f5f3')
draw = ImageDraw.Draw(receipt)
draw.text((80, 100), 'TEST RECEIPT - SAMPLE ONLY', fill='#096d46', font_size=38)
draw.text((80, 210), 'Amount: 5,000 KRW', fill='#222222', font_size=32)
receipt.save(OUT / 'receipt-fixture.png')
results = []
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=options.browser_path, args=['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for width in (390, 320, 1440):
        ctx = browser.new_context(viewport={'width': width, 'height': 900}, service_workers='block', accept_downloads=True, locale='ko-KR')
        ctx.route('**/*', lambda route: route.continue_() if route.request.url.startswith(base + '/') else route.abort())
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.goto(base + '/?test=1', wait_until='networkidle')
        page.wait_for_function('window.DreamSalesTools && window.__ds2')
        page.evaluate('''() => {
          setJSON(K.saleIds, []); setJSON(K.keep, {}); setJSON(K.daylogIdx, []); setJSON(K.clsIdx, []);
          const d = todayStr();
          const rows = [
            { id: 'sample-one', no: '101', amount: 8000, tt: 'demo-namtan', fb: 'ตัวอย่าง ชื่อลูกค้าที่ยาวสำหรับทดสอบ', seller: 's1', paid: 'unpaid', date: d },
            { id: 'sample-two', no: '102', amount: 12000, tt: 'demo-two', fb: 'Sample Customer', seller: 's1', paid: 'unpaid', date: d }
          ];
          rows.forEach(row => { setJSON(K.salePrefix + row.id, row); keepAdd(row); });
          setJSON(K.saleIds, rows.map(row => row.id)); renderAll();
          __ds2.rvState({ seller: 's1', month: d.slice(0,7), selStart: d, selEnd: null }); switchTab('rev');
        }''')
        search = page.locator('[data-se-search]').first
        assert search.is_visible(), 'Sales search should be visible'
        search.fill('demo-namtan')
        assert page.locator('[data-se-row]').count() == 1
        amount = page.locator('[data-se-row="sample-one"] [data-se-field="amount"]')
        amount.fill('9,000'); amount.press('Enter')
        page.wait_for_function('getJSON(K.salePrefix + "sample-one", {}).amount === 9000')
        page.locator('[data-se-action="paid"]').click()
        page.wait_for_function('getJSON(K.salePrefix + "sample-one", {}).paid === "paid"')
        page.locator('[data-se-action="refund"]').click()
        page.locator('[data-se-refund-input]').fill('4,000')
        page.locator('[data-se-action="refundApply"]').click()
        page.wait_for_function('__ds2.rvAmt(todayStr(), "s1") === 17000')
        page.locator('[data-se-action="cancel"]').click()
        page.wait_for_function('__ds2.rvAmt(todayStr(), "s1") === 12000')
        page.locator('[data-se-action="cancel"]').click()
        page.wait_for_function('__ds2.rvAmt(todayStr(), "s1") === 17000')
        dims = page.evaluate('({viewport: innerWidth, width: document.documentElement.scrollWidth})')
        assert dims['width'] <= width, dims
        page.locator('#rvDetailCard').scroll_into_view_if_needed()
        page.screenshot(path=str(OUT / f'sales-{width}.png'), full_page=True)
        page.locator('#v2BarMain').click()
        page.locator('[data-pb-rate]').fill('10')
        assert page.locator('[data-pb-amount]').inner_text() == '1,700'
        page.locator('[data-pb-file]').set_input_files(str(OUT / 'receipt-fixture.png'))
        page.wait_for_selector('[data-pb-image]')
        board_width = page.locator('#seBoardDialog').evaluate('(e) => ({width: e.scrollWidth, client: e.clientWidth})')
        assert board_width['width'] <= board_width['client'], board_width
        page.screenshot(path=str(OUT / f'board-{width}.png'), full_page=True)
        with page.expect_download() as pending:
            page.locator('[data-pb-save]').click()
        download = pending.value
        exported = OUT / f'statement-{width}.png'
        download.save_as(str(exported))
        with Image.open(exported) as image:
            assert image.width == 1080 and image.height > 1260
            image_size = image.size
        assert not errors, errors
        results.append({'width': width, 'errors': errors, 'overflow': dims['width']-width, 'image': list(image_size)})
        ctx.close()
    browser.close()
server.shutdown()
print(json.dumps(results, ensure_ascii=False, indent=2))
