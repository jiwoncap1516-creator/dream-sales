#!/usr/bin/env python3
"""드림통합 정식판 만들기 : claude-test/index.html(연습판 화면) + engine.js(실제 장부 연결) → unified/index.html
화면을 고칠 때는 claude-test 를 먼저 고치고 이 파일을 다시 돌린다.  사용: python3 unified/build/build.py [dream-delivery 폴더]"""
import re,sys,os
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.abspath(H+'/../..')
_a=[x for x in sys.argv[1:] if x[:2]!='--']; DEL=_a[0] if _a else '/home/claude/jiwoncap1516-creator/dream-delivery'
IDX='<script>/* 앱마다 담당 주소를 따로 갖게 : 폴더 주소로 열어도 index.html 로 맞춘다 (새로 불러오지 않음) */if(/\\/$/.test(location.pathname))try{history.replaceState(history.state,"",location.pathname+"index.html"+location.search+location.hash)}catch(e){}</script>'
import hashlib; VER=hashlib.md5(open(H+'/../engine-next.js','rb').read()).hexdigest()[:8]
S=open(R+'/claude-test/index.html',encoding='utf-8').read(); DS=open(R+'/ds2.js',encoding='utf-8').read(); DD=open(DEL+'/index.html',encoding='utf-8').read()
def rep(a,b,n=1,mn=1):
    global S
    c=S.count(a); assert c>=mn,('없음',a[:90]); S=S.replace(a,b) if n==0 else S.replace(a,b,n)
def rx(p,b,f=re.S):
    global S
    S,c=re.subn(p,lambda m:b,S,count=1,flags=f); assert c==1,('없음',p[:90])
def cut(src,a,b):
    i=src.index(a); return src[i:src.index(b,i)]
# 이름 발음(AI 발송 문서용)·주소 읽기는 기존 앱 코드를 그대로 가져온다
i=DS.index('function krDraft'); k0=max(DS.rfind('/* ──',0,DS.index('function thaiRoman')),0)
KR=DS[k0:DS.index('/* ── 3. 한국어 발음 사전',i)]
PA=cut(DD,'function ddPhoneOf','/* 올린 글에서 주소가 시작하는 자리'); PH=re.search(r'DEF_PHONE = "([^"]+)"',DD).group(1)
SYS=re.search(r"var OA_SYS = (.*?);\n",DD,re.S).group(1)   # 주소 읽는 물음은 드림 택배 것을 그대로
CJ=cut(DD,'  var CRC_T = null;','  function saveXlsx(')+cut(DD,'  function stampYmd() {','  /* 송장 출력 = 그 송장은 나간 것.')+cut(DD,'  var XLSX_MIME =','  function exportCj(')
CJ='(function(){\nfunction pad2(n){return (n<10?"0":"")+n;}\n'+CJ+'\nwindow.UNI_HELP.cj={build:cjBuildFiles,share:cjShareFiles,down:cjDownloadAll,rows:cjRowsFrom};\n})();\n'
HELP='<script>\n(function(){\n'+KR+'\n'+PA+'\nwindow.UNI_HELP={kr:krDraft,parse:parseRawAddress,phone:"'+PH+'",sys:'+SYS+'};\n})();\n'+CJ+'</script>'
# ── 머리 ──
rx(r'<script src="\./core/shim\.js[^>]*></script>',HELP+'\n<script src="./engine.js?v='+VER+'"></script>\n<script>UNI.krDraft=UNI_HELP.kr;UNI.PHONE=UNI_HELP.phone;</script>')
rx(r'<script>window\.TMIGRATE=.*?</script>\n?','')
rx(r'<script>window\.__DREAM_SEED__=.*?</script>\n?','')
rx(r'<title>.*?</title>','<title>드림통합</title>')
rx(r'<meta name="claude:search"[^>]*>\n?','')
rx(r'<meta name="description"[^>]*>','<meta name="description" content="드림통합 — 정산 · 아침포장 · 택배입력 · CS · 매출">'+IDX+'<link rel="manifest" href="./manifest.webmanifest?v=app1"><link rel="apple-touch-icon" href="./icon-180.png"><link rel="icon" type="image/png" sizes="48x48" href="./icon-48.png"><link rel="icon" type="image/png" sizes="192x192" href="./icon-192.png">')
rx(r'<meta name="apple-mobile-web-app-title"[^>]*>','<meta name="apple-mobile-web-app-title" content="드림통합">')
rep("url('fonts/","url('../claude-test/fonts/",0)
rep('</style>\n</head>','''
.uni-bar{display:block;position:sticky;top:0;z-index:60;width:100%;border:0;padding:6px 10px;font:800 12.5px/1.35 inherit;font-family:inherit;text-align:center;color:#fff;background:#0B6B5E}
.uni-bar.save{background:#8A5A00}.uni-bar.off,.uni-bar.err{background:#B42318}
#uniGate{position:fixed;inset:0;z-index:500;background:#F3FBF9;display:flex;align-items:center;justify-content:center;padding:20px}
.uni-g{width:100%;max-width:340px;text-align:center;font-size:16px;line-height:1.55;color:#12302B}.uni-t{font-size:30px;font-weight:900;color:#0F9D8A;margin-bottom:10px}.uni-g p{margin:0 0 14px}.uni-g b{font-size:19px;font-weight:900}
.uni-g input{width:100%;height:64px;border:2px solid #0F9D8A;border-radius:16px;text-align:center;font-size:30px;font-weight:900;letter-spacing:14px;background:#fff}
#uniMsg{min-height:26px;margin-top:10px;font-weight:800;color:#B42318}.uni-g button,.uni-g a{display:block;width:100%;margin-top:10px;padding:16px;border:0;border-radius:14px;background:#0F9D8A;color:#fff;font-size:17px;font-weight:900;text-decoration:none}.uni-g a{background:#fff;color:#0B6B5E;border:1.5px solid #0F9D8A}
.testchip{display:none!important}
</style>
</head>''')
rep('<div id="app" class="app">','<div id="uniGate"></div>\n<div id="app" class="app">\n  <button type="button" id="uniBar" class="uni-bar"></button>')
# ── 저장소 ──
a=S.index('  var SEED = window.__DREAM_SEED__'); b=S.index('  /* ── 0. 작은 도구'); S=S[:a]+"  var REAL = true, SEED = {};\n\n"+S[b:]
a=S.index('  /* ── 1. 저장소'); b=S.index('  /* ── 2. 오늘 날짜'); S=S[:a]+'''  /* ── 1. 저장소 : 실제 장부 (engine.js) ── */
  var D = UNI.D, PKC = null;
  function save(key) { UNI.commit(key); PKC = null; }
  var SET = UNI.settings() || { owner: false, lang: 'th' };
  SET.owner = UNI.isOwner() || UNI.ownerIn;
  function saveSettings() { UNI.settings({ lang: SET.lang }); if (!SET.owner) UNI.ownerOut(); }

'''+S[b:]
rx(r"  \(function \(\) \{\n    var dates = D\.sales\.map.*?\n  \}\)\(\);\n",'')
rep("  RV.manual = lsGetRaw('manual_sales');","  RV.manual = D.manual;")
rep("lsSetRaw('manual_sales', RV.manual || {});","UNI.manual(RV.manual);")
# ── 쓰지 않는 연습판 기능 들어내기 ──
a=S.index('  /* 읽기 함수(getDoc·getDocs)만 쓴다.'); b=S.index('  function cxFocus(id)'); S=S[:a]+S[b:]
rep('realBar() + ','')
rx(r"    if \(REAL && /\^tab\[2-5\]\$/\.test\(state\.view\)\) state\.view = 'tab1';\n",'')
a=S.index("    if (REAL && /^snd(bulk"); b=S.index("      case 'go': closeModal()"); S=S[:a]+"    switch (act) {\n"+S[b:]
rx(r"    if \(el && el\.id === 'rpIn'[^\n]*\n",'')
a=S.index('  function resetSeed()'); b=S.index('  function openInfoSheet('); S=S[:a]+S[b:]
rx(r"      case 'resetseed':.*?break;\n",'')
rx(r"  function seedAiq\(\) \{.*?\n  \}\n",'')
rep("(REAL ? '' : '<button class=\"obtn\" data-act=\"cxreal\">📥 실제 장부</button><button","('<button")
rep("REAL ? '' : csN + t('itemsN')","csN + t('itemsN')")
# ── 금액 : 환불이 있는 줄은 환불액을 더해 원래 금액으로 저장 (그냥 눌렀다 나와도 금액이 안 바뀐다) ──
rep("var a = (String(v).trim() === String(amtOf(s))) ? amtOf(s) : parsePrice(v); if (a === null) { toast('가격을 숫자로 입력해 주세요'); render(); return; } s.amount = a; }",
    "if (String(v).trim() === String(amtOf(s))) { state.edit = null; render(); return; } var a = parsePrice(v); if (a === null) { toast('가격을 숫자로 입력해 주세요'); render(); return; } s.amount = a + (Number(s.refundAmount) || 0); }")
rep("    s.editedAt = nowIso();\n    save('sales'); state.edit = null; render();","    save('sales'); state.edit = null; render();")
rep("if (u.no) u.s.no = u.no; u.s.amount = u.amt; if (ttV !== null) u.s.tt = ttV; u.s.editedAt = nowIso();","if (u.no) u.s.no = u.no; if (u.amt !== amtOf(u.s)) u.s.amount = u.amt + (Number(u.s.refundAmount) || 0); if (ttV !== null) u.s.tt = ttV;")
# ── 포장 : 드림 택배와 같은 체크표만 쓴다 (판매 줄의 packed 는 드림 정산의 '분류완료'라 건드리지 않는다) ──
a=S.index("    var ids = {};\n    g.items.forEach(function (it) { if (it.id) ids[it.id] = 1; });"); b=S.index("    save('p30');\n    return on;"); S=S[:a]+"    D.p30[state.date + '|' + key] = { pay: st.pay ? 1 : 0, ship: st.ship ? 1 : 0, cs: st.cs ? 1 : 0, packed: on ? 1 : 0, at: Date.now() };\n"+S[b:]
rep("if (s.packed) packedN++;","if (s.packed || (D.p30[d + '|' + pkKeyOf(s)] || {}).packed) packedN++;")
rep("g.packed = g.items.length > 0 && g.items.every(function (x) { return x.packed === true; });","g.packed = !!p.packed || (g.items.length > 0 && g.items.every(function (x) { return x.packed === true; }));")
rep("    (D.items || []).forEach(function (c) {\n      [c.fb, c.tt]","    (D.board || []).forEach(function (c) {\n      [c.fb, c.tt]")
rep("((c && c.photos) || []).forEach(push);","(Array.isArray(c && c.photos) ? c.photos : []).forEach(push);")
# ── AI 대행발송 : 실제 손님에게 나가므로 여러 명일 때 한 번 더 묻는다 ──
a=S.index('  function sndQueue(g, pick) {'); b=S.index('  function sndRetry(key) {'); S=S[:a]+'''  function sndQueue(g, pick) {
    if (g.phantom) { toast('판매 장부에 없는 손님이라 보낼 수 없어요'); return ''; }
    return UNI.aiSend(g, groupSig(g), fbSettleMsg(g), pick);
  }
  function sndBulk() {
    var gs = Object.keys(state.sel).filter(function (k) { return state.sel[k]; }).map(findCustGroup).filter(Boolean);
    if (!gs.length) { toast(t('snd_no_sel')); return; }
    if (D.kv.sb_notice_tpl == null) { toast('안내 문구를 못 불러왔어요 — 드림 정산에서 확인해 주세요'); return; }
    openSheet('🤖 AI 대행발송', '<div class="infobox">손님 <b>' + gs.length + '명</b>에게 정산서를 실제로 보내요<br>' + esc(gs.slice(0, 6).map(function (g) { return g.fb && g.fb !== '-' ? g.fb : g.tt; }).join(', ')) + (gs.length > 6 ? ' 외 ' + (gs.length - 6) + '명' : '') + '</div><button class="bigbtn" data-act="sndbulkgo">보내기</button>');
  }
  function sndBulkGo() {
    var gs = Object.keys(state.sel).filter(function (k) { return state.sel[k]; }).map(findCustGroup).filter(Boolean), n = 0;
    closeModal(); gs.forEach(function (g) { if (sndQueue(g) === 'new') n++; }); state.sel = {};
    toast(n ? t('snd_bulk_toast').replace('{n}', n) : '이미 보냈거나 보내는 중이에요'); render();
  }
'''+S[b:]
rep("case 'sndbulk': sndBulk(); break;","case 'sndbulk': sndBulk(); break;\n      case 'sndbulkgo': sndBulkGo(); break;")
rep("    sndQueue(g);\n    toast(t('snd_q_toast'));","    if (sndQueue(g) === 'new') toast(t('snd_q_toast'));")
rep("    sndQueue(g, room);\n    toast(t('snd_q_toast'));","    if (sndQueue(g, room) === 'new') toast(t('snd_q_toast'));")
# ── 택배 입력 · CS ──
a=S.index("    var lines = txt.split(/\\n+/)"); b=S.index("    state.t3 = { fb: '', text: '', cap: false };\n    toast('보드에 추가됨"); S=S[:a]+"    var it = T3.add(fb, txt); if (!it) return;\n"+S[b:]
rep("toast('보드에 추가됨 · ' + it.fb);","toast('보드에 추가됨 · ' + (it.fb || it.name || it.phone));")
a=S.index("    html += '<div class=\"pastebox\">"); b=S.index("    html += '<button class=\"bigbtn\" data-act=\"addparcel\">",a); S=S[:a]+"    html += T3.html();\n"+S[b:]   # 모양은 원래 그대로, 사진·캡처가 진짜로 들어간다
rep("    if (!fb && !txt) { toast('페이스북 아이디나 주소 글을 넣어 주세요'); return; }","    if (T3.busy()) { toast('사진을 준비하고 있어요. 잠깐만요 · รอสักครู่'); return; }\n    if (!fb && !txt && !T3.count()) { toast('페이스북 아이디나 주소 글·사진을 넣어 주세요 · ใส่ชื่อหรือรูปก่อน'); return; }")
rep("+ (it.zip ? ' (' + esc(it.zip) + ')' : '') + '</div></div>';","+ (it.zip ? ' (' + esc(it.zip) + ')' : '') + '</div>' + T3.pics(it) + '</div>';")
rep("  function addParcel() {",open(H+'/t3photo.js',encoding='utf-8').read()+"\n  function addParcel() {")
rep('</head>','<style>.t3pk{display:flex;flex-direction:column;gap:6px;align-items:center;position:relative;width:100%;cursor:pointer}.t3pk input,.capbtn input{position:absolute;inset:0;opacity:0;width:100%;height:100%;font-size:0;cursor:pointer}label.capbtn{display:inline-flex;align-items:center;position:relative;cursor:pointer}#t3Ph:empty{display:none}#t3Ph{width:100%;padding-top:6px}.t3zx{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;overflow:auto}.t3zx img{max-width:100%;max-height:100%}.t3zx b{position:fixed;right:14px;top:14px;background:#fff;color:#111;border-radius:12px;padding:12px 16px;font-size:15px}.t3pb{display:flex;gap:8px}.t3pb label{flex:1;display:flex;align-items:center;justify-content:center;min-height:54px;border-radius:14px;border:2px solid #0F9D8A;color:#0B6B5E;background:#fff;font-weight:900;font-size:15px;text-align:center;line-height:1.25;cursor:pointer;position:relative}.t3pb label.sl{border-style:dashed;border-width:1.5px;font-size:13.5px}.t3pb input{position:absolute;inset:0;opacity:0;width:100%;height:100%;font-size:0}.t3ph{display:flex;flex-wrap:wrap;gap:8px}.t3ph span{position:relative;display:block}.t3ph img{width:74px;height:74px;object-fit:cover;border-radius:11px;border:1px solid #cfe6e1;display:block}.t3ph i{position:absolute;left:4px;bottom:4px;font:800 10.5px/1 system-ui,sans-serif;background:rgba(11,60,52,.85);color:#fff;border-radius:6px;padding:3px 5px}.t3ph button{position:absolute;right:-7px;top:-7px;width:30px;height:30px;border-radius:50%;border:2px solid #fff;background:#B42318;color:#fff;font-weight:900;font-size:13px}.t3tx{width:100%;min-height:96px;border:1.5px solid #cfe6e1;border-radius:13px;padding:11px 12px;font-size:16px;font-family:inherit;box-sizing:border-box;background:#fff}.t3j{margin-top:12px}.t3j label{display:block;font-size:13px;font-weight:800;color:#3a5b55;margin-top:9px}.t3j input,.t3j textarea{width:100%;box-sizing:border-box;min-height:46px;margin-top:4px;border:1.5px solid #cfe6e1;border-radius:12px;padding:10px 12px;font-size:16px;font-weight:700;font-family:inherit;background:#fff}.t3j input.no,.t3j textarea.no{border-color:#F04438;background:#FFF5F4}.t3st{padding:10px 12px;border-radius:12px;font-size:14px;font-weight:800;background:#E7F6F2;color:#0B5A4E}.t3st.w{background:#FFF4D6;color:#7A4B00}.t3big{display:block;width:100%;max-height:420px;object-fit:contain;background:#eef5f3;border-radius:13px;margin:10px 0}.t3raw{white-space:pre-wrap;font-size:15px;font-weight:700;background:#F2F7F6;border-radius:12px;padding:10px 12px;margin:10px 0;overflow-wrap:anywhere}.t3lab{border:2.5px solid #0B3C34;border-radius:12px;padding:4px 12px;margin:10px 0}.t3lab div{display:flex;gap:10px;padding:7px 0;border-bottom:1px solid #dfeae7}.t3lab div:last-child{border:0}.t3lab small{flex:0 0 58px;font-size:12.5px;font-weight:800;color:#51706a;padding-top:3px}.t3lab b{flex:1;font-size:17px;line-height:1.35;overflow-wrap:anywhere}.t3lab .no b{color:#B42318}.t3q{text-align:center;font-weight:900;font-size:16px;margin:12px 0 8px}.t3pb button{flex:1;min-height:62px;border-radius:14px;font-weight:900;font-size:16px;line-height:1.3}.t3ok{background:#0F8A5F;color:#fff;border:0}.t3no{background:#fff;color:#B42318;border:2.5px solid #F04438}.t3gr{background:#fff;color:#0B5A4E;border:1.5px solid #9CC9BF}.t3o .t3pb .t3ok{flex:2}.t3ln{display:block;width:100%;min-height:46px;margin-top:10px;border:0;background:none;color:#0B6B5E;font-weight:800;font-size:14px;text-decoration:underline}.t3bl{font-size:13px;font-weight:800;color:#3a5b55;margin:2px 0 -2px}.t3by{display:flex;gap:7px;overflow-x:auto;padding:2px 0 4px;-webkit-overflow-scrolling:touch}.t3by button{flex:0 0 auto;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-height:44px;padding:0 14px;border-radius:22px;border:1.5px solid #9CC9BF;background:#fff;color:#0B3C34;font-weight:800;font-size:14.5px}.t3by button.on{background:#0B6B5E;color:#fff;border-color:#0B6B5E}.t3oh{display:flex;align-items:center;justify-content:space-between;margin:6px 4px 10px;font-size:20px;font-weight:900}.t3oh span{font-size:14px;background:#FFE9B3;color:#6B4300;padding:6px 12px;border-radius:20px}.t3o{margin-bottom:14px}#t3Own details{margin-bottom:12px}#t3Own summary{font-weight:900;font-size:16px;min-height:44px;display:flex;align-items:center;cursor:pointer}.t3sm{display:flex;gap:10px;align-items:center;padding:10px 0;border-top:1px solid #dfeae7;font-size:14px}.t3sm span{flex:1;min-width:0;overflow-wrap:anywhere}.t3sm button{min-height:44px;padding:0 13px;border-radius:12px;border:1.5px solid #9CC9BF;background:#fff;color:#0B5A4E;font-weight:800}.t3st.e{background:#FEECEA;color:#9B1C12}.bitem .t3ph{margin-top:8px}</style>\n</head>')
rep("D.dkv.t3done[state.date] = Date.now(); save('dkv');","D.dkv.t3done[state.date] = Date.now(); save('dkv'); if (state.date === UNI.today()) UNI.closeDay();   /* 드림 택배 보관함에도 남긴다 */")
rep("case 'excel': openExcelT3(); break;","case 'excel': T3.sheet(); break;")
rep('<h1 class="brand">드림택배</h1>','<h1 class="brand">드림통합</h1>')
rep("D.dkv.csdone[cid] = cur ? 0 : Date.now(); save('dkv');","UNI.csDone(cid, !cur);")
rep("    html += '<div style=\"height:64px\"></div><div class=\"botbar has-fix\"><button class=\"bb-main bb-dark\" data-act=\"shipdone\">'","    html += T3.side();\n    html += '<div style=\"height:64px\"></div><div class=\"botbar has-fix\"><button class=\"bb-main bb-dark\" data-act=\"shipdone\">'")
# ── PC 화면 : 왼쪽에 1~5 메뉴, 넓은 배치 (폰에서는 안 보인다) ──
rep('var CXT = {','var CXT = {"직원 모드":["โหมดพนักงาน","Staff mode"],"— 정산서 · 최근 내역 · 실시간 매출을 볼 수 있어요":["— ดูใบสรุป · รายการล่าสุด · ยอดขายสดได้","— settlements, recent and live sales"],"셀러 정산 · 매출 탭은 사장님만":["สรุปเซลเลอร์ · แท็บยอดขาย เฉพาะเจ้าของ","Seller settlement and sales: owner only"],"사장님 모드":["โหมดเจ้าของ","Owner mode"],"— 매출 · 셀러 실적까지 보여요":["— ดูยอดขายและผลงานเซลเลอร์ได้","— includes sales and sellers"],')
rep('</head>','<style>'+open(H+'/pc.css',encoding='utf-8').read()+'</style>\n</head>')
rep("""screen.innerHTML = '<div class="wrap' + (state.view === 'hub' ? ' hub' : '') + '">' + html + fixmenu + '</div>';""","""var pcnav = '<nav class="pcnav" aria-label="1~5 메뉴">' + [1, 2, 3, 4, 5].map(function (n) { var on = state.view === 'tab' + n; return '<button type="button" data-act="go" data-v="tab' + n + '"' + (on ? ' class="on" aria-current="page"' : '') + '><i>' + ICONS[n] + '</i>' + esc(t('hub' + n)) + '</button>'; }).join('') + '</nav>';
    screen.innerHTML = '<div class="wrap v-' + state.view + ' s-' + state.sub1 + (state.view === 'hub' ? ' hub' : '') + '">' + html + fixmenu + '</div>' + pcnav;""")
rep("  window.__DUT_READY__ = true;","""  /* PC : 카드 목록을 바둑판으로 (폰에서는 아무것도 안 한다) */
  var pcQ = window.matchMedia('(min-width:1000px)'), pcT = 0;
  function pcMason() {
    ['.v-tab2 .v35-packlist', '.v-tab1 #sndMain'].forEach(function (q) {
      var box = document.querySelector(q); if (!box) return; var on = pcQ.matches; box.classList.toggle('pc-m', on);
      var a = Array.prototype.slice.call(box.children);
      a.forEach(function (e) { if (!on) { e.style.gridRowEnd = ''; return; } e.classList.toggle('pc-w', /snd-(sum|hint|sentbar)|rec-empty|packempty/.test(e.className)); });
      if (on) a.map(function (e) { return Math.ceil((e.getBoundingClientRect().height + 14) / 2); }).forEach(function (n, i) { a[i].style.gridRowEnd = 'span ' + n; });
    });
  }
  function pcSoon() { cancelAnimationFrame(pcT); pcT = requestAnimationFrame(pcMason); }
  new MutationObserver(pcSoon).observe($('#screen'), { childList: true, subtree: true, characterData: true }); window.addEventListener('resize', pcSoon); $('#screen').addEventListener('load', pcSoon, true); if (document.fonts && document.fonts.ready) document.fonts.ready.then(pcSoon); pcSoon();
  window.__DUT_READY__ = true;""")
# ── 뒤로 가기에 앱이 꺼지지 않게 · 창이 떠 있으면 창만 닫기 ──
i=S.rindex('</body>'); S=S[:i]+open(H+'/back.html',encoding='utf-8').read()+S[i:]
rep("window.addEventListener('hashchange', function () { syncFromHash(); render(); });","""var dgSkip = false;
  function dgShut() { var z = document.querySelector('.t3zx'); if (z) { z.remove(); return true; } if ($('#modalRoot').innerHTML) { closeModal(); render(); return true; } return false; }
  window.dgShut = dgShut;
  window.addEventListener('hashchange', function () { if (dgSkip) { dgSkip = false; return; } if (dgShut()) { dgSkip = true; history.forward(); return; } syncFromHash(); render(); });""")
# ── 사장님 비밀번호 ──
a=S.index("    if (v === OWNER_PIN) {"); b=S.index("  function openSettings() {"); S=S[:a]+'''    if (!/^\\d{4}$/.test(v)) { var e0 = $('#pinErr'); if (e0) e0.textContent = '4자리를 입력해 주세요'; return; }
    UNI.ownerOk(v).then(function (ok) {
      if (ok) { SET.owner = true; saveSettings(); closeModal(); toast('🔓 사장님 모드로 열었어요'); render(); return; }
      var err = $('#pinErr'), i = $('#pinIn'); if (err) err.textContent = ok === null ? '드림 정산에서 사장님 비밀번호를 먼저 정해 주세요' : '비밀번호가 맞지 않아요';
      if (i) { i.value = ''; i.focus(); }
    });
  }
'''+S[b:]
rep('<br><span style="font-size:11px">테스트 사본 · 기본 0000</span>','<br><span style="font-size:13px">드림 정산과 같은 번호예요</span>')
a=S.index("    var meta = D.meta || {};\n    var snap"); b=S.index("    openSheet('⚙️ 설정"); S=S[:a]+'''    var c = UNI.count(), body = '<div class="kv"><span>장부</span><b>' + (UNI.zone ? '검증용' : '실제 장부') + '</b></div><div class="kv"><span>판매</span><b>' + c.sales + '건</b></div><div class="kv"><span>킵</span><b>' + c.keep + '명</b></div><div class="kv"><span>택배 주소</span><b>' + c.items + '명</b></div><div class="kv"><span>CS</span><b>' + c.cs + '건</b></div>'
      + '<div class="infobox">드림 정산 · 드림 택배와 같은 장부를 써요. 여기서 고치면 두 앱에도 바로 보여요. 지운 판매 줄은 드림 정산의 복구에서 되살릴 수 있어요.</div>';
'''+S[b:]
rep("openSheet('⚙️ 설정 · 🧪 테스트 사본', body);","openSheet('⚙️ 설정', body);")
# ── 문구 ──
for x in (' (테스트 사본에만 저장)',' (테스트 사본)',' (ฉบับทดสอบ)',' (test copy)'): rep(x,'',0)
rep(' · 테스트 사본이라 실제 데이터에는 영향 없음','',0)
rep('🤖 테스트 사본 미리보기 · ','🤖 ',0)
# ── 다른 폰에서 바뀐 것 반영 : 글자를 치는 중에는 화면을 갈아 끼우지 않는다 ──
rep("  window.__DUT_READY__ = true;",'''  var lateT = 0, lastKey = 0, comp = false;
  document.addEventListener('compositionstart', function () { comp = true; }, true); document.addEventListener('compositionend', function () { comp = false; lastKey = Date.now(); }, true);
  document.addEventListener('input', function () { lastKey = Date.now(); }, true);
  function late() {
    clearTimeout(lateT); var a = document.activeElement, typing = a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.type !== 'checkbox';
    if (comp || $('#modalRoot').innerHTML || state.edit || RV.editDay || (typing && (Date.now() - lastKey < 1500 || !/^(v2No|v2Tt|v2Fb|v2Amt|sndQ|csQ|t3Q|pkQ|t3fb|t3text)$/.test(a.id)))) { lateT = setTimeout(late, 700); return; }
    var p = typing && a.selectionStart; render(); var n = typing && document.getElementById(a.id); if (n && p != null) { try { n.setSelectionRange(p, p); } catch (e) {} }
  }
  UNI.onChange(function () { PKC = null; RV.manual = D.manual; T3.sync(); late(); });
  setInterval(function () { var n = seoulToday(); if (n !== TODAY && !UNI.waiting() && !state.form.tt && !state.form.fb) { if (state.date === TODAY) { try { sessionStorage.removeItem('dut_fake_d'); } catch (e) {} } location.reload(); } }, 30000);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(function () {});
  window.__DUT_READY__ = true;''')
rep("'dut_fake_d'","UNI.zone + 'uni_d'",0)
# next.html = 테스트판 (같은 실제 장부). 고칠 때는 next 만 만들고(기본), 확인받은 뒤 `--live` 로 정식까지 만든다
T=S.replace('<title>드림통합</title>','<title>드림통합 · 테스트</title>',1).replace('<h1 class="brand">드림통합</h1>','<h1 class="brand">드림통합 <span style="font-size:12px;font-weight:800;background:#FFB400;color:#3A2600;border-radius:7px;padding:2px 7px;vertical-align:middle">🧪 테스트</span></h1>')
T=re.sub(r'<link rel="manifest"[^>]*>','<meta name="robots" content="noindex"><link rel="manifest" href="./next.webmanifest?v=app1">',T,count=1)
T=T.replace('"./icon-180.png"','"./test-icon-180.png"').replace('"./icon-48.png"','"./test-icon-192.png"').replace('"./icon-192.png"','"./test-icon-192.png"').replace('<meta name="apple-mobile-web-app-title" content="드림통합">','<meta name="apple-mobile-web-app-title" content="통합 테스트">')
T=T.replace('./engine.js?v=','./engine-next.js?v=',1)   # 테스트판은 자기 엔진 파일을 쓴다 → 정식판은 --live 전까지 안 바뀐다
assert T.count('🧪 테스트</span>')>=1 and 'next.webmanifest' in T and '"./manifest.webmanifest' not in T
open(R+'/unified/next.html','w',encoding='utf-8').write(T)
if '--live' in sys.argv: import shutil; shutil.copy(H+'/../engine-next.js',H+'/../engine.js'); open(R+'/unified/index.html','w',encoding='utf-8').write(S)
# 설치 정보는 unified/manifest.webmanifest(정식) · next.webmanifest(테스트) 파일을 직접 고친다
print(len(S))
