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
    v2_mode_staff: ['🔒 <b>직원 모드</b> — 고객표 · 최근 내역 · 실시간 매출을 볼 수 있어요 <br>셀러 정산 · 매출 탭은 사장님만', '🔒 <b>โหมดพนักงาน</b> — ดูตารางลูกค้า · รายการล่าสุด · ยอดขายสดได้ทุกวัน <br>ผู้ขาย · แท็บยอดขาย เจ้าของเท่านั้น', '🔒 <b>Staff mode</b> — customer list, recent entries & live sales for every day <br>Seller totals · Sales tab owner only'],
    v2_title_owner: ['드림 정산', 'สรุปยอด DREAM', 'Dream Sales'],
    v2_title_staff: ['드림 정산', 'สรุปยอด DREAM', 'DREAM Summary'],
    v2_tab_live_o: ['📊 실시간', '📊 ใบสรุปยอดสด', '📊 Live'],
    v2_tab_cust_o: ['📋 고객 분류표', '📋 ตารางลูกค้า', '📋 Customers'],
    v2_tab_rev_o: ['📈 매출·셀러', '📈 ยอดขาย·ผู้ขาย', '📈 Sales'],
    v2_tab_live_s: ['📊 요약', '📊 ใบสรุปยอดสด', '📊 Live'],
    v2_tab_cust_s: ['📋 고객표', '📋 ตารางลูกค้า', '📋 Customers'],
    v2_today: ['오늘 매출', 'ยอดขายวันนี้', "Today's sales"],
    /* ── v39: 상단 날짜 달력 · 날짜별 보기 ── */
    v2_day_sales_fmt: ['{d} 매출', 'ยอดขาย {d}', '{d} sales'],
    /* ── v40: 상단 고정 실시간 매출 바 ── */
    v2_salebar_sub: ['{n}건 · {m}명', '{n} รายการ · {m} คน', '{n} items · {m} customers'],
    v2_salebar_aria: ['{d} · {a} · {s} — 실시간 탭 열기', '{d} · {a} · {s} — เปิดแท็บสรุปยอดสด', '{d} · {a} · {s} — open the Live tab'],
    v2_datebar_aria: ['날짜 바꾸기', 'เปลี่ยนวันที่', 'Change date'],
    v2_cal_title: ['날짜 선택', 'เลือกวันที่', 'Pick a date'],
    v2_cal_prev: ['이전 달', 'เดือนก่อน', 'Previous month'],
    v2_cal_next: ['다음 달', 'เดือนถัดไป', 'Next month'],
    v2_cal_close: ['닫기', 'ปิด', 'Close'],
    v2_cal_today: ['오늘', 'วันนี้', 'Today'],
    v2_cal_yday: ['어제', 'เมื่อวาน', 'Yesterday'],
    v2_cal_other: ['다른 날짜', 'วันที่อื่น', 'Other date'],
    v2_cal_go: ['이동', 'ไป', 'Go'],
    v2_cal_n: ['{n}건', '{n} รายการ', '{n} items'],
    v2_entry_date: ['입력일', 'วันที่บันทึก', 'Entry date'],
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
    v2_f_tt: ['틱톡', 'TikTok', 'TikTok'],
    v2_f_fb: ['페북', 'Facebook', 'Facebook'],
    v2_seller: ['셀러', 'ผู้ขาย', 'Seller'],
    v2_add: ['＋ 등록', '＋ เพิ่มในใบสรุปยอด', '＋ Add'],
    v2_recent: ['🧾 최근 내역', '🧾 เพิ่งลงล่าสุด', 'Recent'],
    v2_recent_n: ['{n}건', '{n} รายการ', '{n} items'],
    v2x_h_no: ['번호', 'รหัส', 'No.'],
    v2x_h_tt: ['틱톡', 'TikTok', 'TikTok'],
    v2x_h_fb: ['페북', 'Facebook', 'Facebook'],
    v2x_h_seller: ['셀러', 'ผู้ขาย', 'Seller'],
    v2x_h_price: ['가격', 'ราคา', 'Price'],
    v2x_hint: ['✏️ 칸을 누르면 바로 고쳐져요 · 위아래로 넘기면 전부 보여요', '✏️ แตะช่องเพื่อแก้ · เลื่อนขึ้นลงดูทั้งหมด', '✏️ Tap a cell to edit · scroll for all'],
    v2x_sum: ['합계 {n}건', 'รวม {n} รายการ', 'Total {n}'],
    v2x_saved: ['✅ 저장했어요', '✅ บันทึกแล้ว', '✅ Saved'],
    v2x_bad_price: ['가격을 다시 확인해 주세요', 'ตรวจราคาอีกครั้ง', 'Check the price again'],
    v2_search_o: ['이름 찾기 — 남딴 / 깐야 / น้ำ ตาล', 'ค้นหาชื่อ — ไทย / เกาหลี / ไอดี', 'Find — Thai / Korean / ID'],
    v2_search_s: ['손님 이름 / 틱톡 이름', 'ชื่อลูกค้า / ชื่อ TikTok', 'Customer / TikTok name'],
    v2_tip_o: ['<b>깐야 · 제뎃 · 아이스</b> 처럼 한국어 발음으로 쳐도, 태국어로 쳐도, 페북·틱톡 아이디로 쳐도 바로 찾아요',
      '<b>깐야 · 제뎃</b> พิมพ์ชื่อเกาหลี ไทย หรือไอดี TikTok ก็เจอ', 'Search by Korean sound, Thai, or TikTok/Facebook ID'],
    v2_tip_s: ['태국어 이름이나 틱톡 이름으로 찾아요', 'พิมพ์ชื่อภาษาไทย หรือชื่อ TikTok ก็เจอ', 'Search by Thai name or TikTok name'],
    v2_f_all: ['전체', 'ทั้งหมด', 'All'],
    v2_f_todo: ['분류 전', 'ยังไม่คัด', 'Not sorted'],
    v2_f_unpaid: ['미입금', 'ยังไม่โอน', 'Unpaid'],
    v2_f_keep: ['📦 보류·킵', '📦 ค้าง/เก็บ', '📦 Held'],
    v2_shown: ['{n}명 보임', 'เห็น {n} คน', '{n} shown'],
    v2_copy: ['📋 정산 문구 복사', '📋 คัดลอกข้อความสรุป', '📋 Copy summary'],
    v2_keep_b: ['📦 보류', '📦 เก็บไว้', '📦 Hold'],
    v2_cancel_b: ['🚫 취소', '🚫 ยกเลิก', '🚫 Cancel'],
    v2x_pack: ['✅ 상품분류완료', '✅ คัดเสร็จ', '✅ Sorted'],
    v2x_pack_on: ['✓ 상품분류완료', '✓ คัดเสร็จ', '✓ Sorted'],
    v2x_copy: ['📋 문구 복사', '📋 คัดลอก', '📋 Copy'],
    v2x_msg_btn: ['✏️ 고정멘트 수정', '✏️ แก้ข้อความคงที่', '✏️ Edit fixed note'],
    v2x_msg_t: ['✏️ 고정멘트 — 정산 문구 맨 아래에 붙어요', '✏️ ข้อความคงที่ — ต่อท้ายข้อความสรุป', '✏️ Fixed note — appended to the summary'],
    v2x_msg_h: ['계좌·안내 문구를 고쳐 두면 「📋 페북 복사」할 때마다 그대로 붙어요', 'แก้ข้อความโอน/แจ้งเตือน แล้วจะติดไปทุกครั้งที่คัดลอก', 'Shown every time you copy a summary'],
    v2x_msg_save: ['💾 저장', '💾 บันทึก', '💾 Save'],
    v2x_msg_cancel: ['취소', 'ยกเลิก', 'Cancel'],
    v2x_msg_empty: ['아직 없음', 'ยังไม่มี', 'Empty'],
    v2x_msg_saved: ['✅ 고정멘트를 저장했어요', '✅ บันทึกข้อความคงที่แล้ว', '✅ Fixed note saved'],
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
    v2_bar_live: ['📊 요약', '📊 ใบสรุป', '📊 Summary'],
    v2_bar_seller: ['▤ 셀러 정산 보드', '▤ ใบสรุปผู้ขาย', '▤ Seller statement'],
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
    v2_bd_unpaid: ['미입금', 'ยังไม่โอน', 'Unpaid'],

    /* ── 📈 매출·셀러 (사장님 3번 탭 — 시안 work/_dream_sales_preview) ── */
    rv_today_lb: ['오늘 매출', 'ยอดขายวันนี้', "Today's sales"],
    rv_all_sales: ['전체 매출', 'ยอดขายทั้งหมด', 'All sales'],
    rv_all: ['전체', 'ทั้งหมด', 'All'],
    rv_sel_seller_aria: ['셀러 선택', 'เลือกผู้ขาย', 'Choose seller'],
    rv_short_man: ['만', 'K', 'K'],
    rv_short_eok: ['억', 'M', 'M'],
    rv_wd: ['월,화,수,목,금,토,일', 'จ.,อ.,พ.,พฤ.,ศ.,ส.,อา.', 'Mon,Tue,Wed,Thu,Fri,Sat,Sun'],
    rv_months: ['1월,2월,3월,4월,5월,6월,7월,8월,9월,10월,11월,12월',
      'ม.ค.,ก.พ.,มี.ค.,เม.ย.,พ.ค.,มิ.ย.,ก.ค.,ส.ค.,ก.ย.,ต.ค.,พ.ย.,ธ.ค.',
      'Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec'],
    rv_ym_fmt: ['{y}년 {m}', '{m} {y}', '{m} {y}'],
    rv_md_fmt: ['{m} {d}일', '{d} {m}', '{m} {d}'],
    rv_range_same: ['{m} {d1}일 ~ {d2}일', '{d1}–{d2} {m}', '{m} {d1}–{d2}'],
    rv_range_diff: ['{m1} {d1}일 ~ {m2} {d2}일', '{d1} {m1} ~ {d2} {m2}', '{m1} {d1} – {m2} {d2}'],
    rv_range_clear: ['기간 해제', 'ยกเลิกช่วงวันที่', 'Clear range'],
    rv_prev_m: ['전달', 'เดือนก่อน', 'Previous month'],
    rv_next_m: ['다음달', 'เดือนถัดไป', 'Next month'],
    rv_cal_hint: ['날짜를 누르면 정산표 · 서로 다른 두 날짜를 누르면 기간 매출',
      'แตะวันที่เพื่อดูตารางสรุป · แตะสองวันต่างกันเพื่อดูยอดช่วงวันที่',
      'Tap a date for the table · tap two different dates for a range'],
    /* ── v38: AI 어드민 돌아가기 안내 ── */
    v2_adm_note: ['🤖 AI 어드민 화면이에요 · 위 탭을 누르거나 돌아가기를 눌러요', '🤖 หน้าจอ AI แอดมิน · กดแท็บด้านบนหรือปุ่มย้อนกลับ', '🤖 AI admin screen · tap a top tab or Back'],
    v2_adm_back: ['← 돌아가기', '← ย้อนกลับ', '← Back'],
    rv_sub_one: ['<b>{n}</b>건 · 손님 <b>{m}</b>명', '<b>{n}</b> รายการ · ลูกค้า <b>{m}</b> คน', '<b>{n}</b> items · <b>{m}</b> customers'],
    rv_sub_all: ['총 <b>{n}</b>건 · 손님 <b>{m}</b>명', 'รวม <b>{n}</b> รายการ · ลูกค้า <b>{m}</b> คน', 'Total <b>{n}</b> items · <b>{m}</b> customers'],
    rv_sub_range: ['<b>{d}</b>일 · <b>{n}</b>건 · 손님 <b>{m}</b>명', '<b>{d}</b> วัน · <b>{n}</b> รายการ · ลูกค้า <b>{m}</b> คน', '<b>{d}</b> days · <b>{n}</b> items · <b>{m}</b> customers'],
    rv_no_date: ['달력에서 날짜를 누르면 그날 매출과 판매정산표가 보여요',
      'แตะวันที่ในปฏิทินเพื่อดูยอดขายและตารางสรุปการขาย',
      'Tap a date on the calendar to see sales and the settlement table'],
    rv_no_sales_day: ['이 날은 매출이 없어요', 'วันนี้ไม่มียอดขาย', 'No sales on this day'],
    rv_tbl_title: ['판매정산표', 'ตารางสรุปการขาย', 'Sales table'],
    rv_tbl_range: ['기간 판매정산표', 'ตารางสรุปช่วงวันที่', 'Period sales table'],
    rv_h_no: ['번호', 'รหัส', 'No.'],
    rv_h_cust: ['손님', 'ลูกค้า', 'Customer'],
    rv_sum_total: ['합계 {n}건', 'รวม {n} รายการ', 'Total {n} items'],
    rv_day_n: ['{n}일', '{n} วัน', '{n} days'],
    rv_wk_now: ['이번 주', 'สัปดาห์นี้', 'This week'],
    rv_week_n: ['{n}주차', 'สัปดาห์ {n}', 'Week {n}'],
    rv_month_sales_fmt: ['{m} 매출', 'ยอดขาย {m}', '{m} sales'],
    rv_fee_title: ['💰 수수료 계산기', '💰 เครื่องคิดค่าคอม', '💰 Fee calculator'],
    rv_fee_tag: ['수수료율 직접 입력', 'กรอกค่าคอมเอง', 'Enter rates manually'],
    rv_fee_week_fmt: ['주급 기준 · {wk} / 월급 기준 · {m} 전체',
      'ค่าจ้างรายสัปดาห์ · {wk} / ค่าจ้างรายเดือน · {m} ทั้งเดือน',
      'Weekly · {wk} / Monthly · {m} all'],
    rv_wk_name_fmt: ['{m} {n}주차 ({r})', 'สัปดาห์ที่ {n} เดือน {m} ({r})', 'Week {n} of {m} ({r})'],
    rv_fee_lb: ['수수료', 'ค่าคอม', 'Fee'],
    rv_pay_w: ['주급', 'รายสัปดาห์', 'Weekly'],
    rv_pay_m: ['월급', 'รายเดือน', 'Monthly'],
    rv_sum_w: ['주급 합계', 'รวมรายสัปดาห์', 'Weekly total'],
    rv_sum_m: ['월급 합계', 'รวมรายเดือน', 'Monthly total'],
    rv_rate_aria: ['{name} 수수료 %', 'ค่าคอม {name} %', '{name} fee %'],
    rv_old_fold: ['⚙️ 셀러 설정 · 기간 검색 · 판매 목록', '⚙️ ตั้งค่าผู้ขาย · ค้นหาช่วงวัน · รายการขาย', '⚙️ Seller settings · date search · sales list'],
    rv_seller_mgmt: ['👥 셀러 관리', '👥 จัดการผู้ขาย', '👥 Manage sellers'],
    rv_seller_add: ['＋ 셀러 등록', '＋ เพิ่มผู้ขาย', '＋ Add seller'],
    rv_seller_del: ['🗑 셀러 삭제', '🗑 ลบผู้ขาย', '🗑 Delete seller'],
    rv_seller_add_ph: ['새 셀러 이름', 'ชื่อผู้ขายใหม่', 'New seller name'],
    rv_seller_ok: ['등록', 'เพิ่ม', 'Add'],
    rv_cancel: ['취소', 'ยกเลิก', 'Cancel'],
    rv_seller_need_name: ['셀러 이름을 넣어 주세요', 'กรุณากรอกชื่อผู้ขาย', 'Enter a seller name'],
    rv_seller_dup: ['이미 있는 셀러 이름이에요', 'มีชื่อผู้ขายนี้อยู่แล้ว', 'That seller name already exists'],
    rv_seller_added: ['{name} 셀러를 등록했어요', 'เพิ่มผู้ขาย {name} แล้ว', 'Seller {name} added'],
    rv_seller_deleted: ['{name} 셀러를 삭제했어요 · 아래에서 복구할 수 있어요', 'ลบผู้ขาย {name} แล้ว · กู้คืนได้ด้านล่าง', 'Seller {name} deleted · restore below'],
    rv_seller_restored: ['{name} 셀러를 복구했어요', 'กู้คืนผู้ขาย {name} แล้ว', 'Seller {name} restored'],
    rv_seller_del_q: ['{name} 셀러를 삭제할까요?', 'ลบผู้ขาย {name} ใช่ไหม', 'Delete seller {name}?'],
    rv_seller_del_note: ['지난 매출 기록은 그대로 남고, 셀러 목록과 계산기에서만 빠져요. 나중에 복구할 수 있어요.',
      'ยอดขายเดิมยังอยู่ครบ · แค่หายจากรายชื่อผู้ขายและเครื่องคิดค่าคอม กู้คืนได้ภายหลัง',
      'Past sales stay · removed from the seller list and calculator only. You can restore later.'],
    rv_seller_del_ok: ['삭제', 'ลบ', 'Delete'],
    rv_seller_restore_b: ['↩️ 복구', '↩️ กู้คืน', '↩️ Restore'],
    rv_seller_deleted_list: ['삭제한 셀러', 'ผู้ขายที่ลบแล้ว', 'Deleted sellers'],
    rv_seller_base: ['기본', 'หลัก', 'Default'],
    rv_deleted_tag: ['(삭제됨)', '(ลบแล้ว)', '(deleted)'],

    /* ── 🧾 v35: 고객 정산서 보드 — 2열 영수증 · 페북 복사 · 보류→취소→복구 · AI정산서 보내기 ── */
    v2_search_board: ['이름 · 틱톡 · 페이스북 · 번호 검색', 'ค้นหาชื่อ · TikTok · Facebook · รหัสสินค้า', 'Name · TikTok · Facebook · item no.'],
    id_tt: ['틱톡', 'ติ๊กต็อก', 'TikTok'],
    id_fb: ['페이스북', 'เฟซบุ๊ก', 'Facebook'],
    id_fb_copy: ['📋 복사', '📋 คัดลอก', '📋 Copy'],
    id_fb_copy_aria: ['페이스북 아이디 복사: {id}', 'คัดลอกชื่อ Facebook: {id}', 'Copy Facebook name: {id}'],
    id_fb_copied_msg: ['📋 페이스북 아이디 복사됨', '📋 คัดลอกชื่อ Facebook แล้ว', '📋 Facebook name copied'],
    fb_copy: ['📋 페북발송복사', '📋 คัดลอกส่ง FB', '📋 Copy FB message'],
    fbmsg_head: ['드림스튜디오 정산서', 'สรุปยอด DREAM STUDIO', 'DREAM STUDIO summary'],
    fbmsg_tt: ['틱톡', 'TikTok', 'TikTok'],
    fbmsg_fb: ['페이스북', 'Facebook', 'Facebook'],
    fbmsg_ship: ['택배비', 'ค่าจัดส่ง', 'Shipping'],
    fbmsg_total: ['총합', 'ยอดรวม', 'Total'],
    fbmsg_copied: ['✅ 복사됨', '✅ คัดลอกแล้ว', '✅ Copied'],
    fbmsg_copied_msg: ['📋 페북 복사 완료 — 메신저에 붙여넣기 하세요', '📋 คัดลอกสำหรับ Facebook แล้ว — วางใน Messenger ได้เลย', '📋 Copied for Facebook — paste in Messenger'],
    fbmsg_copy_fail: ['복사하지 못했어요 · 다시 눌러 주세요', 'คัดลอกไม่สำเร็จ · ลองอีกครั้ง', 'Copy failed · try again'],
    ai_restore_b: ['↩️ 복구', '↩️ กู้คืน', '↩️ Restore'],
    ai_bd_cancel: ['🚫 취소', '🚫 ยกเลิก', '🚫 Cancelled'],
    ai_btn: ['🤖 AI 대행발송', '🤖 ส่งด้วย AI', '🤖 AI send'],
    ai_btn_queued: ['⏳ 발송대기', '⏳ รอส่ง', '⏳ Queued'],
    ai_btn_sent: ['✅ 발송완료', '✅ ส่งแล้ว', '✅ Sent'],
    ai_btn_failed: ['⚠️ 재발송', '⚠️ ส่งอีกครั้ง', '⚠️ Resend'],
    ai_st_sent: ['✅ 발송완료', '✅ ส่งแล้ว', '✅ Sent'],
    ai_st_failed: ['⚠️ 발송실패', '⚠️ ส่งไม่สำเร็จ', '⚠️ Failed'],
    ai_st_queued: ['⏳ 발송대기', '⏳ รอส่ง', '⏳ Queued'],
    ai_f_all: ['전체', 'ทั้งหมด', 'All'],
    ai_f_sent: ['✅ 발송완료', '✅ ส่งแล้ว', '✅ Sent'],
    ai_f_failed: ['⚠️ 발송실패', '⚠️ ส่งไม่สำเร็จ', '⚠️ Failed'],
    ai_f_queued: ['⏳ 발송대기', '⏳ รอส่ง', '⏳ Queued'],
    ai_sel_all: ['모두선택', 'เลือกทั้งหมด', 'Select all'],
    ai_sel_aria: ['선택', 'เลือก', 'Select'],
    ai_bulk: ['🤖 선택 일괄 AI 대행발송', '🤖 เลือกแล้วส่งด้วย AI ทั้งหมด', '🤖 Send selected via AI'],
    ai_bulk_s: ['🤖 일괄 AI정산서 보내기', '🤖 ส่งด้วย AI หลายคน', '🤖 AI send'],
    ai_queued_msg: ['⏳ AI 대행발송 대기열에 넣었어요', '⏳ ใส่คิวส่งด้วย AI แล้ว', '⏳ Added to the AI send queue'],
    ai_bulk_done: ['⏳ {n}명 AI 대행발송 대기열에 넣었어요', '⏳ ใส่คิวส่งด้วย AI {n} คนแล้ว', '⏳ Added {n} to the AI send queue'],
    ai_already_queued: ['⏳ 이미 발송 대기 중이에요', '⏳ อยู่ในคิวส่งแล้ว', '⏳ Already queued'],
    ai_already_sent: ['✅ 이미 발송완료된 정산서예요', '✅ ส่งใบสรุปนี้แล้ว', '✅ Already sent'],
    ai_fail_req: ['⚠️ 요청을 보내지 못했어요 · 연결을 확인해 주세요', '⚠️ ส่งคำขอไม่สำเร็จ · ตรวจการเชื่อมต่อ', '⚠️ Could not send the request · check connection'],
    ai_no_sel: ['선택된 고객이 없어요', 'ยังไม่ได้เลือก', 'No customer selected'],

    /* 기존 ds2.js 가 쓰는데 사전에 빠져 있던 키 (지난 날짜 보기 중 새 판매 등록 안내) */
    dl_arch_note: ['지난 날짜 기록을 보는 중이에요 — 새 판매는 오늘 날짜에 넣어 주세요',
      'กำลังดูข้อมูลวันเก่า · การขายใหม่จะบันทึกเป็นวันนี้',
      'Viewing a past day — new sales go to today'],

    /* ── 🏷️ v41: 셀러 알약 · 행 셀러 바꾸기(#N번부터 끝까지) · 셀러 관리 시트 ── */
    v2_plus_aria: ['셀러 추가 · 삭제', 'เพิ่ม · ลบผู้ขาย', 'Add · remove sellers'],
    v2sl_row_aria: ['{no}번 셀러 {name} · 눌러서 바꾸기', 'ผู้ขาย رقم {no} คือ {name} · แตะเพื่อเปลี่ยน', '#{no} seller {name} · tap to change'],
    v2sl_row_aria_none: ['{no}번 셀러 없음 · 눌러서 바꾸기', 'رقم {no} ยังไม่มีผู้ขาย · แตะเพื่อเปลี่ยน', '#{no} no seller · tap to change'],
    v2sl_pop_ttl: ['{no}번 셀러 바꾸기', 'เปลี่ยนผู้ขาย رقم {no}', 'Change seller · #{no}'],
    v2sl_no_name: ['이름 없음', 'ไม่มีชื่อ', 'No name'],
    v2sl_lab_pick: ['바꿀 셀러', 'ผู้ขายที่จะเปลี่ยน', 'New seller'],
    v2sl_lab_scope: ['적용 범위', 'ขอบเขตที่ใช้', 'Apply to'],
    v2sl_scope_from: ['#{no}번부터 끝까지', 'ตั้งแต่ #{no} ถึงท้ายสุด', 'From #{no} to end'],
    v2sl_scope_only: ['이 1줄만', 'เฉพาะแถวนี้', 'Just this row'],
    v2sl_head_from: ['#{no}번부터 끝까지 {n}건', 'ตั้งแต่ #{no} ถึงท้ายสุด {n} รายการ', 'From #{no} to end · {n} items'],
    v2sl_head_one: ['{no}번 1줄', 'แถว {no} 1 รายการ', 'Row #{no} only'],
    v2sl_apply_fmt: ['{head} → {name}{ro} 바꾸기', 'เปลี่ยน {head} → {name}', 'Change {head} → {name}'],
    v2sl_apply_same: ['{head} · 이미 {name}', '{head} · เป็น {name} อยู่แล้ว', '{head} · already {name}'],
    v2sl_toast_from: ['#{no}번부터 끝까지 {name}{ro} 바꿨어요', 'เปลี่ยนตั้งแต่ #{no} ถึงท้ายสุดเป็น {name} แล้ว', 'Changed #{no}–end to {name}'],
    v2sl_toast_one: ['{no}번 한 줄 {name}{ro} 바꿨어요', 'เปลี่ยนแถว {no} เป็น {name} แล้ว', 'Changed row {no} to {name}'],
    v2sl_undo: ['↩️ 복구', '↩️ กู้คืน', '↩️ Undo'],
    v2sl_restored: ['되돌렸어요', 'ย้อนกลับแล้ว', 'Undone'],
    v2sl_mng_open: ['⚙ 셀러 관리 (추가 · 삭제)', '⚙ จัดการผู้ขาย (เพิ่ม · ลบ)', '⚙ Manage sellers'],
    v2sl_sheet_ttl: ['🏷️ 셀러 관리', '🏷️ จัดการผู้ขาย', '🏷️ Manage sellers'],
    v2sl_sum_fmt: ['{d} · {n}건 · {amt}', '{d} · {n} รายการ · {amt}', '{d} · {n} items · {amt}'],
    v2sl_name_ph: ['셀러 이름 (예: 미니)', 'ชื่อผู้ขาย (เช่น มินิ)', 'Seller name (e.g. mini)'],
    v2sl_add: ['＋ 추가', '＋ เพิ่ม', '＋ Add'],
    v2sl_empty: ['등록된 셀러가 없어요 — 위에서 이름을 넣고 ＋ 추가', 'ยังไม่มีผู้ขาย — พิมพ์ชื่อด้านบนแล้วกด ＋ เพิ่ม', 'No sellers yet — type a name above and tap ＋ Add'],
    v2sl_del: ['× 삭제', '× ลบ', '× Delete'],
    v2sl_del_aria: ['{name} 셀러 삭제', 'ลบผู้ขาย {name}', 'Delete seller {name}'],
    v2sl_base: ['기본', 'ค่าเริ่มต้น', 'Default'],
    v2sl_deleted_badge: ['삭제됨', 'ลบแล้ว', 'Deleted'],
    v2sl_note: ['삭제해도 지난 판매는 그대로 남고, <b>↩️ 복구</b>로 되돌릴 수 있어요.', 'แม้ลบแล้วยอดขายเดิมยังอยู่ และกด <b>↩️ กู้คืน</b> ได้', 'Past sales stay after deleting · restore with <b>↩️ Undo</b>'],
    v2sl_bulk_lb: ['일괄 지정할 셀러', 'ผู้ขายที่จะกำหนดให้ทั้งหมด', 'Seller for all'],
    v2sl_bulk_all: ['이 날짜 전체 {n}건', 'ทั้งหมดของวันนี้ {n} รายการ', 'All {n} items this date'],
    v2sl_bulk_btn: ['이 날짜 전체 {n}건 → {name}', 'ทั้งหมดของวันนี้ {n} รายการ → {name}', 'All {n} items this date → {name}'],
    v2sl_added: ['‘{name}’ 셀러를 추가했어요', 'เพิ่มผู้ขาย ‘{name}’ แล้ว', 'Added seller “{name}”'],
    v2sl_restored_seller: ['‘{name}’ 셀러를 되돌렸어요', 'กู้คืนผู้ขาย ‘{name}’ แล้ว', 'Restored seller “{name}”'],
    v2sl_need_name: ['셀러 이름을 넣어 주세요', 'กรุณากรอกชื่อผู้ขาย', 'Enter a seller name'],
    v2sl_dup: ['이미 있는 셀러 이름이에요', 'มีชื่อผู้ขายนี้อยู่แล้ว', 'That seller name already exists'],
    v2sl_deleted: ['‘{name}’ 셀러를 삭제했어요', 'ลบผู้ขาย ‘{name}’ แล้ว', 'Deleted seller “{name}”'],
    v2sl_bulk_toast: ['이 날짜 {n}건 → {name}{ro} 바꿨어요', 'เปลี่ยนทั้งหมดของวันนี้ {n} รายการเป็น {name} แล้ว', 'Changed all {n} items this date to {name}'],
    v2sl_no_seller: ['셀러를 먼저 추가해 주세요', 'เพิ่มผู้ขายก่อนนะ', 'Add a seller first'],
    v2sl_qty: ['{n}건 · {p}%', '{n} รายการ · {p}%', '{n} items · {p}%'],

    /* ── v42: 큰 상품갯수 · 큰 #상품번호 · AI 상태 배지 · 확인 필요 체크 ── */
    v2_cnt_pre: ['총', 'ทั้งหมด ', ''],
    v2_cnt_unit: ['개', ' ชิ้น', ' items'],
    v2_ai_paid: ['🤖 AI 입금완료', '🤖 AI โอนแล้ว', '🤖 AI Paid'],
    v2_ai_check: ['⚠️ AI 입금확인필요', '⚠️ AI ต้องตรวจการโอน', '⚠️ AI Check deposit'],
    v2_ai_deli: ['📦 택배요청', '📦 ขอจัดส่ง', '📦 Ship request'],
    v2_ai_none: ['🤖 AI 입금없음', '🤖 AI ไม่พบการโอน', '🤖 AI No deposit'],
    v2_need_h: ['확인 필요', 'ต้องตรวจสอบ', 'Needs check'],
    v2_need_all: ['확인 완료', 'ตรวจสอบแล้ว', 'Checked'],
    v2_need_unit: ['건', ' รายการ', ''],
    v2_need_sub: ['아래에서 체크', 'ติ๊กด้านล่าง', 'Tick below'],
    v2_need_sub_n: ['✓ {n}건 확인함', '✓ ตรวจแล้ว {n}', '✓ {n} checked'],
    v2_need_sub_all: ['모두 체크했어요', 'ตรวจครบแล้ว', 'All checked'],
    v2_need_tag_dep: ['입금', 'โอน', 'Deposit'],
    v2_need_zero: ['0원 상품 — 가격 확인', 'สินค้า 0 วอน — ตรวจราคา', '0 won item — check price'],
    v2_need_flag: ['확인 필요 표시', 'มีเครื่องหมายต้องตรวจ', 'Flagged for check'],
    v2_need_ai_check: ['AI 입금확인필요 — {note}', 'AI ต้องตรวจการโอน — {note}', 'AI deposit check — {note}'],
    v2_need_ai_check_basic: ['AI 입금확인필요 — 완료화면·거래번호 확인', 'AI ต้องตรวจการโอน — ตรวจภาพยืนยัน/เลขรายการ', 'AI deposit check — verify slip/transaction no.'],
    v2_need_ai_none: ['미입금 — AI가 입금 못 찾음', 'ยังไม่โอน — AI ไม่พบการโอน', 'Unpaid — AI found no deposit'],
    v2_need_aria: ['확인 필요 항목 체크', 'ติ๊กที่ต้องตรวจสอบ', 'Check to confirm'],

    /* ── v43: CS/AI 배지 제거 · 0원 가격 확인 알약 · 선택 N명 일괄 AI 대행발송 ── */
    v2_zero_warn: ['⚠️ 가격 확인', '⚠️ ตรวจราคา', '⚠️ Check price'],
    v2_bulk_pre: ['🤖 선택 ', '🤖 เลือก ', '🤖 Send '],
    v2_bulk_unit: ['명', ' คน', ''],
    v2_bulk_post: [' 일괄 AI 대행발송', ' ส่งด้วย AI ทั้งหมด', ' selected via AI'],

    /* ── v45: AI 대행발송 결과 — 미전송(실패·후보 선택) 맨 위 정렬 · 요약 바 · 후보 선택 ── */
    v45_sum_aria: ['AI 발송 결과 요약', 'สรุปผลการส่งด้วย AI', 'AI send result summary'],
    v45_unsent_n: ['⚠️ 미전송 {n}명', '⚠️ ยังไม่ส่ง {n} คน', '⚠️ Not sent {n}'],
    v45_unsent_sub: ['맨 위에 모아 둠', 'รวมไว้ด้านบน', 'Moved to top'],
    v45_sent_n: ['✅ 발송 완료 {n}명', '✅ ส่งแล้ว {n} คน', '✅ Sent {n}'],
    v45_sent_sub: ['접어 둠', 'พับเก็บไว้', 'Collapsed'],
    v45_sent_bar: ['✅ 발송 완료 ({n}명)', '✅ ส่งแล้ว ({n} คน)', '✅ Sent ({n})'],
    v45_open: ['펼치기 ▾', 'กางออก ▾', 'Expand ▾'],
    v45_close: ['접기 ▴', 'พับเก็บ ▴', 'Collapse ▴'],
    v45_badge_fail: ['발송 실패', 'ส่งไม่สำเร็จ', 'Send failed'],
    v45_badge_cand: ['후보 선택 필요', 'ต้องเลือกห้องแชท', 'Pick a chat'],
    v45_r_noroom: ['방 못 찾음', 'ไม่พบห้องแชท', 'Chat not found'],
    v45_r_noroom_desc: ['페북 채널에서 방을 찾지 못했어요', 'ไม่พบห้องแชทในช่อง Facebook', 'Could not find the chat in Facebook'],
    v45_r_limit: ['24시간 제한', 'จำกัด 24 ชั่วโมง', '24h limit'],
    v45_r_limit_desc: ['페북 메시지 제한에 걸려 있어요', 'ติดข้อจำกัดการส่งข้อความของ Facebook', 'Facebook message limit is active'],
    v45_r_left: ['방 나감', 'ออกจากห้องแล้ว', 'Left the chat'],
    v45_r_left_desc: ['손님이 채팅방을 나갔어요', 'ลูกค้าออกจากห้องแชทแล้ว', 'The customer left the chat'],
    v45_r_cand_n: ['동명이인 {n}명', 'ชื่อซ้ำ {n} คน', 'Same name {n}'],
    v45_r_cand_desc: ['같은 이름 방 {n}개 중에서 골라 주세요', 'เลือกจากห้องที่ชื่อเหมือนกัน {n} ห้อง', 'Pick one of the {n} same-name chats'],
    v45_r_fail: ['발송 실패', 'ส่งไม่สำเร็จ', 'Send failed'],
    v45_r_fail_desc: ['AI가 정산서를 보내지 못했어요', 'AI ส่งใบสรุปไม่สำเร็จ', 'AI could not send the summary'],
    v45_resend: ['🔄 다시 보내기', '🔄 ส่งอีกครั้ง', '🔄 Send again'],
    v45_pick: ['후보 선택', 'เลือกห้อง', 'Pick chat'],
    v45_copy: ['📋 페북복사', '📋 คัดลอกส่ง FB', '📋 Copy FB'],
    v45_hint: ['위 {u}명만 먼저 처리하면 나머지 {s}명은 이미 발송 완료예요', 'จัดการ {u} คนด้านบนก่อน อีก {s} คนส่งแล้ว', 'Handle the top {u} first — the other {s} are already sent'],
    v45_hint_only: ['위 {u}명만 먼저 처리하면 돼요', 'จัดการ {u} คนด้านบนก่อนก็พอ', 'Just handle the top {u} first'],
    v45_pick_toast: ['⏳ {room} 방으로 다시 보내요', '⏳ ส่งอีกครั้งเข้าห้อง {room}', '⏳ Sending again to {room}'],
    v45_pick_ttl: ['어느 방으로 보낼까요?', 'จะส่งเข้าห้องไหน?', 'Which chat should we send to?'],
    v45_pick_sub: ['{name} · 같은 이름 방 {n}개', '{name} · ห้องชื่อซ้ำ {n} ห้อง', '{name} · {n} same-name chats'],
    v45_pick_aria: ['{room} 방으로 보내기', 'ส่งเข้าห้อง {room}', 'Send to {room}'],
    v45_pick_cancel: ['닫기', 'ปิด', 'Close']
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
  var Q = { q: '', filter: 'all', open: {}, sel: {}, ai: 'all', pos: {}, posNext: 0, v45Open: false, v45Date: '' };
  var lastMainTab = 'live';   /* v38 — AI 어드민에서 돌아갈 때 위 3탭 중 어디를 활성으로 보여 줄지 */
  var OWNER_DEFAULT_PIN = '3535';

  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsPut(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ── v38 — 직원 빠른 입력 초안 (ds_ui_v1 / 테스트 ds_test_ui_v1 분리) ──
     #v2No · #v2Tt · #v2Fb · #v2Amt · saleDate · 셀러 칩(SEL_SELLER) 을 입력 즉시 저장하고
     새로고침 뒤 복원한다. 추가 등록에 성공했을 때만 비운다. */
  var QDRAFT_KEY = TEST ? 'ds_test_ui_v1' : 'ds_ui_v1';
  var QDRAFT_IDS = ['v2No', 'v2Tt', 'v2Fb', 'v2Amt'];
  function qdRead() {
    try {
      var raw = (typeof STORE_GC !== 'undefined' && STORE_GC && STORE_GC.hydrated && STORE_GC.hydrated[QDRAFT_KEY] != null)
        ? STORE_GC.hydrated[QDRAFT_KEY] : localStorage.getItem(QDRAFT_KEY);
      var o = JSON.parse(raw || '{}');
      return (o && typeof o === 'object') ? o : {};
    } catch (e) { return {}; }
  }
  function qdSave() {
    try {
      var o = qdRead(); o.draft = o.draft || {};
      QDRAFT_IDS.forEach(function (id) { var e = byId(id); if (e) o.draft[id] = String(e.value == null ? '' : e.value); });
      var sd = byId('saleDate'); if (sd) o.draft.saleDate = String(sd.value || '');
      if (SEL_SELLER) o.draft.saleSeller = SEL_SELLER;
      o.at = Date.now();
      var raw = JSON.stringify(o);
      /* v41 — 꽉 찼으면 lsSetRaw 의 안전 정리 경로로 저장, 그래도 안 되면 메모리 사본 */
      var done = (typeof window.lsSetRaw === 'function') ? window.lsSetRaw(QDRAFT_KEY, raw) : false;
      if (!done) { try { localStorage.setItem(QDRAFT_KEY, raw); done = true; } catch (e2) {} }
      if (!done && typeof STORE_GC !== 'undefined' && STORE_GC) STORE_GC.hydrated[QDRAFT_KEY] = raw;
    } catch (e) {}
  }
  function qdRestore() {
    var d = qdRead().draft || {};
    QDRAFT_IDS.forEach(function (id) { var e = byId(id); if (e && d[id] !== undefined && d[id] !== null) e.value = String(d[id]); });
    var sd = byId('saleDate'); if (sd && /^\d{4}-\d{2}-\d{2}$/.test(String(d.saleDate || ''))) sd.value = String(d.saleDate);
    var sv = d.saleSeller || d.v2Seller || '';
    if (sv) { var ss = byId('saleSeller'); if (ss) ss.value = sv; SEL_SELLER = sv; }
    /* v49 — 자동 저장됐던 입력일(어제 날짜)은 오늘로 되돌린다 (사용자가 직접 고른 날짜만 유지) */
    try { if (typeof window.syncSaleDate === 'function') window.syncSaleDate(); } catch (e) {}
  }

  function el(tag, cls, txt) {    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function byId(id) { return document.getElementById(id); }

  /* ── v39: 보는 날짜(VD) — 상단 달력 · 날짜 바가 함께 쓴다 ──────────────
     보는 날짜는 archiveRec.date(지난 날 마감본 · 마감 기록 없는 날의 실시간 판매 보기)
     또는 오늘이면 오늘로 정해진다. */
  var WD_KO = ['일', '월', '화', '수', '목', '금', '토'];
  var WD_TH = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  var WD_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MON_TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  var MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var VCAL = { month: '' };

  function vdPad(n) { return (n < 10 ? '0' : '') + n; }
  function vdValid(d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')); }
  function vdToday() { return todayStr(); }
  function vdCur() {
    try { if (typeof archiveRec !== 'undefined' && archiveRec && archiveRec.date) return archiveRec.date; } catch (e) {}
    return todayStr();
  }
  function vdShift(d, n) {
    var p = String(d || todayStr()).split('-').map(Number);
    var dt = new Date(p[0], p[1] - 1, p[2] + n);
    return dt.getFullYear() + '-' + vdPad(dt.getMonth() + 1) + '-' + vdPad(dt.getDate());
  }
  function vdAddMonth(ym, delta) {
    var p = String(ym || vdCur().slice(0, 7)).split('-').map(Number);
    var dt = new Date(p[0], p[1] - 1 + delta, 1);
    return dt.getFullYear() + '-' + vdPad(dt.getMonth() + 1);
  }
  function vdLabel(d) {
    if (!vdValid(d)) return '';
    var p = String(d).split('-').map(Number);
    var wd = new Date(p[0], p[1] - 1, p[2]).getDay();
    if (LANG === 'th') return p[2] + ' ' + MON_TH[p[1] - 1] + ' (' + WD_TH[wd] + ')';
    if (LANG === 'en') return MON_EN[p[1] - 1] + ' ' + p[2] + ' (' + WD_EN[wd] + ')';
    return p[1] + '/' + p[2] + ' (' + WD_KO[wd] + ')';
  }
  /* 날짜별 판매 건수 — 마감 기록(sb_daylog_*) + 실시간 판매표(sb_sale_*) 합집합(같은 id 한 번) */
  function vdCounts() {
    var by = {};
    function add(x, d) {
      if (!x || !x.id || !vdValid(d) || x.canceled) return;
      if (typeof saleIsActive === 'function' && !saleIsActive(x)) return;
      if (!by[d]) by[d] = {};
      by[d][x.id] = 1;
    }
    try {
      (typeof getDaylogIndex === 'function' ? getDaylogIndex() : []).forEach(function (d) {
        var rec = getDaylog(d);
        if (rec && rec.sales) rec.sales.forEach(function (x) { add(x, d); });
      });
    } catch (e) {}
    try {
      var td = todayStr();
      getSales(true, true).forEach(function (x) { add(x, x.date || td); });   /* v48 — 달력 날짜별 건수는 전체 날짜 필요 */
    } catch (e) {}
    var out = {};
    Object.keys(by).forEach(function (d) { out[d] = Object.keys(by[d]).length; });
    return out;
  }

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
    /* v39 — 상단 날짜는 누르면 달력이 열리는 버튼 (📅 12/22 (화) ▾) */
    var dt = el('button', 'v2datebtn v2datehd', '');
    dt.type = 'button';
    dt.id = 'v2Date';
    dt.setAttribute('aria-haspopup', 'dialog');
    dt.addEventListener('click', openDatePicker);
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
    /* v38 — 헤더 ☁️ 상태를 누르면 옛 '동기화 상태' 버튼과 같은 상세를 띄운다 */
    cloudWrap.style.cursor = 'pointer';
    cloudWrap.setAttribute('role', 'button');
    cloudWrap.setAttribute('tabindex', '0');
    cloudWrap.addEventListener('click', function () { var sb = byId('syncInfoBtn'); if (sb) sb.click(); });
    cloudWrap.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); var sb = byId('syncInfoBtn'); if (sb) sb.click(); } });

    var first = app.firstChild;
    app.insertBefore(hd, first);
    app.insertBefore(rb, hd.nextSibling);
    app.insertBefore(tabs, rb.nextSibling);

    /* ── v40: 어느 탭에 있든 맨 위에 고정되는 슬림 실시간 매출 바 ──
       선택한 날짜(오늘/지난 날)의 매출 금액 · 건수 · 손님 수를 한 줄로 보여 주고, 누르면 실시간(직원은 요약) 탭으로 */
    var sbar = el('button', 'v2salebar');
    sbar.type = 'button';
    sbar.id = 'v2SaleBar';
    sbar.innerHTML =
      '<span class="v2sb-lb" id="v2SaleBarLb"></span>' +
      '<b class="v2sb-amt" id="v2SaleBarAmt">0</b>' +
      '<span class="v2sb-sub" id="v2SaleBarSub"></span>' +
      '<span class="v2sb-go" aria-hidden="true">›</span>';
    sbar.addEventListener('click', function () {
      if (currentTab !== 'live') v2SwitchTab('live');
      else { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { try { window.scrollTo(0, 0); } catch (e2) {} } }
    });
    app.insertBefore(sbar, app.firstChild);

    UI.title = h1; UI.chip = chip; UI.date = dt; UI.roleTxt = rt; UI.roleBtn = rbtn; UI.tabs = tabs;

    /* ── 실시간 판에 붙는 새 카드 ── */
    var secLive = byId('secLive');
    buildDatePicker();

    /* v40 — 매출 카드(#v2Kpi)는 사장님·직원 모두 본다 (사장님만 배지 없음 · 셀러 정산은 그대로 사장님 전용) */
    var kpi = el('section', 'v2card');
    kpi.id = 'v2Kpi';
    kpi.innerHTML =
      '<div class="v2kpi">' +
      '<div class="v2kpi-l"><span id="v2KpiLb"></span> <span class="d" id="v2KpiDate"></span></div>' +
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

    /* v39 — 매출 요약란(오늘 매출 · 판매수량 · 손님)은 사장님 전용 (직원에게는 숨김) */
    var cnt = el('section', 'v2card v2hid');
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
      '<div class="v2ch v2q-ch"><span id="v2QuickTitle"></span><span class="x" id="v2QuickNote"></span>' +
      '<span class="v2q-sell"><span class="v2q-selllb" id="v2LbSeller"></span><span class="v2q-sellers" id="v2Sellers"></span>' +
      '<button type="button" class="v2q-plus" id="v2SellerPlus" aria-haspopup="dialog">＋</button></span></div>' +
      '<div class="v2q">' +
      '<div class="v2q-fields">' +
      '<div class="v2q-f f-no"><label id="v2LbNo"></label><input id="v2No" type="text" inputmode="numeric" autocomplete="off" /></div>' +
      '<div class="v2q-f f-tt"><label id="v2LbTt"></label><input id="v2Tt" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" /></div>' +
      '<div class="v2q-f f-fb"><label id="v2LbFb"></label><input id="v2Fb" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" /></div>' +
      '<div class="v2q-f f-am"><label id="v2LbPrice"></label><input id="v2Amt" type="text" inputmode="numeric" autocomplete="off" /></div>' +
      '</div>' +
      '<div class="v2q-fbhit" id="v2FbHit"></div>' +
      '<button type="button" class="v2q-add" id="v2AddBtn"></button>' +
      '<div class="v2q-mini"><label><input type="checkbox" id="v2AutoNo" checked /> <span id="v2LbAutoNo"></span></label><span class="v2q-dl" id="v2LbEntryDate"></span><span id="v2DateWrap"></span><button type="button" class="v2q-xls" id="v2QuickXls"></button></div>' +
      '</div>';

    /* 최근 내역 — 엑셀형: 표 머리 + 전체 스크롤 + 칸 눌러 바로 수정 (#18833) */
    var rec = el('section', 'v2card');
    rec.id = 'v2Recent';
    rec.innerHTML =
      '<div class="v2ch"><span id="v2RecentTitle"></span><span style="color:var(--sub);font-weight:800" id="v2RecentN"></span></div>' +
      '<div class="v2x-hint" id="v2XHint"></div>' +
      '<div class="v2x-wrap" id="v2RecList"></div>';

    /* 셀러별 실적 (사장님) */
    var sl = el('section', 'v2card v2owner');
    sl.id = 'v2SellerCard';
    sl.innerHTML = '<div class="v2ch"><span id="v2SellerTitle"></span><span class="x" id="v2SellerBadge"></span></div><div class="v2sl-list" id="v2SellerList"></div>';

    secLive.insertBefore(kpi, secLive.firstChild);
    secLive.insertBefore(cnt, kpi.nextSibling);
    secLive.insertBefore(quick, cnt.nextSibling);
    secLive.insertBefore(rec, quick.nextSibling);
    secLive.insertBefore(sl, rec.nextSibling);
    /* v39 — 요약 탭 맨 위 날짜 바 (📅 날짜 ▾ · 어제 · 오늘) */
    secLive.insertBefore(mkDateBar('v2DateBarLive'), secLive.firstChild);

    /* ── 접힌 도구 (사장님) ── */
    var tools = el('details', 'v2fold v2owner');
    tools.id = 'v2Tools';
    var tsum = el('summary', '', '');
    tsum.id = 'v2ToolsSum';
    var tbody = el('div', 'v2fold-body');
    tools.appendChild(tsum); tools.appendChild(tbody);
    secLive.appendChild(tools);
    /* v38 — 옛 하단 푸터(동기화 상태 · 오늘 엑셀 저장)를 접힌 도구 맨 위로 옮긴다 (고정 바와 겹침 0) */
    var util = el('div', 'v2util');
    util.id = 'v2Util';
    var uSync = el('button', 'v2ubtn', '');
    uSync.type = 'button'; uSync.id = 'v2UtilSync';
    uSync.addEventListener('click', function () { var sb = byId('syncInfoBtn'); if (sb) sb.click(); });
    var uXls = el('button', 'v2ubtn', '');
    uXls.type = 'button'; uXls.id = 'v2UtilXlsx';
    uXls.addEventListener('click', function () { var xb = byId('settleXlsxBtn'); if (xb) xb.click(); });
    util.appendChild(uSync); util.appendChild(uXls);
    tbody.appendChild(util);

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
      '<div class="v2ch"><span id="v2CustTitle"></span><span style="color:var(--sub);font-weight:800" id="v2CustN"></span></div>' +
      '<div class="v2find">' +
      /* ✏️ 고정멘트(계좌·안내 문구) — 검색창 바로 아래에서 보고 고친다 */
      '<div class="v2msg">' +
      '<button type="button" class="v2msg-btn" id="v2MsgBtn"></button>' +
      '<span class="v2msg-pv" id="v2MsgPv"></span>' +
      '</div>' +
      '<div class="v2msg-box" id="v2MsgBox" hidden>' +
      '<div class="v2msg-t" id="v2MsgT"></div>' +
      '<textarea id="v2MsgTa" class="v2msg-ta" rows="4" spellcheck="false"></textarea>' +
      '<div class="v2msg-h" id="v2MsgH"></div>' +
      '<div class="v2msg-acts">' +
      '<button type="button" class="v2msg-cancel" id="v2MsgCancel"></button>' +
      '<button type="button" class="v2msg-save" id="v2MsgSave"></button>' +
      '</div>' +
      '</div>' +
      '<div class="v2find-tip" id="v2Tip"></div>' +
      '<div class="v2chips" id="v2Chips"></div>' +
      '<div class="v2chips v2aichips" id="v2aiChips"></div>' +
      '</div>' +
      '<div class="v2clist" id="v2CustList"></div>' +
      '<div class="v2c-foot"><span id="v2CustFoot"></span></div>';
    secCust.insertBefore(cc, secCust.firstChild);

    /* ── v35: 상단 고정 툴바 — 모두선택 · 선택 일괄 AI정산서 보내기 · 검색 바 ──
       v2CustCard 바깥(별도 카드)에 두어야 position: sticky 가 카드 overflow 에 안 막힌다. */
    var tc = el('section', 'v2card v2toolcard');
    tc.id = 'v2ToolCard';
    tc.innerHTML =
      '<div class="v2tool" id="v2Tool">' +
      '<div class="v2tool-r1">' +
      '<label class="v2tool-all"><input type="checkbox" id="v2SelAll" /><span id="v2SelAllLb"></span></label>' +
      '<button type="button" class="v2tool-bulk" id="v2BulkAi" aria-disabled="true"><span id="v2BulkPre"></span><b id="v2BulkN">0</b><span id="v2BulkPost"></span></button>' +
      '</div>' +
      '<div class="v2find-in"><em>🔍</em><input id="v2q" type="search" autocomplete="off" /></div>' +
      '<div class="v2hits" id="v2Hits" hidden></div>' +
      '</div>';
    secCust.insertBefore(tc, cc);
    /* v39 — 고객표 탭 맨 위 날짜 바 (📅 날짜 ▾ · 어제 · 오늘) */
    secCust.insertBefore(mkDateBar('v2DateBarCust'), tc);
    wireMsg();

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

    /* ── 📈 매출·셀러 (사장님 3번 탭) — 시안 work/_dream_sales_preview 그대로 ──
       · 오늘 매출(sticky) · 셀러 선택기 · 큰 달력 · 선택 날짜/기간 상세 ·
         주별(월~일)·월 매출 · 수수료 계산기(수수료율 직접 입력) · 셀러 등록/삭제/복구
       · 기존 #mgrCard(타일·기간 검색·셀러 이름/정산율·판매 목록)는 접힌 ⚙️ 안에 그대로 둔다 */
    var secRev = byId('secRev');
    if (secRev) {
      var rvRoot = el('div', 'rv');
      rvRoot.id = 'rvRoot';
      rvRoot.innerHTML =
        '<section class="rv-card rv-today" id="rvToday">' +
          '<div class="rv-today-top">' +
            '<div class="rv-today-lb"><span id="rvTodayLb"></span> <span class="rv-dt" id="rvTodayDate"></span></div>' +
            '<button type="button" class="rv-pick" id="rvPickBtn" aria-haspopup="listbox" aria-expanded="false">' +
              '<span id="rvPickName"></span><span class="rv-ar">▼</span>' +
            '</button>' +
          '</div>' +
          '<div class="rv-today-amt" id="rvTodayAmt"></div>' +
          '<div class="rv-today-sub" id="rvTodaySub"></div>' +
          '<div class="rv-pick-menu" id="rvPickMenu" role="listbox" hidden></div>' +
        '</section>' +
        '<section class="rv-card rv-cal-card" id="rvCalCard">' +
          '<div class="rv-cal-head">' +
            '<button type="button" class="rv-nav" id="rvPrevM">◀</button>' +
            '<div class="rv-cal-title" id="rvCalTitle"></div>' +
            '<button type="button" class="rv-nav" id="rvNextM">▶</button>' +
          '</div>' +
          '<div class="rv-cal-wd" id="rvWdRow"></div>' +
          '<div class="rv-cal-grid" id="rvCalGrid"></div>' +
          '<div class="rv-cal-hint" id="rvCalHint"></div>' +
        '</section>' +
        '<section class="rv-card rv-detail" id="rvDetailCard"></section>' +
        '<section class="rv-card rv-wk-card" id="rvWkCard">' +
          '<div class="rv-wk-top"><span class="rv-wk-ttl" id="rvWkTtl"></span><span class="rv-wk-tag" id="rvWkTag"></span></div>' +
          '<div class="rv-wk-total" id="rvWkTotal"></div>' +
          '<div class="rv-wk-list" id="rvWkList"></div>' +
        '</section>' +
        '<section class="rv-card rv-fee-card" id="rvFeeCard">' +
          '<div class="rv-fee-head"><span class="rv-fee-ttl" id="rvFeeTtl"></span><span class="rv-fee-tag" id="rvFeeTag"></span></div>' +
          '<div class="rv-fee-week" id="rvFeeWeek"></div>' +
          '<div id="rvFeeList"></div>' +
          '<div class="rv-fee-sum" id="rvFeeSum"></div>' +
          '<div class="rv-sm" id="rvSm">' +
            '<div class="rv-sm-head" id="rvSmTtl"></div>' +
            '<div class="rv-sm-btns">' +
              '<button type="button" class="rv-sm-btn rv-sm-add" id="rvAddSellerBtn"></button>' +
              '<button type="button" class="rv-sm-btn rv-sm-del" id="rvDelSellerBtn"></button>' +
            '</div>' +
            '<div class="rv-sm-box" id="rvAddBox" hidden>' +
              '<input id="rvAddName" type="text" maxlength="20" autocomplete="off" />' +
              '<div class="rv-sm-acts">' +
                '<button type="button" id="rvAddCancel"></button>' +
                '<button type="button" id="rvAddOk" class="ok"></button>' +
              '</div>' +
            '</div>' +
            '<div class="rv-sm-box" id="rvDelBox" hidden></div>' +
            '<div class="rv-sm-rest" id="rvRestoreBox" hidden></div>' +
          '</div>' +
        '</section>' +
        '<details class="v2fold rv-old" id="rvOld">' +
          '<summary id="rvOldSum"></summary>' +
          '<div class="v2fold-body" id="rvOldBody"></div>' +
        '</details>';
      secRev.insertBefore(rvRoot, secRev.firstChild);
      var rvOldBody = byId('rvOldBody');
      var mgrCard = byId('mgrCard');
      if (mgrCard && rvOldBody) rvOldBody.appendChild(mgrCard);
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

    /* v38 — AI 어드민 화면 맨 위에 안내 + 돌아가기 버튼 (위 3탭 중 보던 탭도 활성 표시) */
    var secAdmin = byId('secAdmin');
    if (secAdmin) {
      var abk = el('div', 'v2admbk');
      abk.id = 'v2AdmBack';
      var abkT = el('span', 'v2admbk-t', '');
      abkT.id = 'v2AdmBackTxt';
      var abkB = el('button', 'v2admbk-b', '');
      abkB.type = 'button'; abkB.id = 'v2AdmBackBtn';
      abkB.addEventListener('click', function () { v2SwitchTab(lastMainTab); });
      abk.appendChild(abkT); abk.appendChild(abkB);
      secAdmin.insertBefore(abk, secAdmin.firstChild);
    }

    /* v41 — 🏷️ 셀러 관리 시트 · 행 셀러 바꾸기 시트 · ↩️ 복구 토스트 */
    buildSellerSheets();

    wire();
  }

  /* ── v39: 상단 날짜 달력 (팝업) ─────────────────────────────── */
  function mkDateBar(id) {
    var bar = el('div', 'v2datebar');
    bar.id = id;
    var cur = el('button', 'v2datebtn v2datecur', '');
    cur.type = 'button';
    cur.setAttribute('aria-haspopup', 'dialog');
    cur.addEventListener('click', openDatePicker);
    var y = el('button', 'v2dateq v2d-yday', '');
    y.type = 'button';
    y.addEventListener('click', function () { pickViewDate(vdShift(vdCur(), -1)); });
    var o = el('button', 'v2dateq v2d-oday', '');
    o.type = 'button';
    o.addEventListener('click', function () { pickViewDate(vdToday()); });
    bar.appendChild(cur); bar.appendChild(y); bar.appendChild(o);
    return bar;
  }

  function buildDatePicker() {
    if (byId('v2DateBox')) return;
    var box = el('div', 'v2datebox');
    box.id = 'v2DateBox';
    box.hidden = true;
    box.innerHTML =
      '<div class="v2date-card" role="dialog" aria-modal="true" aria-labelledby="v2DateTtl">' +
      '<div class="v2date-hd">' +
      '<button type="button" class="v2d-nav" id="v2DatePrev">◀</button>' +
      '<span class="v2d-ttl" id="v2DateTtl"></span>' +
      '<button type="button" class="v2d-nav" id="v2DateNext">▶</button>' +
      '<button type="button" class="v2d-x" id="v2DateClose">✕</button>' +
      '</div>' +
      '<div class="v2d-wd" id="v2DateWd"></div>' +
      '<div class="v2d-grid" id="v2DateGrid"></div>' +
      '<div class="v2date-foot">' +
      '<button type="button" class="v2d-q today" id="v2DateToday"></button>' +
      '<button type="button" class="v2d-q" id="v2DateYday"></button>' +
      '<span class="v2d-pick"><span class="v2d-olb" id="v2DateOther"></span>' +
      '<input type="date" id="v2DateNative" /><button type="button" class="v2d-go" id="v2DateGo"></button></span>' +
      '</div>' +
      '</div>';
    document.body.appendChild(box);
    box.addEventListener('click', function (e) { if (e.target === box) closeDatePicker(); });
    var pv = byId('v2DatePrev'); if (pv) pv.addEventListener('click', function () { VCAL.month = vdAddMonth(VCAL.month || vdCur().slice(0, 7), -1); paintDatePicker(); });
    var nx = byId('v2DateNext'); if (nx) nx.addEventListener('click', function () { VCAL.month = vdAddMonth(VCAL.month || vdCur().slice(0, 7), 1); paintDatePicker(); });
    var cl = byId('v2DateClose'); if (cl) cl.addEventListener('click', closeDatePicker);
    var td = byId('v2DateToday'); if (td) td.addEventListener('click', function () { pickViewDate(vdToday()); });
    var yd = byId('v2DateYday'); if (yd) yd.addEventListener('click', function () { pickViewDate(vdShift(vdToday(), -1)); });
    var go = byId('v2DateGo'); if (go) go.addEventListener('click', vdGoNative);
    var nat = byId('v2DateNative'); if (nat) nat.addEventListener('change', vdGoNative);
    document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; var b = byId('v2DateBox'); if (b && !b.hidden) closeDatePicker(); });
  }

  function vdGoNative() {
    var n = byId('v2DateNative');
    var v = n ? String(n.value || '') : '';
    if (vdValid(v)) pickViewDate(v);
  }

  function paintDatePicker() {
    var box = byId('v2DateBox');
    if (!box) return;
    var cur = vdCur(), today = vdToday();
    var ym = VCAL.month || cur.slice(0, 7);
    var p = ym.split('-').map(Number);
    var ttl = byId('v2DateTtl');
    if (ttl) ttl.textContent = (typeof rvYearMonthLabel === 'function') ? rvYearMonthLabel(ym) : ym;
    var pv = byId('v2DatePrev'); if (pv) pv.setAttribute('aria-label', t('v2_cal_prev'));
    var nx = byId('v2DateNext'); if (nx) nx.setAttribute('aria-label', t('v2_cal_next'));
    var cl = byId('v2DateClose'); if (cl) cl.setAttribute('aria-label', t('v2_cal_close'));
    var wd = byId('v2DateWd');
    if (wd) {
      wd.innerHTML = '';
      var names = LANG === 'th' ? WD_TH : (LANG === 'en' ? WD_EN : WD_KO);
      names.forEach(function (n) { wd.appendChild(el('span', '', n)); });
    }
    var grid = byId('v2DateGrid');
    if (grid) {
      grid.innerHTML = '';
      var counts = vdCounts();
      var first = new Date(p[0], p[1] - 1, 1).getDay();
      var days = new Date(p[0], p[1], 0).getDate();
      for (var i = 0; i < first; i++) grid.appendChild(el('span', 'v2d-cell blank', ''));
      for (var dn = 1; dn <= days; dn++) {
        (function (dn) {
          var ds = p[0] + '-' + vdPad(p[1]) + '-' + vdPad(dn);
          var n = counts[ds] || 0;
          var b = el('button', 'v2d-cell' + (n ? ' has' : '') + (ds === today ? ' today' : '') + (ds === cur ? ' sel' : ''));
          b.type = 'button';
          b.setAttribute('data-date', ds);
          b.appendChild(el('span', 'v2d-n', String(dn)));
          if (n) b.appendChild(el('span', 'v2d-c', String(n)));
          var lab = vdLabel(ds) + (n ? ' · ' + t('v2_cal_n').replace('{n}', String(n)) : '');
          b.setAttribute('aria-label', lab);
          if (n) b.title = lab;
          b.addEventListener('click', function () { pickViewDate(ds); });
          grid.appendChild(b);
        })(dn);
      }
    }
    var tb = byId('v2DateToday'); if (tb) tb.textContent = t('v2_cal_today');
    var yb = byId('v2DateYday'); if (yb) yb.textContent = t('v2_cal_yday');
    var go = byId('v2DateGo'); if (go) go.textContent = t('v2_cal_go');
    var ol = byId('v2DateOther'); if (ol) ol.textContent = t('v2_cal_other');
    var nat = byId('v2DateNative');
    if (nat) { nat.setAttribute('aria-label', t('v2_cal_other')); if (nat.value !== cur) nat.value = cur; }
    box.setAttribute('aria-label', t('v2_cal_title'));
  }

  function openDatePicker() {
    var box = byId('v2DateBox');
    if (!box) return;
    VCAL.month = vdCur().slice(0, 7);
    paintDatePicker();
    box.hidden = false;
  }
  function closeDatePicker() {
    var box = byId('v2DateBox');
    if (box) box.hidden = true;
  }

  /* 날짜 하나를 골라 그날 고객표 · 최근 내역(사장님은 요약란까지)을 바로 본다 */
  function pickViewDate(ds) {
    if (!vdValid(ds)) return;
    closeDatePicker();
    try {
      if (typeof viewSalesDate === 'function') viewSalesDate(ds);
      else if (typeof enterArchive === 'function' && ds !== todayStr()) {
        if (typeof getDaylog === 'function' && getDaylog(ds)) enterArchive(ds);
        else if (archiveRec) exitArchive();
      } else if (typeof renderAll === 'function') renderAll();
    } catch (e) { console.warn('[v2] viewDate', e); }
    try { paint(); } catch (e2) {}
  }

  function paintDateBars() {
    var d = vdCur(), today = vdToday(), yday = vdShift(today, -1);
    var aria = t('v2_datebar_aria') + ' · ' + vdLabel(d);
    ['v2DateBarLive', 'v2DateBarCust'].forEach(function (id) {
      var bar = byId(id);
      if (!bar) return;
      var cur = bar.querySelector('.v2datecur');
      if (cur) { cur.textContent = '📅 ' + vdLabel(d) + ' ▾'; cur.setAttribute('aria-label', aria); cur.title = aria; }
      var y = bar.querySelector('.v2d-yday');
      if (y) { y.textContent = t('v2_cal_yday'); y.classList.toggle('on', d === yday); }
      var o = bar.querySelector('.v2d-oday');
      if (o) { o.textContent = t('v2_cal_today'); o.classList.toggle('on', d === today); }
    });
    if (UI.date) {
      UI.date.textContent = '📅 ' + vdLabel(d) + ' ▾';
      UI.date.setAttribute('aria-label', aria);
      UI.date.title = aria;
    }
  }

  /* ── 5. 연결 ───────────────────────────────────────────────── */
  var SEL_SELLER = '';
  var CUR_KR = '';

  function wire() {
    var b;

    /* v41 — 판매 입력 헤더 (+) → 셀러 관리 시트 */
    b = byId('v2SellerPlus');
    if (b) b.addEventListener('click', function () { openSellerSheet(); });

    b = byId('v2RoleBtn');
    if (b) b.addEventListener('click', function () {
      if (ROLE === 'owner') lockToStaff();
      else openOwnerGate();
    });

    var noEl = byId('v2No'), amtEl = byId('v2Amt'), ttEl = byId('v2Tt'), fbEl = byId('v2Fb');
    if (noEl) noEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (ttEl) ttEl.focus(); } });
    if (ttEl) {
      ttEl.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (fbEl && !fbEl.value.trim()) fbEl.focus(); else if (amtEl) amtEl.focus(); else quickAdd();
      });
      ttEl.addEventListener('input', function () { paintFbHit(); });
      ttEl.addEventListener('blur', function () { linkTtFb('tt'); paintFbHit(); qdSave(); });
    }
    if (fbEl) {
      fbEl.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (amtEl) amtEl.focus(); else quickAdd();
      });
      fbEl.addEventListener('input', function () { paintFbHit(); });
      fbEl.addEventListener('blur', function () { linkTtFb('fb'); paintFbHit(); qdSave(); });
    }
    if (amtEl) amtEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); quickAdd(); } });
    b = byId('v2AddBtn');
    if (b) b.addEventListener('click', quickAdd);
    b = byId('v2QuickXls');
    if (b) b.addEventListener('click', function () { var xb = byId('settleXlsxBtn'); if (xb) xb.click(); });

    var q = byId('v2q');
    if (q) {
      q.addEventListener('input', function () { Q.q = q.value; Q.sel = {}; paintCust(); });
      q.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Enter') return;
        ev.preventDefault();
        var f = filteredGroups();
        if (f.shown.length === 1) jumpToCard(f.shown[0].key);
        else if (f.shown.length > 1) jumpToCard(f.shown[0].key);
      });
    }
    var sa = byId('v2SelAll');
    if (sa) sa.addEventListener('change', function () {
      var f = filteredGroups();
      var sel = {};
      if (sa.checked) v45Selable(f.shown).forEach(function (o) { sel[o.key] = true; });
      Q.sel = sel;
      paintCust();
    });
    var bk = byId('v2BulkAi');
    if (bk) bk.addEventListener('click', function () {
      var f = filteredGroups();
      var targets = v45Selable(f.shown).filter(function (o) { return Q.sel[o.key]; });
      if (!targets.length) { flashMsg(t('ai_no_sel')); return; }
      var n = 0;
      targets.forEach(function (o) {
        var id = aiDocIdOf(o.key);
        var ex = AIQ.items[id];
        var sameSig = ex && ex.sig === groupSig(o.g);
        var st = ex ? aiNormStatus(ex.status) : '';
        if (sameSig && (st === 'queued' || st === 'sent')) return;
        aiRequest(o.g, { quiet: true });
        n++;
      });
      Q.sel = {};
      flashMsg(n ? t('ai_bulk_done').replace('{n}', String(n)) : t('ai_already_queued'));
      paintCust();
    });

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
        if (window.DreamSalesTools) window.DreamSalesTools.openBoard({ seller: RV.seller, from: RV.selStart || todayStr(), to: RV.selEnd || RV.selStart || todayStr() });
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

    /* 📈 매출·셀러 (사장님 3번 탭) */
    wireRev();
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
      var ref = CL.fs.doc.apply(null, [CL.db].concat(shopPathArgs(), ['config', 'main']));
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
    var lang = lsGet('ds_lang_staff') || LANG || 'th';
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
    var lang = lsGet('ds_lang_' + ROLE) || (ROLE === 'owner' ? 'ko' : (LANG || 'th'));   /* v38 — 저장값 없으면 게이트에서 고른 언어(기본 ko) */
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
    if (tb !== 'admin') lastMainTab = tb;   /* v38 — AI 어드민에서 돌아갈 탭 */
    currentTab = tb;
    document.documentElement.setAttribute('data-v2tab', tb);
    try { sessionStorage.setItem('sb_tab2', tb); } catch (e) {}
    try { if (typeof window.dsUiOnTab === 'function') window.dsUiOnTab(tb); } catch (e) {}   /* v37 — 보던 탭·탭별 스크롤 유지 */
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
      b.classList.toggle('on', tbName === (currentTab === 'admin' ? lastMainTab : currentTab));   /* v38 — AI 어드민 화면에서도 보던 탭을 활성으로 */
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
    paintDateBars();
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
    /* 시안 전용: 접힌 도구 이름이 비어 있어(실제 앱도 빈칸) 미리보기에서는 채워 둔다 */
    var ts = byId('v2ToolsSum'); if (ts) ts.textContent = t('v2_tools');
    var as = byId('v2AirSum'); if (as) as.textContent = t('v2_air');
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
    var us = byId('v2UtilSync'); if (us) us.textContent = t('btn_sync');
    var ux = byId('v2UtilXlsx'); if (ux) ux.textContent = t('btn_settle_excel');
    var qx = byId('v2QuickXls'); if (qx) qx.textContent = t('btn_settle_excel');
    var abt = byId('v2AdmBackTxt'); if (abt) abt.textContent = t('v2_adm_note');
    var abb = byId('v2AdmBackBtn'); if (abb) abb.textContent = t('v2_adm_back');
    var cw = byId('v2CloudWrap'); if (cw) { cw.setAttribute('title', t('btn_sync')); cw.setAttribute('aria-label', t('btn_sync')); }
    if (window.DreamSalesTools) window.DreamSalesTools.paintFooter();
  }

  function periodRows(pk) {
    var sales = (typeof periodAllSales === 'function') ? periodAllSales(pk || period) : [];
    var a = agg(sales);
    var paid = 0, unpaid = 0, paidN = 0;
    sales.forEach(function (x) {
      var amt = saleValue(x);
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
    var vd = vdCur();
    var pastDay = vd !== todayStr();

    /* ── 매출 카드 (사장님·직원 공통 — 직원은 선택한 날짜의 당일 매출) ── */
    var kb = byId('v2KpiLb');
    if (kb) kb.textContent = perKey ? t(perKey) : (pastDay ? t('v2_day_sales_fmt').replace('{d}', vdLabel(vd)) : t('v2_today'));
    var kdate = byId('v2KpiDate'); if (kdate) kdate.textContent = (perKey || pastDay) ? '' : mmdd(refToday());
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
    var q4a = byId('v2LbTt'); if (q4a) q4a.textContent = t('v2_f_tt');
    var q4b = byId('v2LbFb'); if (q4b) q4b.textContent = t('v2_f_fb');
    var q6 = byId('v2LbSeller'); if (q6) q6.textContent = t('v2_seller');
    var q7 = byId('v2AddBtn'); if (q7) q7.textContent = t('v2_add');
    var q8 = byId('v2LbAutoNo'); if (q8) q8.textContent = t('auto_no');
    var q8b = byId('v2LbEntryDate'); if (q8b) q8b.textContent = t('v2_entry_date');
    var noEl = byId('v2No'), amtEl = byId('v2Amt'), ttEl = byId('v2Tt'), fbEl = byId('v2Fb');
    if (noEl) noEl.setAttribute('placeholder', LANG === 'th' ? 'เช่น 45' : '80');
    if (amtEl) amtEl.setAttribute('placeholder', LANG === 'th' ? '24000' : '8=8,000');
    if (ttEl) ttEl.setAttribute('placeholder', t('ph_tt'));
    if (fbEl) fbEl.setAttribute('placeholder', t('ph_fb'));
    paintSellers();
    paintDateChip();
    paintFbHit();

    /* ── 최근 내역 (엑셀형 · 전체 스크롤 · 인라인 수정) ── */
    var rt = byId('v2RecentTitle'); if (rt) rt.textContent = t('v2_recent');
    var rh = byId('v2XHint'); if (rh) rh.textContent = t('v2x_hint');
    paintRecent(pr.sales.slice().reverse());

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

  /* ── 최근 내역 표 (엑셀형 · 전체 스크롤 · 칸 눌러 바로 수정) ──────── */
  var XED = { id: '', field: '' };   /* 지금 열려 있는 칸 */

  /* 한 줄 고치기 — 지금 판매표(sb_sale_*)에 있으면 그 기록을, 없으면 마감 기록(sb_daylog_*) 안의 줄을 고친다 */
  function xSaveRec(id, patch, expected) {
    if (!id) return false;
    if (window.DreamSalesTools) return window.DreamSalesTools.saveRecord(id, patch, { expected: expected });
    try {
      var key = K.salePrefix + id;
      var rec = getJSON(key, null);
      if (rec) {
        Object.keys(patch).forEach(function (k) { rec[k] = patch[k]; });
        keepDropSales([id]);
        setJSON(key, rec);          /* lsSet → 클라우드(kv)까지 그대로 */
        keepAdd(rec);               /* 📦 킵 장부도 같은 값으로 */
        return true;
      }
      /* 마감해 둔 그날 기록 안의 줄이면 그 기록을 고친다 */
      var days = (typeof getDaylogIndex === 'function') ? getDaylogIndex() : [];
      for (var i = 0; i < days.length; i++) {
        var d = getDaylog(days[i]);
        if (!d || !d.sales) continue;
        var hit = null;
        for (var j = 0; j < d.sales.length; j++) {
          if (d.sales[j] && d.sales[j].id === id) { hit = d.sales[j]; break; }
        }
        if (hit) {
          Object.keys(patch).forEach(function (k) { hit[k] = patch[k]; });
          setJSON(K.daylogPrefix + days[i], d);
          return true;
        }
      }
    } catch (e) { console.warn('[v2] xSaveRec', e); }
    return false;
  }

  function paintRecent(list) {
    var rn = byId('v2RecentN');
    if (rn) rn.textContent = t('v2_recent_n').replace('{n}', String(list.length));
    var rl = byId('v2RecList');
    if (!rl) return;
    if (XED.id && rl.contains(document.activeElement)) return;
    var keepTop = rl.scrollTop;
    rl.innerHTML = '';
    if (!list.length) {
      rl.appendChild(el('div', 'v2rec-empty', t('empty_live')));
      return;
    }

    /* 표 머리 — 엑셀처럼 열 이름 (번호 · 틱톡 · 페북 · 셀러 · 가격) */
    var head = el('div', 'v2x-head');
    head.appendChild(el('span', 'c-no', t('v2x_h_no')));
    head.appendChild(el('span', 'c-tt', t('v2x_h_tt')));
    head.appendChild(el('span', 'c-fb', t('v2x_h_fb')));
    head.appendChild(el('span', 'c-sl', t('v2x_h_seller')));
    head.appendChild(el('span', 'c-am', t('v2x_h_price')));
    head.appendChild(el('span', 'c-x', ''));
    rl.appendChild(head);

    var body = el('div', 'v2x-body');
    var sum = 0;
    list.forEach(function (x) {
      sum += saleValue(x);
      var row = el('div', 'v2x-row');
      row.setAttribute('data-id', x.id);
      row.appendChild(xCell(x, 'no', 'c-no', x.no || '-', false));
      row.appendChild(xCell(x, 'tt', 'c-tt', x.tt || '-', false));
      row.appendChild(xCell(x, 'fb', 'c-fb', x.fb || '-', false));
      row.appendChild(xSeller(x));
      var priceCell = xCell(x, 'amount', 'c-am', num(x.amount), true);
      if (x.refundAmount) {
        priceCell.classList.add('se-recent-adjusted');
        priceCell.appendChild(el('small', 'se-recent-refund', (LANG === 'th' ? 'คืน ' : LANG === 'en' ? 'Refund ' : '환불 ') + num(x.refundAmount)));
      }
      row.appendChild(priceCell);
      if (!archiveRec) {
        var del = el('button', 'v2x-del', '✕');
        del.type = 'button';
        del.setAttribute('aria-label', t('btn_delete'));
        del.addEventListener('click', function (ev) {
          ev.stopPropagation();
          dsRemoveSale(x.id);
          renderAll();
          flashMsg(t('msg_deleted'));
        });
        row.appendChild(del);
      } else {
        row.appendChild(el('span', 'c-x', ''));
      }
      body.appendChild(row);
    });
    rl.appendChild(body);

    /* 합계 줄 — 엑셀의 SUM 처럼 맨 아래 고정 */
    var foot = el('div', 'v2x-foot');
    foot.appendChild(el('span', '', t('v2x_sum').replace('{n}', String(list.length))));
    foot.appendChild(el('b', '', num(sum)));
    rl.appendChild(foot);
    rl.scrollTop = keepTop;
  }

  /* 값을 누를 수 있는 칸 (보관본·지난 날짜는 읽기만) */
  function xCell(x, field, cls, text, isNum) {
    var c = el('span', 'v2xc ' + cls + (isNum ? ' num' : ''), text);
    c.setAttribute('data-field', field);

    c.classList.add('edit');
    c.addEventListener('click', function () { xOpen(x, field, c); });
    return c;
  }

  /* 셀러 칸 — 누르면 폰 기본 선택창으로 바꾼다 (값을 보면서 고르게) */
  function xSellerShort(name) {
    var n = String(name || '');
    if (LANG === 'ko' && SELLER_KR[n.toLowerCase()]) return SELLER_KR[n.toLowerCase()];
    return n;
  }

  /* 셀러 칸 — v41: 둥근 알약 버튼 → 누르면 바텀시트(N번 셀러 바꾸기 · #N번부터 끝까지 일괄 / 이 1줄만) */
  function xSeller(x) {
    var c = el('span', 'v2xc c-sl');
    var sellers = getSellerList(getSellers());
    var curId = x.seller || (sellers[0] || {}).id || 's1';
    var cur = sellers.filter(function (s) { return s.id === curId; })[0];
    var label = cur ? xSellerShort(cur.name) : xSellerShort(slSellerNameById(curId));
    var pill = el('button', 'v2x-pill' + (cur ? '' : ' gone'), label);
    pill.type = 'button';
    pill.setAttribute('data-id', x.id);
    pill.setAttribute('data-sid', curId);
    pill.setAttribute('aria-haspopup', 'dialog');
    var noTxt = String(x.no == null ? '' : x.no);
    pill.setAttribute('aria-label', cur
      ? t('v2sl_row_aria').replace('{no}', noTxt).replace('{name}', cur.name)
      : t('v2sl_row_aria_none').replace('{no}', noTxt));
    pill.addEventListener('click', function (ev) {
      ev.stopPropagation();
      openRowSheet(x.id);
    });
    c.appendChild(pill);
    return c;
  }

  /* 칸을 누르면 그 자리에서 입력 — Enter/다른 곳을 누르면 저장, Esc 는 취소 */
  function xOpen(x, field, cell) {
    var open = cell.querySelector('input');
    if (open) { try { open.focus(); open.select(); } catch (e) {} return; }
    var cur = cell.textContent;
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'v2x-in';
    input.inputMode = (field === 'amount' || field === 'no') ? 'numeric' : 'text';
    input.setAttribute('aria-label', field === 'amount' ? t('v2_f_price') : (field === 'no' ? t('v2_f_no') : (field === 'tt' ? t('v2x_h_tt') : t('v2x_h_fb'))));
    input.value = field === 'amount' ? String(x.amount || 0) : (field === 'tt' || field === 'fb' ? String(x[field] || '') : cur);
    cell.textContent = '';
    cell.classList.add('on');
    cell.appendChild(input);
    XED.id = x.id; XED.field = field;
    try { input.focus(); input.select(); } catch (e) {}

    var closed = false;
    function finish(save) {
      if (closed) return;
      closed = true;
      var v = input.value;
      cell.classList.remove('on');
      XED.id = ''; XED.field = '';
      if (!save) { cell.textContent = cur; return; }
      var patch = {};
      if (field === 'amount') {
        var amt = Number(String(v).replace(/,/g, ''));
        if (!String(v).trim() || !isFinite(amt) || amt < 0 || !Number.isSafeInteger(amt)) { cell.textContent = cur; flashMsg(t('v2x_bad_price')); return; }
        patch.amount = amt;
      } else if (field === 'no') {
        patch.no = String(v == null ? '' : v).trim().slice(0, 12);
      } else {
        var nm = String(v == null ? '' : v).trim();
        patch[field] = nm.slice(0, 120);
      }
      var expected = {}; expected[field] = x[field];
      if (xSaveRec(x.id, patch, expected)) {
        renderAll();          /* 합계 · 손님수 · 셀러 실적까지 같이 갱신 */
        xFlash(document.querySelector('.v2x-row[data-id="' + x.id + '"]'));
        flashMsg(t('v2x_saved'));
      } else {
        renderAll();
      }
    }
    input.addEventListener('keydown', function (ev) {
      if (ev.isComposing || ev.keyCode === 229) return;
      if (ev.key === 'Enter') { ev.preventDefault(); finish(true); }
      else if (ev.key === 'Escape') { ev.preventDefault(); finish(false); }
    });
    input.addEventListener('blur', function () { finish(true); });
  }

  function xFlash(row) {
    if (!row) return;
    try {
      row.classList.add('flash');
      setTimeout(function () { try { row.classList.remove('flash'); } catch (e) {} }, 900);
    } catch (e) {}
  }

  function setCount(id, n, unit) {
    var e = byId(id);
    if (!e) return;
    e.textContent = String(n);
    e.appendChild(el('i', '', unit || ''));
  }

  /* ══════════════════════════════════════════════════════════════════
     🏷️ v41 — 셀러 알약 · 행 셀러 바꾸기(#N번부터 끝까지) · 셀러 관리 시트
     · 저장소는 기존 sb_sellers(getSellers/saveSellers) 그대로 — 매출·셀러 탭과 같은 데이터
     · 판매 줄 셀러 변경은 DreamSalesTools.changeSellers() — 한 번의 writeBatch(로컬 안전 + Firestore)
     ══════════════════════════════════════════════════════════════════ */
  var SL = { rowId: '', pick: '', scope: 'from', target: '', sheetOpen: false, popOpen: false };
  var SL_UNDO = null, SL_TOAST_TIMER = 0;

  function slShort(name) { return xSellerShort(name); }
  function slParticle(name) {   /* 받침에 따라 '로' / '으로' */
    var t2 = String(name || '');
    if (!t2) return '로';
    var c = t2.charCodeAt(t2.length - 1);
    var has = c >= 0xAC00 && c <= 0xD7A3 && ((c - 0xAC00) % 28) > 0;
    return has ? '으로' : '로';
  }
  function slNumOfNo(no) {
    var s = String(no == null ? '' : no).trim();
    if (!s) return NaN;
    var m = s.match(/\d+/);
    return m ? Number(m[0]) : NaN;
  }
  function slCurPeriod() { return ROLE === 'staff' ? 'day' : period; }
  function slShownRows() {
    var list = [];
    try { list = periodAllSales(slCurPeriod()) || []; } catch (e) { list = []; }
    return list.filter(function (x) { return x && x.id && !x.canceled; });
  }
  function slRowDate(x) { return String((x && x.date) || vdCur()).slice(0, 10); }
  function slDateRows(d) {
    return slShownRows().filter(function (x) { return slRowDate(x) === d; });
  }
  function slRowById(id) {
    var a = slShownRows();
    for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i];
    return null;
  }
  function slFromRows(clicked) {
    var n = slNumOfNo(clicked.no), d = slRowDate(clicked);
    return slDateRows(d).filter(function (x) {
      if (x.id === clicked.id) return true;
      var xn = slNumOfNo(x.no);
      return isFinite(n) && isFinite(xn) && xn >= n;
    });
  }
  function slSellerNameById(sid) {
    var s = getSellers();
    if (sid === 's1') return s.s1Name || '드림';
    return s[sid + 'Name'] || sid;
  }
  function slSellerStats() {
    var sellers = getSellerList(getSellers());
    var rows = slDateRows(vdCur());
    var map = {}, deleted = {};
    sellers.forEach(function (s) { map[s.id] = { id: s.id, name: s.name, amt: 0, n: 0 }; });
    var total = 0;
    rows.forEach(function (x) {
      var sid = x.seller || 's1';
      var v = saleValue(x);
      total += v;
      if (map[sid]) { map[sid].amt += v; map[sid].n++; }
      else {   /* 삭제된 셀러에 남은 판매 */
        if (!deleted[sid]) deleted[sid] = { id: sid, name: slSellerNameById(sid), amt: 0, n: 0 };
        deleted[sid].amt += v; deleted[sid].n++;
      }
    });
    return { sellers: sellers, map: map, deleted: Object.keys(deleted).map(function (k) { return deleted[k]; }), total: total, n: rows.length };
  }

  /* ── ↩️ 복구 토스트 ── */
  function slToastPos() {
    var tt = byId('v2SlToast');
    if (tt) tt.classList.toggle('top', SL.sheetOpen || SL.popOpen);
  }
  function slToast(msg, undo) {
    var tEl = byId('v2SlToast'), b = byId('v2SlToastB'), u = byId('v2SlToastU');
    if (!tEl) return;
    /* 판매 수정 안내(seNotice)와 자리가 겹치므로 새 토스트를 띄울 때는 그쪽을 숨긴다 */
    var sn = byId('seNotice'); if (sn) sn.hidden = true;
    b.textContent = msg;
    SL_UNDO = undo || null;
    u.hidden = !SL_UNDO;
    u.textContent = t('v2sl_undo');
    tEl.classList.add('on');
    slToastPos();
    clearTimeout(SL_TOAST_TIMER);
    SL_TOAST_TIMER = setTimeout(function () { tEl.classList.remove('on'); SL_UNDO = null; }, SL_UNDO ? 5200 : 2400);
  }

  function buildSellerSheets() {
    if (byId('v2SlSheet')) return;
    var w = el('div', 'v2sl-sheetw');
    w.id = 'v2SlSheet'; w.hidden = true;
    w.innerHTML =
      '<div class="v2sl-bg" data-v2sl-close="sheet"></div>' +
      '<div class="v2sl-sheet" role="dialog" aria-modal="true" aria-labelledby="v2SlSheetTtl">' +
        '<div class="v2sl-sh">' +
          '<h2 id="v2SlSheetTtl"></h2>' +
          '<button type="button" class="v2sl-x" data-v2sl-close="sheet">✕</button>' +
        '</div>' +
        '<p class="v2sl-sum" id="v2SlSum"></p>' +
        '<div class="v2sl-add">' +
          '<input id="v2SlNewName" class="v2sl-in" type="text" maxlength="12" autocomplete="off" enterkeyhint="done" />' +
          '<button type="button" class="v2sl-addb" id="v2SlAddBtn"></button>' +
        '</div>' +
        '<div class="v2sl-list" id="v2SlList"></div>' +
        '<p class="v2sl-note" id="v2SlNote"></p>' +
        '<div class="v2sl-bulk">' +
          '<div class="v2sl-bulkh"><span class="v2sl-bulkt" id="v2SlBulkLb"></span><span class="v2sl-targets" id="v2SlTargets"></span></div>' +
          '<button type="button" class="v2sl-bk" id="v2SlBulkAll"></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(w);

    var p = el('div', 'v2sl-sheetw v2sl-popw');
    p.id = 'v2SlPop'; p.hidden = true;
    p.innerHTML =
      '<div class="v2sl-bg" data-v2sl-close="pop"></div>' +
      '<div class="v2sl-pop" role="dialog" aria-modal="true" aria-labelledby="v2SlPopTtl">' +
        '<div class="v2sl-ph"><b id="v2SlPopTtl"></b><button type="button" class="v2sl-x sm" data-v2sl-close="pop">✕</button></div>' +
        '<p class="v2sl-psub" id="v2SlPopWho"></p>' +
        '<div class="v2sl-lab" id="v2SlPopLab1"></div>' +
        '<div class="v2sl-opts" id="v2SlPopOpts"></div>' +
        '<div class="v2sl-lab" id="v2SlPopLab2"></div>' +
        '<div class="v2sl-scope" id="v2SlPopScope"></div>' +
        '<button type="button" class="v2sl-apply" id="v2SlPopApply"></button>' +
        '<button type="button" class="v2sl-mngbtn" id="v2SlPopMng"></button>' +
      '</div>';
    document.body.appendChild(p);

    var tt = el('div', 'v2sl-toast');
    tt.id = 'v2SlToast'; tt.setAttribute('role', 'status'); tt.setAttribute('aria-live', 'polite');
    tt.innerHTML = '<span class="v2sl-toast-b" id="v2SlToastB"></span><button type="button" class="v2sl-toast-u" id="v2SlToastU" hidden></button>';
    document.body.appendChild(tt);

    document.addEventListener('click', function (ev) {
      var c = ev.target.closest ? ev.target.closest('[data-v2sl-close]') : null;
      if (!c) return;
      if (c.getAttribute('data-v2sl-close') === 'sheet') closeSellerSheet();
      else closeRowSheet();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (SL.popOpen) closeRowSheet();
      else if (SL.sheetOpen) closeSellerSheet();
    });
    byId('v2SlToastU').addEventListener('click', function () {
      if (!SL_UNDO) return;
      var f = SL_UNDO; SL_UNDO = null;
      var tEl = byId('v2SlToast'); if (tEl) tEl.classList.remove('on');
      try { f(); } catch (e) { console.warn('[v2] undo', e); }
    });
    byId('v2SlAddBtn').addEventListener('click', slAddFromSheet);
    byId('v2SlNewName').addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' || ev.isComposing) return;
      ev.preventDefault();
      slAddFromSheet();
    });
    byId('v2SlList').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-v2sl-del]') : null;
      if (!b) return;
      slDeleteSeller(b.getAttribute('data-v2sl-del'));
    });
    byId('v2SlTargets').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-v2sl-tg]') : null;
      if (!b) return;
      SL.target = b.getAttribute('data-v2sl-tg');
      paintSellerSheet();
    });
    byId('v2SlBulkAll').addEventListener('click', slBulkAll);
    byId('v2SlPopOpts').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-v2sl-pick]') : null;
      if (!b || !SL.rowId) return;
      SL.pick = b.getAttribute('data-v2sl-pick');
      paintRowSheet();
    });
    byId('v2SlPopScope').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-v2sl-scope]') : null;
      if (!b || !SL.rowId) return;
      SL.scope = b.getAttribute('data-v2sl-scope');
      paintRowSheet();
    });
    byId('v2SlPopApply').addEventListener('click', slApplyRowSheet);
    byId('v2SlPopMng').addEventListener('click', function () { closeRowSheet(); openSellerSheet(); });
  }

  /* ── 시트 열기 / 닫기 ── */
  function openSellerSheet() {
    if (!byId('v2SlSheet')) buildSellerSheets();
    var sellers = getSellerList(getSellers());
    var hasTarget = sellers.some(function (s) { return s.id === SL.target; });
    if (!hasTarget) SL.target = sellers[0] ? sellers[0].id : '';
    SL.sheetOpen = true;
    var inp = byId('v2SlNewName'); if (inp) inp.value = '';
    paintSellerSheet();
    var box = byId('v2SlSheet'); if (box) box.hidden = false;
    slToastPos();
  }
  function closeSellerSheet() {
    var box = byId('v2SlSheet'); if (box) box.hidden = true;
    SL.sheetOpen = false;
    var inp = byId('v2SlNewName'); if (inp) { try { inp.blur(); } catch (e) {} }
    slToastPos();
  }

  function paintSellerSheet() {
    if (!SL.sheetOpen) return;
    var ttl = byId('v2SlSheetTtl'); if (ttl) ttl.textContent = t('v2sl_sheet_ttl');
    var xb = document.querySelector('#v2SlSheet .v2sl-x'); if (xb) xb.setAttribute('aria-label', t('v2_cal_close'));
    var inp = byId('v2SlNewName');
    if (inp) { inp.setAttribute('placeholder', t('v2sl_name_ph')); inp.setAttribute('aria-label', t('v2sl_name_ph')); }
    var ab = byId('v2SlAddBtn'); if (ab) ab.textContent = t('v2sl_add');
    var nt = byId('v2SlNote'); if (nt) nt.innerHTML = t('v2sl_note');
    var st = slSellerStats();
    var d = vdCur();
    var sum = byId('v2SlSum');
    if (sum) sum.innerHTML = '<b>' + rvEsc(t('v2sl_sum_fmt').replace('{d}', vdLabel(d)).replace('{n}', String(st.n)).replace('{amt}', num(st.total) + t('won'))) + '</b>';

    var html = '';
    st.sellers.forEach(function (s) {
      var v = st.map[s.id] || { amt: 0, n: 0 };
      var pct = st.total ? Math.round(v.amt / st.total * 100) : 0;
      html += '<div class="v2sl-row" data-sid="' + rvEsc(s.id) + '">' +
        '<span class="v2sl-pill">' + rvEsc(slShort(s.name)) + '</span>' +
        '<div class="v2sl-info"><b class="v2sl-amt">' + rvEsc(num(v.amt) + t('won')) + '</b>' +
        '<span class="v2sl-sub">' + rvEsc(t('v2sl_qty').replace('{n}', String(v.n)).replace('{p}', String(pct))) + '</span></div>' +
        (s.id === 's1'
          ? '<span class="v2sl-base">' + rvEsc(t('v2sl_base')) + '</span>'
          : '<button type="button" class="v2sl-del" data-v2sl-del="' + rvEsc(s.id) + '" aria-label="' + rvEsc(t('v2sl_del_aria').replace('{name}', s.name)) + '">' + rvEsc(t('v2sl_del')) + '</button>') +
        '</div>';
    });
    st.deleted.forEach(function (dd) {
      html += '<div class="v2sl-row muted">' +
        '<span class="v2sl-pill none">' + rvEsc(slShort(dd.name)) + '</span>' +
        '<div class="v2sl-info"><b class="v2sl-amt">' + rvEsc(num(dd.amt) + t('won')) + '</b>' +
        '<span class="v2sl-sub">' + rvEsc(t('v2_cal_n').replace('{n}', String(dd.n))) + '</span></div>' +
        '<span class="v2sl-base">' + rvEsc(t('v2sl_deleted_badge')) + '</span>' +
        '</div>';
    });
    if (!st.sellers.length) html = '<div class="v2sl-empty">' + rvEsc(t('v2sl_empty')) + '</div>' + html;
    var lst = byId('v2SlList'); if (lst) lst.innerHTML = html;

    if (!st.sellers.some(function (s) { return s.id === SL.target; })) SL.target = st.sellers.length ? st.sellers[0].id : '';
    var tg = byId('v2SlTargets');
    if (tg) tg.innerHTML = st.sellers.map(function (s) {
      return '<button type="button" class="v2sl-tg' + (s.id === SL.target ? ' on' : '') + '" data-v2sl-tg="' + rvEsc(s.id) + '" aria-pressed="' + (s.id === SL.target ? 'true' : 'false') + '">' + rvEsc(slShort(s.name)) + '</button>';
    }).join('') || '<span class="v2sl-sub">' + rvEsc(t('v2sl_no_seller')) + '</span>';
    var blb = byId('v2SlBulkLb'); if (blb) blb.textContent = t('v2sl_bulk_lb');

    var bb = byId('v2SlBulkAll');
    if (bb) {
      var tgt = slShort(slSellerNameById(SL.target));
      var rows = slDateRows(d);
      var allSame = rows.length > 0 && !!SL.target && rows.every(function (x) { return (x.seller || 's1') === SL.target; });
      bb.innerHTML = '<span class="v2sl-bk-t">' + rvEsc(t('v2sl_bulk_all').replace('{n}', String(st.n))) + '</span>' +
        '<span class="v2sl-bk-to">→ <b>' + rvEsc(tgt || '—') + '</b></span>';
      bb.setAttribute('aria-label', t('v2sl_bulk_btn').replace('{n}', String(st.n)).replace('{name}', tgt || ''));
      bb.disabled = !SL.target || st.n === 0 || allSame;
    }
  }

  function slAddFromSheet() {
    var inp = byId('v2SlNewName');
    var name = String((inp && inp.value) || '').trim().slice(0, 12);
    if (!name) { slToast(t('v2sl_need_name')); if (inp) { try { inp.focus(); } catch (e) {} } return; }
    var s = getSellers();
    var dupId = '', dup = false;
    Object.keys(s).forEach(function (k) {
      if (!/^s\d+Name$/.test(k)) return;
      if (String(s[k] || '').trim().toLowerCase() !== name.toLowerCase()) return;
      var sid = k.replace(/Name$/, '');
      if (s[sid + 'Del']) dupId = sid; else dup = true;
    });
    if (dup) { slToast(t('v2sl_dup')); return; }
    if (dupId) {   /* 예전에 지운 같은 이름 → 되살린다 */
      delete s[dupId + 'Del'];
      saveSellers(s);
      if (inp) inp.value = '';
      try { renderAll(); } catch (e) {}
      paintSellerSheet();
      slToast(t('v2sl_restored_seller').replace('{name}', slShort(name)));
      return;
    }
    var n = 1;
    while (s['s' + n + 'Name'] != null || s['s' + n + 'Rate'] != null || s['s' + n + 'Del'] != null) n++;
    s['s' + n + 'Name'] = name;
    s['s' + n + 'Rate'] = 100;
    saveSellers(s);
    if (inp) inp.value = '';
    try { renderAll(); } catch (e) {}
    paintSellerSheet();
    slToast(t('v2sl_added').replace('{name}', slShort(name)));
  }

  function slDeleteSeller(sid) {
    if (!sid || sid === 's1') return;              /* 기본 셀러(s1)는 지울 수 없다 */
    var s = getSellers();
    if (!s[sid + 'Name'] || s[sid + 'Del']) return;
    var nm = slShort(s[sid + 'Name']);
    var prevActive = SEL_SELLER;
    s[sid + 'Del'] = true;
    saveSellers(s);
    var rest = getSellerList(getSellers());
    if (SEL_SELLER === sid || !rest.some(function (x) { return x.id === SEL_SELLER; })) {
      SEL_SELLER = rest[0] ? rest[0].id : 's1';
      var ss = byId('saleSeller'); if (ss) ss.value = SEL_SELLER;
      qdSave();
    }
    try { renderAll(); } catch (e) {}
    paintSellerSheet();
    slToast(t('v2sl_deleted').replace('{name}', nm), function () {
      var s2 = getSellers();
      delete s2[sid + 'Del'];
      saveSellers(s2);
      if (prevActive) {
        SEL_SELLER = prevActive;
        var ss2 = byId('saleSeller'); if (ss2) ss2.value = SEL_SELLER;
        qdSave();
      }
      try { renderAll(); } catch (e) {}
      if (SL.sheetOpen) paintSellerSheet();
      slToast(t('v2sl_restored_seller').replace('{name}', nm));
    });
  }

  function slBulkAll() {
    var d = vdCur();
    var rows = slDateRows(d);
    var target = SL.target;
    if (!target || !rows.length) return;
    var targetName = slShort(slSellerNameById(target));
    var changes = [], prev = [];
    rows.forEach(function (r) {
      if ((r.seller || 's1') === target) return;
      prev.push({ id: r.id, seller: r.seller });
      changes.push({ id: r.id, seller: target });
    });
    if (!changes.length) return;
    var n = 0;
    try { n = window.DreamSalesTools ? window.DreamSalesTools.changeSellers(changes) : 0; } catch (e) { console.warn('[v2] changeSellers', e); n = 0; }
    if (!n) return;
    try { renderAll(); } catch (e) {}
    paintSellerSheet();
    var ro = LANG === 'ko' ? slParticle(targetName) : '';
    slToast(t('v2sl_bulk_toast').replace('{n}', String(rows.length)).replace('{name}', targetName).replace('{ro}', ro), function () {
      try { if (window.DreamSalesTools) window.DreamSalesTools.changeSellers(prev); } catch (e) {}
      try { renderAll(); } catch (e) {}
      if (SL.sheetOpen) paintSellerSheet();
      slToast(t('v2sl_restored'));
    });
  }

  /* ── 행(번호) 셀러 바꾸기 시트 ── */
  function openRowSheet(id) {
    if (!byId('v2SlPop')) buildSellerSheets();
    var x = slRowById(id);
    if (!x) return;
    var sellers = getSellerList(getSellers());
    var curId = x.seller || 's1';
    SL.rowId = id;
    SL.pick = sellers.some(function (s) { return s.id === curId; }) ? curId : (sellers[0] ? sellers[0].id : '');
    SL.scope = 'from';      /* 기본: 이 번호부터 끝까지 */
    SL.popOpen = true;
    paintRowSheet();
    var box = byId('v2SlPop'); if (box) box.hidden = false;
    slToastPos();
  }
  function closeRowSheet() {
    var box = byId('v2SlPop'); if (box) box.hidden = true;
    SL.popOpen = false; SL.rowId = '';
    slToastPos();
  }
  function slRowSheetTargets(x) { return SL.scope === 'from' ? slFromRows(x) : [x]; }

  function paintRowSheet() {
    if (!SL.popOpen) return;
    var x = slRowById(SL.rowId);
    if (!x) { closeRowSheet(); return; }
    var no = String(x.no == null ? '' : x.no) || '-';
    var ttl = byId('v2SlPopTtl'); if (ttl) ttl.textContent = t('v2sl_pop_ttl').replace('{no}', no);
    var who = [x.tt || x.fb || t('v2sl_no_name'), (x.tt && x.fb) ? x.fb : '', num(x.amount) + t('won')].filter(Boolean).join(' · ');
    var wh = byId('v2SlPopWho'); if (wh) wh.textContent = who;
    var lab1 = byId('v2SlPopLab1'); if (lab1) lab1.textContent = t('v2sl_lab_pick');
    var lab2 = byId('v2SlPopLab2'); if (lab2) lab2.textContent = t('v2sl_lab_scope');
    var sellers = getSellerList(getSellers());
    var opts = byId('v2SlPopOpts');
    if (opts) opts.innerHTML = sellers.map(function (s) {
      return '<button type="button" class="v2sl-opt' + (s.id === SL.pick ? ' on' : '') + '" data-v2sl-pick="' + rvEsc(s.id) + '" aria-pressed="' + (s.id === SL.pick ? 'true' : 'false') + '">' + rvEsc(slShort(s.name)) + '</button>';
    }).join('');
    var fromRows = slFromRows(x);
    var scope = byId('v2SlPopScope');
    if (scope) scope.innerHTML =
      '<button type="button" class="v2sl-scope-opt from' + (SL.scope === 'from' ? ' on' : '') + '" data-v2sl-scope="from" aria-pressed="' + (SL.scope === 'from' ? 'true' : 'false') + '">' +
        '<span class="v2sl-so-t">' + rvEsc(t('v2sl_scope_from').replace('{no}', no)) + '</span><span class="v2sl-so-n">' + rvEsc(t('v2_cal_n').replace('{n}', String(fromRows.length))) + '</span></button>' +
      '<button type="button" class="v2sl-scope-opt only' + (SL.scope === 'only' ? ' on' : '') + '" data-v2sl-scope="only" aria-pressed="' + (SL.scope === 'only' ? 'true' : 'false') + '">' +
        '<span class="v2sl-so-t">' + rvEsc(t('v2sl_scope_only')) + '</span></button>';

    var targets = slRowSheetTargets(x);
    var pickName = SL.pick ? slShort(slSellerNameById(SL.pick)) : '';
    var need = targets.filter(function (r) { return (r.seller || 's1') !== SL.pick; }).length;
    var head = SL.scope === 'from'
      ? t('v2sl_head_from').replace('{no}', no).replace('{n}', String(targets.length))
      : t('v2sl_head_one').replace('{no}', no);
    var btn = byId('v2SlPopApply');
    if (btn) {
      btn.textContent = need
        ? t('v2sl_apply_fmt').replace('{head}', head).replace('{name}', pickName).replace('{ro}', LANG === 'ko' ? slParticle(pickName) : '')
        : t('v2sl_apply_same').replace('{head}', head).replace('{name}', pickName);
      btn.disabled = need === 0 || !SL.pick;
    }
    var mg = byId('v2SlPopMng'); if (mg) mg.textContent = t('v2sl_mng_open');
    var xb = document.querySelector('#v2SlPop .v2sl-x'); if (xb) xb.setAttribute('aria-label', t('v2_cal_close'));
  }

  function slApplyRowSheet() {
    var x = slRowById(SL.rowId);
    if (!x || !SL.pick) return;
    var fromScope = SL.scope === 'from';
    var targets = slRowSheetTargets(x);
    var pick = SL.pick;
    var pickName = slShort(slSellerNameById(pick));
    var changes = [], prev = [];
    targets.forEach(function (r) {
      if ((r.seller || 's1') === pick) return;
      prev.push({ id: r.id, seller: r.seller });
      changes.push({ id: r.id, seller: pick });
    });
    if (!changes.length) return;
    var n = 0;
    try { n = window.DreamSalesTools ? window.DreamSalesTools.changeSellers(changes) : 0; } catch (e) { console.warn('[v2] changeSellers', e); n = 0; }
    if (!n) { try { renderAll(); } catch (e) {} return; }
    var no = String(x.no == null ? '' : x.no) || '-';
    closeRowSheet();
    try { renderAll(); } catch (e) {}
    if (SL.sheetOpen) paintSellerSheet();
    var ro = LANG === 'ko' ? slParticle(pickName) : '';
    var msg = fromScope
      ? t('v2sl_toast_from').replace('{no}', no).replace('{name}', pickName).replace('{ro}', ro)
      : t('v2sl_toast_one').replace('{no}', no).replace('{name}', pickName).replace('{ro}', ro);
    slToast(msg, function () {
      try { if (window.DreamSalesTools) window.DreamSalesTools.changeSellers(prev); } catch (e) {}
      try { renderAll(); } catch (e) {}
      if (SL.sheetOpen) paintSellerSheet();
      slToast(t('v2sl_restored'));
    });
  }

  function paintSellers() {
    var box = byId('v2Sellers');
    var sel = byId('saleSeller');
    if (!box) return;
    var pb = byId('v2SellerPlus');
    if (pb) { pb.setAttribute('aria-label', t('v2_plus_aria')); pb.title = t('v2_plus_aria'); }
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
        qdSave();   /* v38 — 고른 셀러도 초안에 */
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
      btn.style.padding = '8px 11px';   /* v38 — 터치 높이 36px */
      btn.addEventListener('click', function () {
        try { d.showPicker ? d.showPicker() : d.focus(); } catch (e) { try { d.focus(); } catch (e2) {} }
      });
      w.appendChild(btn);
      d.addEventListener('change', function () {
        /* v49 — 달력에서 오늘이 아닌 날짜를 직접 고른 경우만 수동 날짜로 기억, 오늘을 고르면 자동으로 되돌림 */
        try { if (typeof window.setSaleDateManual === 'function') window.setSaleDateManual(d.value); } catch (e) {}
        try { renderAll(); } catch (e) {} qdSave();
      });
    }
    var b = w.firstChild;
    b.textContent = '📅 ' + (d.value || todayStr()).slice(5).replace('-', '/');
    b.title = t('v2_entry_date') + ' · ' + t('v2_quick');
    b.setAttribute('aria-label', t('v2_entry_date') + ' ' + (d.value || todayStr()));
  }

  /* 틱톡 ↔ 페북 짝 찾기 (기존 고객 DB 재사용) — 정확히 같은 이름만 연결 */
  function nameLookup(map, field, v) {
    var lv = String(v == null ? '' : v).trim().toLowerCase();
    if (!lv) return null;
    var keys = Object.keys(map || {});
    if (field === 'tt') {
      for (var i = 0; i < keys.length; i++) {
        if (keys[i].toLowerCase() === lv) {
          var fbs = (map[keys[i]] || []).filter(Boolean);
          return { tt: keys[i], fb: fbs[0] || '' };
        }
      }
      return null;
    }
    /* 페북 → 틱톡: 같은 페북에 틱톡이 여러 개면 판매 내역에서 실제로 쓰인 쪽을 먼저 */
    var hits = [];
    for (var k = 0; k < keys.length; k++) {
      var list = (map[keys[k]] || []).filter(Boolean);
      for (var j = 0; j < list.length; j++) {
        if (list[j].toLowerCase() === lv) { hits.push({ tt: keys[k], fb: list[j] }); break; }
      }
    }
    if (!hits.length) return null;
    if (hits.length > 1) {
      var used = {};
      try {
        getSales(false, true).forEach(function (x) {
          if (x.tt && x.fb && String(x.fb).trim().toLowerCase() === lv) used[x.tt] = (used[x.tt] || 0) + 1;
        });
      } catch (e) {}
      hits.sort(function (a, b) { return (used[b.tt] || 0) - (used[a.tt] || 0); });
    }
    return hits[0];
  }

  /* 자동으로 채운 칸을 바로 눌렀으면 통째로 고른다 — 그대로 이름을 쳐도 'Anna TAnna Testest' 처럼 섞이지 않게 (2027-01-03) */
  function pickAll(el, v) {
    [0, 90].forEach(function (ms) {
      setTimeout(function () { try { if (document.activeElement === el && el.value === v) el.select(); } catch (e) {} }, ms);
    });
  }

  /* 한 칸만 넣으면 나머지 한 칸을 빈 자리에 자동으로 채운다 */
  function linkTtFb(which) {
    var ttEl = byId('v2Tt'), fbEl = byId('v2Fb');
    if (!ttEl || !fbEl) return;
    var map;
    try { map = buildMap(); } catch (e) { return; }
    if (which === 'tt') {
      if (!ttEl.value.trim() || fbEl.value.trim()) return;
      var h = nameLookup(map, 'tt', ttEl.value);
      if (h && h.fb) { fbEl.value = h.fb; pickAll(fbEl, h.fb); }
    } else if (which === 'fb') {
      if (!fbEl.value.trim() || ttEl.value.trim()) return;
      var h2 = nameLookup(map, 'fb', fbEl.value);
      if (h2 && h2.tt) { ttEl.value = h2.tt; pickAll(ttEl, h2.tt); }
    }
  }

  function paintFbHit() {
    var box = byId('v2FbHit');
    if (!box) return;
    var tt = ((byId('v2Tt') || {}).value || '').trim();
    var fb = ((byId('v2Fb') || {}).value || '').trim();
    var msg = '';
    var map;
    try { map = buildMap(); } catch (e) { map = {}; }
    if (tt && !fb) {
      var h = nameLookup(map, 'tt', tt);
      if (h && h.fb) msg = '→ ' + t('v2_f_fb') + ': ' + h.fb;
    } else if (fb && !tt) {
      var h2 = nameLookup(map, 'fb', fb);
      if (h2 && h2.tt) msg = '→ ' + t('v2_f_tt') + ': ' + h2.tt;
    }
    box.textContent = msg;
  }

  function quickAdd() {
    if (archiveRec) { flashMsg(t('dl_arch_note') || ''); return; }
    var no = (byId('v2No').value || '').trim();
    var amt = normalizePrice(byId('v2Amt').value || '');
    /* v49 — 음수·잘못된 가격은 저장 차단 + 안내 (쉼표 '12,000' 은 12000 으로 읽힌다) */
    if (Number.isNaN(amt)) { flashMsg(t('msg_price_bad')); try { byId('v2Amt').focus(); } catch (e) {} return; }
    var tt = (byId('v2Tt').value || '').trim();
    var fb = (byId('v2Fb').value || '').trim();
    if (!amt && !tt && !fb) { flashMsg(t('msg_need')); return; }
    /* 한 칸만 넣었으면 고객 지도에서 나머지 한 칸을 채운다 (v1 틱톡·페북 짝 그대로) */
    try {
      var map = buildMap();
      if (tt && !fb) {
        var h = nameLookup(map, 'tt', tt);
        if (h) { tt = h.tt; if (h.fb) fb = h.fb; }
      } else if (fb && !tt) {
        var h2 = nameLookup(map, 'fb', fb);
        if (h2) { fb = h2.fb; tt = h2.tt; }
      } else if (tt && fb) {
        var h3 = nameLookup(map, 'tt', tt);
        if (h3 && h3.fb && h3.fb.toLowerCase() === fb.toLowerCase()) { tt = h3.tt; fb = h3.fb; }
      }
    } catch (e) {}
    if (!amt && !tt) { flashMsg(t('msg_need')); return; }
    try { if (typeof window.syncSaleDate === 'function') window.syncSaleDate(); } catch (e) {}
    var date = (byId('saleDate') && byId('saleDate').value) || todayStr();
    dsCommitSale({ no: no, tt: tt, fb: fb, amount: amt, date: date, seller: SEL_SELLER || null });
    byId('v2Amt').value = '';
    byId('v2Tt').value = '';
    byId('v2Fb').value = '';
    if (byId('v2AutoNo').checked) {
      var m = String(no || '').match(/^(.*?)(\d+)$/);
      byId('v2No').value = m ? (m[1] + (parseInt(m[2], 10) + 1)) : '1';
    } else {
      byId('v2No').value = '';
    }
    renderAll();
    qdSave();   /* v38 — 추가 등록 성공: 비운 칸·다음 번호를 초안에도 그대로 */
    flashMsg(t('msg_saved').replace('{amt}', num(amt)));
    try { byId('v2Tt').focus(); } catch (e) {}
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
    g.items.forEach(function (x) {
      if (x.item) parts.push(x.item);
      if (x.no != null && x.no !== '') parts.push(String(x.no));   /* v35: 상품 번호로도 검색 */
    });
    return squash(parts.join(' '));
  }

  /* ══════════════════════════════════════════════════════════════════
     🧾 v35 — 고객 정산서 보드
     · 2열 영수증 (번호·금액 / 택배비·총합) · 틱톡·페이스북 나란히 · 📋 페북 복사
     · 왼쪽 버튼 순환: 📦 보류(sb_hold_by_fb) → 🚫 취소(휴지통) → ↩️ 복구(정상)
     · 오른쪽 버튼 🤖 AI정산서 보내기 → Firestore shops/dream-sales/ai_send_queue
         status 'queued' → 피클/AI가 'sent' | 'failed' 로 바꾸면 화면에 즉시 반영
       (오프라인·테스트에서는 같은 모양을 기기 저장 sb_ai_send_queue 에만 둔다)
     · 기존 저장값(sb_sale_*, sb_keep_by_fb, sb_trash_by_fb, sb_notice_tpl)은 하나도 안 바꾼다
     ══════════════════════════════════════════════════════════════════ */
  var HOLD_KEY = 'sb_hold_by_fb';
  var AI_KEY = 'sb_ai_send_queue';
  var AI_COL = 'ai_send_queue';

  function holdAll() {
    try { var d = getJSON(HOLD_KEY, {}); return (d && typeof d === 'object' && !Array.isArray(d)) ? d : {}; } catch (e) { return {}; }
  }
  function isHeld(key) { return !!holdAll()[key]; }
  function setHeld(key, on) {
    var d = holdAll();
    if (on) d[key] = { at: new Date().toISOString() }; else delete d[key];
    try { setJSON(HOLD_KEY, d); } catch (e) {}
  }

  /* ══════════════════════════════════════════════════════════════════
     🔎 v42 — AI 상태 태그 · ⚠️ 확인 필요 체크
     · AI 상태 태그: Firestore kv `sb_ai_tags` (아침 8시 AI 체크가 기록한
       값을 kv 로 자동 동기화) 또는 판매 줄의 aiTag / aiStatus 필드.
       맵 모양: { "fb:이름": { "tag": "paid|check|none|delivery", "delivery": true, "note": "..." } }
       (키는 고객 분류표 key 'fb:…' / 'tt:…' 또는 페북 이름 그대로도 된다)
     · ⚠️ 확인 필요: 0원 상품 · needCheck 필요 표시 · AI 상태 태그(check/none)를
       카드 맨 아래 체크박스로 모아 보여 주고, 체크한 값은 sb_need_check_by_fb 에 남긴다.
     ══════════════════════════════════════════════════════════════════ */
  var AI_TAG_KEY = 'sb_ai_tags';
  var NEED_KEY = 'sb_need_check_by_fb';

  function needMapAll() {
    try { var d = getJSON(NEED_KEY, {}); return (d && typeof d === 'object' && !Array.isArray(d)) ? d : {}; } catch (e) { return {}; }
  }
  function isNeedChecked(key, id) { var m = needMapAll(); return !!(m[key] && m[key][id]); }
  function setNeedChecked(key, id, on) {
    var m = needMapAll(); m[key] = m[key] || {};
    if (on) m[key][id] = Date.now(); else delete m[key][id];
    if (!Object.keys(m[key]).length) delete m[key];
    try { setJSON(NEED_KEY, m); } catch (e) {}
  }

  function aiNormTag(v) {
    var s = String(v == null ? '' : v).trim().toLowerCase().replace(/\s+/g, '');
    if (!s) return '';
    if (s === 'paid' || s === '입금완료' || s === 'deposit_ok' || s === 'deposit' || s === 'ok' || s === '🤖ai입금완료') return 'paid';
    if (s === 'check' || s === 'confirm' || s === 'need_check' || s === '입금확인필요' || s === '확인필요' || s === 'warn' || s === '⚠️ai입금확인필요') return 'check';
    if (s === 'delivery' || s === 'ship' || s === '택배요청' || s === '배송요청' || s === '📦택배요청') return 'delivery';
    if (s === 'none' || s === 'unpaid' || s === '미입금' || s === 'no_deposit' || s === 'nodep' || s === '🤖ai입금없음') return 'none';
    return '';
  }

  function aiTagOf(g, key) {
    var out = { tag: '', delivery: false, note: '' };
    var m = {};
    try { m = getJSON(AI_TAG_KEY, {}); } catch (e) { m = {}; }
    var e = null;
    if (m && typeof m === 'object' && !Array.isArray(m)) {
      var fb = String((g && g.fb) || '').trim(), tt = String((g && g.tt) || '').trim();
      var cands = [key];
      if (fb && fb !== '-') { cands.push(fb); cands.push(fb.toLowerCase()); cands.push('fb:' + fb.toLowerCase()); }
      if (tt && tt !== '-') { cands.push(tt); cands.push(tt.toLowerCase()); cands.push('tt:' + tt.toLowerCase()); }
      for (var i = 0; i < cands.length && !e; i++) { var hit = m[cands[i]]; if (hit) e = hit; }
    }
    if (e) {
      var raw = (typeof e === 'string') ? e : (e.tag != null ? e.tag : (e.status != null ? e.status : (e.aiTag != null ? e.aiTag : e.aiStatus)));
      out.tag = aiNormTag(raw);
      out.delivery = !!(e.delivery === true || e.delivery === 'true' || aiNormTag(e.delivery) === 'delivery' || out.tag === 'delivery');
      if (out.tag === 'delivery') out.tag = '';
      var nt = (e.note != null) ? e.note : ((e.text != null) ? e.text : ((e.memo != null) ? e.memo : ''));
      out.note = String(nt == null ? '' : nt).trim();
    } else {
      (g && g.items || []).forEach(function (x) {
        if (!x) return;
        var r = x.aiTag != null ? x.aiTag : (x.aiStatus != null ? x.aiStatus : x.aiCheck);
        var tg = aiNormTag(r);
        if (tg === 'delivery' || x.aiDelivery || x.deliveryRequest) out.delivery = true;
        else if (tg && !out.tag) out.tag = tg;
        var n2 = x.aiNote != null ? x.aiNote : x.aiText;
        if (n2 && !out.note) out.note = String(n2).trim();
      });
    }
    return out;
  }

  function needFlagOf(x) {
    if (!x) return null;
    var v = x.needCheck != null ? x.needCheck : (x.need != null ? x.need : x.check);
    if (v == null || v === false || v === '' || v === 0 || v === '0' || v === 'false') return null;
    if (v === true) return String(x.needNote || x.checkNote || x.aiNote || '').trim();
    return String(v).trim();
  }

  /* 카드 맨 아래 ⚠️ 확인 필요 항목 — 0원 상품 · 필요 표시 · AI 상태 태그 */
  function needRowsOf(g, key) {
    var rows = [];
    if (!g) return rows;
    (g.items || []).forEach(function (x, i) {
      var amt = amtOf(x);
      var refunded = Number(x.refundAmount || 0) > 0;
      var fl = needFlagOf(x);
      if (fl != null || (amt === 0 && !refunded)) {
        rows.push({
          id: 'it:' + (x.id || ('r' + i)), kind: 'item',
          tag: '#' + (x.no || '-'),
          text: fl ? (fl || t('v2_need_flag')) : (String(x.aiNote || x.needNote || '').trim() || t('v2_need_zero'))
        });
      }
    });
    var ai = aiTagOf(g, key);
    if (ai.tag === 'check') {
      rows.push({ id: 'ai:check', kind: 'ai', tag: t('v2_need_tag_dep'),
        text: ai.note ? t('v2_need_ai_check').replace('{note}', ai.note) : t('v2_need_ai_check_basic') });
    }
    if (ai.tag === 'none') {
      rows.push({ id: 'ai:none', kind: 'ai', tag: t('v2_need_tag_dep'), text: t('v2_need_ai_none') });
    }
    return rows;
  }

  function paintNeedHead(panel) {
    var head = panel.querySelector('.v2c-need-h');
    if (!head) return;
    var total = panel.querySelectorAll('.v2c-need-i').length;
    var done = panel.querySelectorAll('.v2c-need-i input:checked').length;
    var all = total > 0 && done === total;
    panel.classList.toggle('all', all);
    head.innerHTML = '';
    head.appendChild(document.createTextNode(all ? '✅ ' : '⚠️ '));
    head.appendChild(el('span', 'nt', all ? t('v2_need_all') : t('v2_need_h')));
    head.appendChild(document.createTextNode(' '));
    head.appendChild(el('b', '', String(total)));
    head.appendChild(document.createTextNode(t('v2_need_unit')));
    head.appendChild(el('span', 'sub', all ? t('v2_need_sub_all') : (done ? t('v2_need_sub_n').replace('{n}', String(done)) : t('v2_need_sub'))));
  }

  function needPanelOf(key, rows) {
    var panel = el('div', 'v2c-need');
    panel.setAttribute('data-need', key);
    panel.appendChild(el('div', 'v2c-need-h'));
    rows.forEach(function (r) {
      var lb = el('label', 'v2c-need-i');
      var inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.checked = isNeedChecked(key, r.id);
      inp.setAttribute('aria-label', t('v2_need_aria') + ' ' + r.text);
      if (inp.checked) lb.classList.add('on');
      lb.appendChild(inp);
      lb.appendChild(el('span', 'v2c-need-tag' + (r.kind === 'item' ? '' : ' warn'), r.tag));
      lb.appendChild(el('span', 'v2c-need-tx', r.text));
      inp.addEventListener('change', function () {
        setNeedChecked(key, r.id, inp.checked);
        lb.classList.toggle('on', inp.checked);
        paintNeedHead(panel);
      });
      panel.appendChild(lb);
    });
    paintNeedHead(panel);
    return panel;
  }

  function shipOf(g) { return Number((g && g.sum) || 0) >= 100000 ? 0 : 5000; }
  function totalOf(g) { return Number((g && g.sum) || 0) + shipOf(g); }
  /* v34.1 환불 반영 금액 (취소 0원 · max(0, amount - refundAmount)) */
  function amtOf(x) {
    try { if (typeof saleValue === 'function') return Number(saleValue(x)) || 0; } catch (e) {}
    return Number((x && x.amount) || 0);
  }

  function groupSig(g) {
    return (g.items || []).map(function (x) {
      return String(x.id || '') + ':' + String(x.no || '') + ':' + amtOf(x);
    }).join('|');
  }

  /* 🌐 v46 — 페북 정산서 본문은 화면 언어(한국어/ไทย/EN)와 상관없이 항상 태국어(th) 양식 고정 (지원님: "페북은 다 태국어야") */
  function fbTh(k) {
    try { if (I18N && I18N.th && I18N.th[k] !== undefined) return I18N.th[k]; } catch (e) {}
    try { if (T2 && T2[k] && T2[k][1] !== undefined) return T2[k][1]; } catch (e2) {}
    return t(k);
  }

  /* 📋 페북 복사 — 페이스북 메신저에 붙여넣기 좋은 정산서 (본문은 항상 태국어 고정 · v46) */
  function fbSettleMsg(g) {
    var ship = shipOf(g), total = totalOf(g);
    var lines = [];
    lines.push('📢 ' + fbTh('fbmsg_head'));
    lines.push(fbTh('fbmsg_tt') + ': ' + ((g.tt && g.tt !== '-') ? g.tt : '-'));
    lines.push(fbTh('fbmsg_fb') + ': ' + ((g.fb && g.fb !== '-') ? g.fb : '-'));
    lines.push('');
    (g.items || []).forEach(function (x) {
      lines.push('(' + (x.no || '-') + ') ' + num(amtOf(x)) + fbTh('won'));
    });
    lines.push('');
    lines.push(fbTh('fbmsg_ship') + ': ' + num(ship) + fbTh('won'));
    lines.push(fbTh('fbmsg_total') + ': ' + num(total) + fbTh('won') + ' (' + (g.items || []).length + fbTh('unit_row') + ')');
    var note = '';
    try { note = getNotice() || ''; } catch (e) { note = ''; }
    if (note) { lines.push(''); lines.push(note); }
    return lines.join('\n');
  }

  function copyFb(txt, btn) {
    var ok = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = txt;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta);
      try { ta.focus(); ta.select(); } catch (e0) {}
      try { ta.setSelectionRange(0, txt.length); } catch (e1) {}
      ok = document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) { ok = false; }
    if (!ok && navigator.clipboard && navigator.clipboard.writeText) {
      try { navigator.clipboard.writeText(txt); ok = true; } catch (e2) {}
    }
    var lb = btn.getAttribute('data-lb') || btn.textContent;
    btn.setAttribute('data-lb', lb);
    btn.textContent = t('fbmsg_copied');
    btn.classList.add('done');
    setTimeout(function () { try { btn.textContent = lb; btn.classList.remove('done'); } catch (e3) {} }, 1500);
    flashMsg(ok ? t('fbmsg_copied_msg') : t('fbmsg_copy_fail'));
    return ok;
  }

  /* ── v47: 📋 복사 — 페이스북 아이디만 복사 (navigator.clipboard 먼저 → 실패하면 execCommand('copy') 폴백) ── */
  function copyIdText(txt, done) {
    var called = false;
    function fin(ok) { if (called) return; called = true; done(ok); }
    function legacy() {
      var ok = false;
      try {
        var ta = document.createElement('textarea');
        ta.value = txt;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
        document.body.appendChild(ta);
        try { ta.focus(); ta.select(); } catch (e0) {}
        try { ta.setSelectionRange(0, String(txt).length); } catch (e1) {}
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) { ok = false; }
      fin(ok);
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        var p = navigator.clipboard.writeText(txt);
        if (p && typeof p.then === 'function') { p.then(function () { fin(true); }, legacy); return; }
        fin(true); return;
      }
    } catch (e) {}
    legacy();
  }

  function copyFbId(txt, btn) {
    var v = String(txt == null ? '' : txt).trim();
    if (!v || !btn) return;
    var lb = btn.getAttribute('data-lb') || btn.textContent;
    btn.setAttribute('data-lb', lb);
    copyIdText(v, function (ok) {
      if (ok) {
        btn.textContent = t('fbmsg_copied');
        btn.classList.add('done');
      }
      flashMsg(ok ? t('id_fb_copied_msg') : t('fbmsg_copy_fail'));
      setTimeout(function () {
        try { btn.textContent = btn.getAttribute('data-lb') || lb; btn.classList.remove('done'); } catch (e) {}
      }, 1500);
    });
  }

  /* ── 🤖 AI정산서 발송 큐 ── */
  var AIQ = { items: {}, ready: false, watching: false, un: null, fails: 0, dead: false };

  function aiDocIdOf(key) {
    var s = String(key || '');
    try {
      var b = btoa(unescape(encodeURIComponent(s)));
      return 'q' + b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch (e) { return 'q' + s.replace(/[^0-9A-Za-z_-]/g, '_'); }
  }
  function aiNormStatus(st) { return st === 'sent' ? 'sent' : (st === 'failed' ? 'failed' : 'queued'); }
  function aiLoadLocal() {
    try {
      var raw = (typeof STORE_GC !== 'undefined' && STORE_GC.hydrated && STORE_GC.hydrated[AI_KEY] != null)
        ? STORE_GC.hydrated[AI_KEY] : localStorage.getItem(AI_KEY);
      var d = JSON.parse(raw || '{}');
      AIQ.items = (d && typeof d === 'object' && !Array.isArray(d)) ? d : {};
    } catch (e) { AIQ.items = {}; }
  }
  function aiSaveLocal() {
    var raw = JSON.stringify(AIQ.items);
    try {
      /* v36: 저장공간이 꽉 차면 오래된 사본을 정리한 뒤 저장하고, 그래도 안 되면 메모리 사본으로 유지 */
      if (typeof window.lsSetRaw === 'function') {
        if (!window.lsSetRaw(AI_KEY, raw) && typeof STORE_GC !== 'undefined') STORE_GC.hydrated[AI_KEY] = raw;
      } else localStorage.setItem(AI_KEY, raw);
    } catch (e) {
      try { if (typeof STORE_GC !== 'undefined') STORE_GC.hydrated[AI_KEY] = raw; } catch (e2) {}
    }
  }
  function aiCloudOn() {
    try {
      if (typeof TEST !== 'undefined' && TEST) return false;
      if (typeof CL === 'undefined' || !CL || !CL.on || !CL.fs || !CL.db) return false;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
      return true;
    } catch (e) { return false; }
  }
  /* v36: ?shop=dream-sales-test36 검증 구역도 같은 경로 규칙을 따른다 (운영은 shops/dream-sales) */
  function shopPathArgs() {
    return (typeof SHOP_PATH !== 'undefined' && Array.isArray(SHOP_PATH) && SHOP_PATH.length === 2)
      ? SHOP_PATH : ['shops', 'dream-sales'];
  }
  function aiDocRef(id) { return CL.fs.doc.apply(null, [CL.db].concat(shopPathArgs(), [AI_COL, String(id)])); }
  function aiColRef() { return CL.fs.collection.apply(null, [CL.db].concat(shopPathArgs(), [AI_COL])); }

  function aiEntryOf(g, key) {
    if (!g) return null;
    var e = AIQ.items[aiDocIdOf(key || g.key)];
    if (!e) return null;
    /* 정산 내용이 바뀐 뒤에는 지난 발송 상태를 그대로 보여 주지 않는다 (다시 보내야 함) */
    if (e.sig && e.sig !== groupSig(g)) return null;
    return e;
  }
  function aiStatusOf(g, key) { var e = aiEntryOf(g, key); return e ? aiNormStatus(e.status) : ''; }

  function aiPayloadOf(g, prev, pick) {
    var ship = shipOf(g), subtotal = Number(g.sum || 0), total = subtotal + ship;
    var nm = (g.fb && g.fb !== '-') ? g.fb : (g.tt || '');
    var kr = null;
    try { kr = krNameOf(g); } catch (e) { kr = null; }
    return {
      key: g.key, date: todayStr(), fb: g.fb || '', tt: g.tt || '', name: nm,
      kr: (kr && kr.name) || '',
      items: (g.items || []).map(function (x) { return { id: x.id || '', no: x.no || '', amount: amtOf(x), origAmount: Number(x.amount || 0), refundAmount: Number(x.refundAmount || 0) }; }),
      nos: (g.items || []).map(function (x) { return x.no || '-'; }).join(', '),
      count: (g.items || []).length,
      subtotal: subtotal, shipFee: ship, total: total,
      text: fbSettleMsg(g), sig: groupSig(g),
      status: 'queued',
      /* v45: 다시 보낼 때는 지난 실패 사유·후보를 비우고, 후보 선택이면 고른 방 이름을 담는다 */
      pick: pick ? String(pick) : '', failReason: '', cand: [],
      attempts: ((prev && prev.attempts) || 0) + 1,
      requestedAt: Date.now(), updatedAt: Date.now(),
      lang: LANG, by: (typeof CL !== 'undefined' && CL && CL.dev) || ''
    };
  }

  function aiRequest(g, opts) {
    opts = opts || {};
    if (!g || !g.key) return '';
    var id = aiDocIdOf(g.key);
    var ex = AIQ.items[id];
    var exSt = ex ? aiNormStatus(ex.status) : '';
    var sameSig = !!(ex && ex.sig && ex.sig === groupSig(g));
    if (ex && sameSig && exSt === 'queued') { if (!opts.quiet) flashMsg(t('ai_already_queued')); return 'queued'; }
    if (ex && sameSig && exSt === 'sent') { if (!opts.quiet) flashMsg(t('ai_already_sent')); return 'sent'; }
    var payload = aiPayloadOf(g, sameSig ? ex : null, opts.pick);
    var cloud = aiCloudOn();
    if (!cloud) payload._pending = true;
    AIQ.items[id] = payload;
    aiSaveLocal();
    try { paint(); } catch (e0) {}
    if (!opts.quiet) flashMsg(opts.pick ? t('v45_pick_toast').replace('{room}', String(opts.pick)) : t('ai_queued_msg'));
    if (cloud) {
      try {
        var w = Object.assign({}, payload); delete w._pending;
        CL.fs.setDoc(aiDocRef(id), w, { merge: true }).then(function () {
          if (AIQ.items[id] === payload) { delete payload._pending; aiSaveLocal(); }
        }).catch(function (e) {
          console.warn('[ai queue] write', e && e.message);
          if (AIQ.items[id] === payload) {
            if (ex) AIQ.items[id] = ex; else delete AIQ.items[id];
            aiSaveLocal();
            try { paint(); } catch (e1) {}
            flashMsg(t('ai_fail_req'));
          }
        });
      } catch (e) {
        if (AIQ.items[id] === payload) {
          if (ex) AIQ.items[id] = ex; else delete AIQ.items[id];
          aiSaveLocal();
          try { paint(); } catch (e1) {}
          flashMsg(t('ai_fail_req'));
        }
      }
    }
    return 'queued';
  }

  function aiRemove(id) {
    var prev = AIQ.items[id];
    if (!prev) return;
    delete AIQ.items[id];
    aiSaveLocal();
    if (aiCloudOn()) {
      try {
        CL.fs.deleteDoc(aiDocRef(id)).catch(function () {
          if (!AIQ.items[id]) { AIQ.items[id] = prev; aiSaveLocal(); try { paint(); } catch (e) {} }
        });
      } catch (e) {}
    }
  }

  function aiPushPending(id, loc) {
    if (!aiCloudOn()) return;
    try {
      var w = Object.assign({}, loc); delete w._pending;
      CL.fs.setDoc(aiDocRef(id), w, { merge: true }).then(function () {
        delete loc._pending; aiSaveLocal();
      }).catch(function () {});
    } catch (e) {}
  }

  function aiWatch() {
    if (AIQ.watching) return;
    if (!aiCloudOn()) return;
    try {
      var fs = CL.fs;
      AIQ.watching = true;
      AIQ.un = fs.onSnapshot(fs.query(aiColRef()), function (qs) {
        var items = {};
        qs.forEach(function (d) { var v = d.data() || {}; v._id = d.id; items[d.id] = v; });
        Object.keys(AIQ.items).forEach(function (id) {
          var loc = AIQ.items[id];
          if (loc && loc._pending && !items[id]) { items[id] = loc; aiPushPending(id, loc); }
        });
        AIQ.items = items; AIQ.ready = true;
        aiSaveLocal();
        try { paint(); } catch (e) {}
      }, function (e) {
        console.warn('[ai queue] watch', e && e.message);
        AIQ.watching = false;
        AIQ.fails = (AIQ.fails || 0) + 1;
        var code = (e && e.code) || '';
        if (code === 'permission-denied' || code === 'failed-precondition' || AIQ.fails >= 4) AIQ.dead = true;
      });
    } catch (e) {
      AIQ.watching = false; AIQ.fails = (AIQ.fails || 0) + 1;
      if (AIQ.fails >= 4) AIQ.dead = true;
      console.warn('[ai queue] watch', e && e.message);
    }
  }

  /* ── 오늘 취소된 고객 (휴지통) — 카드로 남겨 ↩️ 복구 버튼으로 되살린다 ── */
  function localDateOfIso(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    } catch (e) { return ''; }
  }

  function canceledNow() {
    var out = [];
    if (typeof trashList !== 'function') return out;
    var tl = [];
    try { tl = trashList() || []; } catch (e) { tl = []; }
    var td = todayStr();
    tl.forEach(function (e) {
      if (!e || !e.items || !e.items.length) return;
      var isToday = localDateOfIso(e.at) === td;
      if (!isToday) isToday = e.items.some(function (it) { return it && (localDateOfIso(it.at) === td || it.date === td); });
      if (!isToday) return;
      var items = e.items.map(function (it) {
        return {
          id: it.id, no: it.no || '', amount: Number(it.amount || 0), date: it.date || '',
          seller: it.seller || 's1', sellerName: it.sellerName || '',
          paid: it.paid === 'paid' ? 'paid' : 'unpaid', tt: it.tt || '', fb: it.fb || '', refundAmount: Number(it.refundAmount || 0)
        };
      });
      var sum = 0; items.forEach(function (x) { sum += amtOf(x); });
      out.push({
        key: e.key, canceled: true,
        g: { key: e.key, tt: e.tt || '-', fb: e.fb || '-', items: items, sum: sum, paid: 0 }
      });
    });
    return out;
  }

  /* 이번에 보이는 고객 전체 = 지금 장부 + 오늘 취소(휴지통) — 자리(Q.pos) 기억으로 순서 고정 */
  function custUniverse() {
    var live = [];
    try { live = custGroupsNow(); } catch (e) { live = []; }
    var has = {};
    live.forEach(function (o) { has[o.key] = true; });
    var extra = archiveRec ? [] : canceledNow().filter(function (o) { return !has[o.key]; });
    var list = live.map(function (o) { return { g: o.g, key: o.key, h: o.h, canceled: false }; })
      .concat(extra.map(function (o) { return { g: o.g, key: o.key, h: null, canceled: true }; }));
    list.forEach(function (o, i) {
      o._ord = (Q.pos && Q.pos[o.key] != null) ? Q.pos[o.key] : (100000 + i);
    });
    list.sort(function (a, b) { return a._ord - b._ord; });
    return list;
  }

  function filteredGroups() {
    var all = custUniverse();
    var q = squash(Q.q);
    var out = all.filter(function (o) {
      var g = o.g;
      if (Q.filter !== 'all' && o.canceled) return false;
      if (Q.filter === 'todo' && groupDone(g)) return false;
      if (Q.filter === 'unpaid' && !g.items.some(function (x) { return x.paid !== 'paid'; })) return false;
      if (Q.filter === 'keep' && !isKeptGroup(g)) return false;
      if (Q.ai !== 'all') {
        if (o.canceled) return false;
        if (aiStatusOf(g) !== Q.ai) return false;
      }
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

  /* ── ✏️ 고정멘트(계좌 · 안내 문구) — 검색창 아래에서 바로 고친다 ── */
  var MSG_OPEN = false;

  function wireMsg() {
    var b = byId('v2MsgBtn'), box = byId('v2MsgBox'), ta = byId('v2MsgTa');
    if (!b || !box) return;
    b.addEventListener('click', function () {
      MSG_OPEN = !MSG_OPEN;
      if (MSG_OPEN && ta) {
        try { ta.value = getNotice(); } catch (e) { ta.value = ''; }
        try { ta.focus(); } catch (e) {}
      }
      paintMsg();
    });
    var cv = byId('v2MsgCancel');
    if (cv) cv.addEventListener('click', function () { MSG_OPEN = false; paintMsg(); });
    var sv = byId('v2MsgSave');
    if (sv) sv.addEventListener('click', function () {
      var v = ta ? ta.value : '';
      try { saveNotice(v); fillNotice(); } catch (e) {}
      MSG_OPEN = false;
      paintMsg();
      flashMsg(t('v2x_msg_saved'));
    });
  }

  function paintMsg() {
    var b = byId('v2MsgBtn');
    if (b) b.textContent = t('v2x_msg_btn');
    var note = '';
    try { note = getNotice() || ''; } catch (e) { note = ''; }
    var line = String(note).split('\n').filter(function (s) { return s.trim(); })[0] || '';
    var pv = byId('v2MsgPv');
    if (pv) pv.textContent = line || t('v2x_msg_empty');
    var box = byId('v2MsgBox');
    if (box) box.hidden = !MSG_OPEN;
    var mt = byId('v2MsgT'); if (mt) mt.textContent = t('v2x_msg_t');
    var mh = byId('v2MsgH'); if (mh) mh.textContent = t('v2x_msg_h');
    var mc = byId('v2MsgCancel'); if (mc) mc.textContent = t('v2x_msg_cancel');
    var ms = byId('v2MsgSave'); if (ms) ms.textContent = t('v2x_msg_save');
    var ta = byId('v2MsgTa');
    if (ta) ta.setAttribute('aria-label', t('v2x_msg_t'));
  }

  /* ══════════════════════════════════════════════════════════════════
     🧹 v45 — AI 대행발송 결과: 미전송(실패·후보 선택) 맨 위 정렬 + 요약 바
     · AI 대행발송 결과(status 'failed')가 하나도 없으면 기존 화면 그대로.
     · failed 가 1명 이상이면:
         ① 상단 반반 요약 바  ⚠️ 미전송 N명 / ✅ 발송 완료 M명
         ② 맨 위 강조 카드 — 발송 실패(연빨강) · 후보 선택 필요(연앰버)
         ③ 아래 ✅ 발송 완료 (M명) 접힘 바 (기본 접힘 → 누르면 기존 카드 펼침)
     · 다시 보내기 = 기존 aiRequest 그대로 · 후보 선택 = 고른 방 이름을 pick 에 넣어 재요청
     ══════════════════════════════════════════════════════════════════ */
  function v45CandsOf(e) {
    var out = [];
    function add(c) {
      if (c == null) return;
      if (typeof c === 'object') c = c.name || c.room || c.title || c.id || '';
      c = String(c).trim(); if (c && out.indexOf(c) === -1) out.push(c);
    }
    if (e) {
      if (Object.prototype.toString.call(e.cand) === '[object Array]') e.cand.forEach(add);
      if (!out.length && Object.prototype.toString.call(e.candidates) === '[object Array]') e.candidates.forEach(add);
      if (!out.length) {
        /* 후보 배열이 없는 예전 문서 — failReason 괄호 안 후보 (seori v26 과 같은 규칙) */
        var fr = String(e.failReason || '').split(/\s+—\s+/)[0];
        var a = fr.match(/후보[^()]*방\s*\(/) ? fr.indexOf('(') : -1, b = fr.lastIndexOf(')');
        if (a >= 0 && b > a) fr.slice(a + 1, b).split(/[·,、\/]/).forEach(function (s) { add(String(s || '').replace(/\s*등\s*$/, '')); });
      }
    }
    return out;
  }

  function v45Entry(o) {
    if (!o || o.canceled) return null;
    var e = aiEntryOf(o.g, o.key);
    if (!e) return null;
    var st = aiNormStatus(e.status);
    if (st === 'sent' || st === 'queued') return { kind: st, e: e };
    if (st !== 'failed') return null;
    var cand = v45CandsOf(e);
    return { kind: cand.length ? 'cand' : 'fail', e: e, cand: cand, reason: String(e.failReason || '').trim() };
  }

  function v45Plan(shown) {
    var out = { active: false, unsent: [], sent: [], rest: [], kind: {}, info: {} };
    var d = vdCur();
    if (Q.v45Date !== d) { Q.v45Date = d; Q.v45Open = false; }
    var archive = false;
    try { archive = !!archiveRec; } catch (e0) { archive = false; }
    (shown || []).forEach(function (o) {
      var v = archive ? null : v45Entry(o);
      if (v && (v.kind === 'fail' || v.kind === 'cand')) { out.unsent.push(o); out.kind[o.key] = 'unsent'; out.info[o.key] = v; }
      else if (v && v.kind === 'sent') { out.sent.push(o); out.kind[o.key] = 'sent'; }
      else { out.rest.push(o); out.kind[o.key] = o.canceled ? 'cancel' : (v && v.kind === 'queued' ? 'queued' : 'none'); }
    });
    out.active = out.unsent.length > 0;
    if (!out.active) Q.v45Open = false;
    return out;
  }

  /* 모두선택·일괄발송 대상 — v45 강조 카드(체크박스 없음)와 접어 둔 발송 완료 카드는 뺀다 */
  function v45Selable(shown) {
    var p = v45Plan(shown);
    return shown.filter(function (o) {
      if (o.canceled) return false;
      if (p.active) {
        if (p.kind[o.key] === 'unsent') return false;
        if (p.kind[o.key] === 'sent' && !Q.v45Open) return false;
      }
      return true;
    });
  }

  function v45Summary(p) {
    var bar = el('div', 'v45-sum');
    bar.id = 'v45Sum';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', t('v45_sum_aria'));
    var l = el('div', 'v45-seg unsent');
    l.appendChild(el('b', '', t('v45_unsent_n').replace('{n}', String(p.unsent.length))));
    l.appendChild(el('small', '', t('v45_unsent_sub')));
    var r = el('div', 'v45-seg sent');
    r.appendChild(el('b', '', t('v45_sent_n').replace('{n}', String(p.sent.length))));
    r.appendChild(el('small', '', t('v45_sent_sub')));
    bar.appendChild(l); bar.appendChild(r);
    return bar;
  }

  function v45ReasonOf(v) {
    if (v.kind === 'cand') {
      var n = String(v.cand.length);
      return { chip: t('v45_r_cand_n').replace('{n}', n), desc: t('v45_r_cand_desc').replace('{n}', n) };
    }
    var fr = v.reason || '';
    if (/24\s*시간|24\s*h|24\s*hour|limit|제한|차단|blocked|rate/i.test(fr)) return { chip: t('v45_r_limit'), desc: t('v45_r_limit_desc') };
    if (/나감|나갔|left/i.test(fr)) return { chip: t('v45_r_left'), desc: t('v45_r_left_desc') };
    if (/방|대화방|채널|room|chat/i.test(fr) && /없|못|찾|not|no\s/i.test(fr)) return { chip: t('v45_r_noroom'), desc: t('v45_r_noroom_desc') };
    if (fr) return { chip: fr.length > 14 ? fr.slice(0, 13) + '…' : fr, desc: fr };
    return { chip: t('v45_r_fail'), desc: t('v45_r_fail_desc') };
  }

  function v45Card(o, v) {
    var g = o.g, key = o.key, kind = v.kind;
    var art = el('article', 'v45-card ' + kind);
    art.setAttribute('data-key', key);
    art.setAttribute('data-v45', kind);
    var top = el('div', 'v45-top');
    var nm = (g.fb && g.fb !== '-') ? g.fb : (g.tt || '-');
    var nmEl = el('span', 'v45-name', nm); nmEl.title = nm;
    top.appendChild(nmEl);
    top.appendChild(el('span', 'v45-badge', kind === 'cand' ? t('v45_badge_cand') : t('v45_badge_fail')));
    var amt = el('span', 'v45-amt', num(totalOf(g)));
    amt.appendChild(el('small', '', t('won')));
    top.appendChild(amt);
    art.appendChild(top);

    var rs = v45ReasonOf(v);
    var rr = el('div', 'v45-reason');
    rr.appendChild(el('span', 'v45-chip', rs.chip));
    var desc = el('span', 'v45-desc', rs.desc); desc.title = rs.desc;
    rr.appendChild(desc);
    art.appendChild(rr);

    var acts = el('div', 'v45-acts');
    var pri = el('button', 'v45-btn primary', kind === 'cand' ? t('v45_pick') : t('v45_resend'));
    pri.type = 'button';
    pri.setAttribute('data-v45-act', kind === 'cand' ? 'pick' : 'retry');
    pri.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (kind === 'cand') openV45Pick(key, v.cand);
      else aiRequest(g);
    });
    acts.appendChild(pri);
    var cp = el('button', 'v45-btn copy', t('v45_copy'));
    cp.type = 'button';
    cp.setAttribute('data-v45-act', 'copy');
    cp.addEventListener('click', function (ev) { ev.stopPropagation(); copyFb(fbSettleMsg(g), cp); });
    acts.appendChild(cp);
    art.appendChild(acts);
    return art;
  }

  function v45SentBar(p) {
    var b = el('button', 'v45-sentbar');
    b.type = 'button';
    b.id = 'v45SentBar';
    b.setAttribute('aria-expanded', Q.v45Open ? 'true' : 'false');
    b.appendChild(el('span', 'v45-sb-t', t('v45_sent_bar').replace('{n}', String(p.sent.length))));
    b.appendChild(el('span', 'v45-sb-open', Q.v45Open ? t('v45_close') : t('v45_open')));
    b.addEventListener('click', function () { Q.v45Open = !Q.v45Open; paintCust(); });
    return b;
  }

  /* ── 후보 선택 바텀시트 ── */
  var V45PICK = { key: '', cand: [] };
  function buildV45Pick() {
    if (byId('v45Pick')) return;
    var w = el('div', 'v2sl-sheetw');
    w.id = 'v45Pick'; w.hidden = true;
    w.innerHTML =
      '<div class="v2sl-bg" data-v45-pickclose="1"></div>' +
      '<div class="v2sl-sheet v45-picksheet" role="dialog" aria-modal="true" aria-labelledby="v45PickTtl">' +
        '<div class="v2sl-sh"><h2 id="v45PickTtl"></h2><button type="button" class="v2sl-x" data-v45-pickclose="1">✕</button></div>' +
        '<p class="v45-pick-sub" id="v45PickSub"></p>' +
        '<div class="v45-pick-list" id="v45PickList"></div>' +
        '<button type="button" class="v45-pick-cancel" id="v45PickCancel" data-v45-pickclose="1"></button>' +
      '</div>';
    document.body.appendChild(w);
    w.addEventListener('click', function (ev) {
      var c = ev.target.closest ? ev.target.closest('[data-v45-pickclose]') : null;
      if (c) closeV45Pick();
    });
    byId('v45PickList').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-v45-room]') : null;
      if (!b) return;
      var room = V45PICK.cand[Number(b.getAttribute('data-v45-room'))];
      if (room == null) return;
      var key = V45PICK.key; V45PICK.key = ''; V45PICK.cand = [];
      var box = byId('v45Pick'); if (box) box.hidden = true;
      v45DoPick(key, room);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && V45PICK.key) closeV45Pick();
    });
  }
  function openV45Pick(key, cand) {
    buildV45Pick();
    V45PICK.key = key; V45PICK.cand = (cand || []).slice();
    var o = findUni(key); var nm = '-';
    if (o) nm = (o.g.fb && o.g.fb !== '-') ? o.g.fb : (o.g.tt || '-');
    var ttl = byId('v45PickTtl'); if (ttl) ttl.textContent = t('v45_pick_ttl');
    var sub = byId('v45PickSub'); if (sub) sub.textContent = t('v45_pick_sub').replace('{name}', nm).replace('{n}', String(V45PICK.cand.length));
    var list = byId('v45PickList'); list.innerHTML = '';
    V45PICK.cand.forEach(function (room, i) {
      var b = el('button', 'v45-pick-room');
      b.type = 'button';
      b.setAttribute('data-v45-room', String(i));
      b.setAttribute('aria-label', t('v45_pick_aria').replace('{room}', room));
      b.appendChild(el('span', 'v45-pick-n', room));
      b.appendChild(el('span', 'v45-pick-go', '›'));
      list.appendChild(b);
    });
    var cc = byId('v45PickCancel'); if (cc) cc.textContent = t('v45_pick_cancel');
    var box = byId('v45Pick'); if (box) box.hidden = false;
  }
  function closeV45Pick() {
    V45PICK.key = ''; V45PICK.cand = [];
    var box = byId('v45Pick'); if (box) box.hidden = true;
  }
  function v45DoPick(key, room) {
    var o = findUni(key);
    if (!o || o.canceled) return;
    aiRequest(o.g, { pick: room });
  }

  function paintCust() {
    var box = byId('v2CustList');
    if (!box) return;
    var f = filteredGroups();
    var all = f.all, shown = f.shown;

    /* 자리 기억 — 처음 보는 고객은 지금 순서대로 번호를 붙여 둔다 (취소→복구해도 제자리) */
    if (!Q.pos) Q.pos = {};
    all.forEach(function (o) {
      if (Q.pos[o.key] == null) { Q.posNext = (Q.posNext || 0) + 1; Q.pos[o.key] = Q.posNext; }
    });

    var title = byId('v2CustTitle');
    if (title) title.textContent = t('tab_cust');
    var cn = byId('v2CustN');
    if (cn) cn.textContent = all.length + (LANG === 'th' ? ' คน' : '명');

    var input = byId('v2q');
    if (input) {
      input.setAttribute('placeholder', t('v2_search_board'));
      if (input.value !== Q.q) input.value = Q.q;
    }
    var tip = byId('v2Tip');
    if (tip) tip.innerHTML = t(ROLE === 'owner' ? 'v2_tip_o' : 'v2_tip_s');

    var live = all.filter(function (o) { return !o.canceled; });

    /* 칩 — 기존 분류 필터 */
    var chips = byId('v2Chips');
    if (chips) {
      var counts = {
        all: all.length,
        todo: live.filter(function (o) { return !groupDone(o.g); }).length,
        unpaid: live.filter(function (o) { return o.g.items.some(function (x) { return x.paid !== 'paid'; }); }).length,
        keep: live.filter(function (o) { return isKeptGroup(o.g); }).length
      };
      var defs = [['all', t('v2_f_all')], ['todo', t('v2_f_todo')], ['unpaid', t('v2_f_unpaid')], ['keep', t('v2_f_keep')]];
      var sig = defs.map(function (d) { return d[1] + counts[d[0]]; }).join('|') + '#' + Q.filter;
      if (chips.getAttribute('data-sig') !== sig) {
        chips.setAttribute('data-sig', sig);
        chips.innerHTML = '';
        defs.forEach(function (d) {
          var b = el('button', 'v2chip' + (Q.filter === d[0] ? ' on' : ''), d[1]);
          b.type = 'button';
          b.setAttribute('data-f', d[0]);
          var n = el('b', '', String(counts[d[0]]));
          b.appendChild(n);
          b.addEventListener('click', function () {
            Q.filter = d[0];
            Q.sel = {};
            chips.setAttribute('data-sig', '');
            paintCust();
          });
          chips.appendChild(b);
        });
      }
    }

    /* 칩 — 발송 상태 분류 (전체 · ✅ 발송완료 · ⚠️ 발송실패 · ⏳ 발송대기) */
    var aibox = byId('v2aiChips');
    if (aibox) {
      var aiCounts = {
        all: all.length,
        sent: live.filter(function (o) { return aiStatusOf(o.g) === 'sent'; }).length,
        failed: live.filter(function (o) { return aiStatusOf(o.g) === 'failed'; }).length,
        queued: live.filter(function (o) { return aiStatusOf(o.g) === 'queued'; }).length
      };
      var adefs = [['all', t('ai_f_all')], ['sent', t('ai_f_sent')], ['failed', t('ai_f_failed')], ['queued', t('ai_f_queued')]];
      var asig = adefs.map(function (d) { return d[1] + aiCounts[d[0]]; }).join('|') + '#' + Q.ai;
      if (aibox.getAttribute('data-sig') !== asig) {
        aibox.setAttribute('data-sig', asig);
        aibox.innerHTML = '';
        adefs.forEach(function (d) {
          var b = el('button', 'v2chip v2aichip ' + d[0] + (Q.ai === d[0] ? ' on' : ''), d[1]);
          b.type = 'button';
          b.setAttribute('data-ai-f', d[0]);
          b.appendChild(el('b', '', String(aiCounts[d[0]])));
          b.addEventListener('click', function () {
            Q.ai = d[0];
            Q.sel = {};
            aibox.setAttribute('data-sig', '');
            paintCust();
          });
          aibox.appendChild(b);
        });
      }
    }

    /* v45 — AI 대행발송 결과가 있으면 미전송(실패·후보 선택)을 맨 위로 (없으면 기존 화면 그대로) */
    var vp = v45Plan(shown);

    /* 상단 고정 툴바 — 모두선택 · 선택 일괄 AI정산서 보내기 (v45 강조 카드·접힌 완료 카드는 제외) */
    var selable = shown.filter(function (o) {
      if (o.canceled) return false;
      if (vp.active) {
        if (vp.kind[o.key] === 'unsent') return false;
        if (vp.kind[o.key] === 'sent' && !Q.v45Open) return false;
      }
      return true;
    });
    var selN = selable.filter(function (o) { return !!Q.sel[o.key]; }).length;
    var sa = byId('v2SelAll');
    if (sa) {
      sa.checked = selable.length > 0 && selN === selable.length;
      sa.indeterminate = selN > 0 && selN < selable.length;
      sa.disabled = selable.length === 0;
    }
    var salb = byId('v2SelAllLb');
    if (salb) salb.textContent = t('ai_sel_all');
    var bulk = byId('v2BulkAi');
    if (bulk) {
      bulk.disabled = selN === 0;
      bulk.classList.toggle('on', selN > 0);
      bulk.setAttribute('aria-disabled', selN > 0 ? 'false' : 'true');
      bulk.setAttribute('aria-label', t('ai_bulk'));
    }
    var bpre = byId('v2BulkPre'); if (bpre) bpre.textContent = t('v2_bulk_pre');
    var bn = byId('v2BulkN'); if (bn) bn.textContent = selN + t('v2_bulk_unit');
    var bpost = byId('v2BulkPost'); if (bpost) bpost.textContent = t('v2_bulk_post');

    paintHits(shown);

    box.innerHTML = '';
    if (!shown.length) {
      box.appendChild(el('div', 'v2c-empty', all.length ? t('v2_shown').replace('{n}', '0') : t('v2_empty')));
    }
    if (vp.active) {
      /* ① 상단 요약 바 → ② 맨 위 미전송 카드 → ③ 발송 완료 접힘 바(+펼치면 기존 카드) → 나머지 카드 */
      box.appendChild(v45Summary(vp));
      vp.unsent.forEach(function (o) { box.appendChild(v45Card(o, vp.info[o.key])); });
      if (vp.sent.length) box.appendChild(v45SentBar(vp));
      if (vp.sent.length && Q.v45Open) vp.sent.forEach(function (o) { box.appendChild(custRow(o)); });
      vp.rest.forEach(function (o) { box.appendChild(custRow(o)); });
      if (vp.sent.length) box.appendChild(el('div', 'v45-hint', t('v45_hint').replace('{u}', String(vp.unsent.length)).replace('{s}', String(vp.sent.length))));
      else box.appendChild(el('div', 'v45-hint', t('v45_hint_only').replace('{u}', String(vp.unsent.length))));
    } else {
      shown.forEach(function (o) { box.appendChild(custRow(o)); });
    }

    var foot = byId('v2CustFoot');
    if (foot) {
      var base = Q.q
        ? t('v2_shown').replace('{n}', String(shown.length)) + ' · 「' + Q.q + '」'
        : t('v2_shown').replace('{n}', String(shown.length)) + ' · ' + t('v2_f_todo') + ' ' + live.filter(function (o) { return !groupDone(o.g); }).length;
      foot.textContent = ROLE === 'owner' ? base + ' · ' + t('v2_kr_foot') : base;
    }
    paintMsg();
  }

  /* 검색 결과 칩 — 누르면 그 카드로 점프 */
  function paintHits(shown) {
    var hitBox = byId('v2Hits');
    if (!hitBox) return;
    var q = String(Q.q || '').trim();
    hitBox.innerHTML = '';
    if (!q) { hitBox.hidden = true; return; }
    hitBox.hidden = false;
    shown.slice(0, 8).forEach(function (o) {
      var g = o.g;
      var nm = (g.fb && g.fb !== '-') ? g.fb : (g.tt || '-');
      var lab = nm;
      if (g.tt && g.tt !== '-' && g.tt !== nm) lab += ' · ' + g.tt;
      var b = el('button', 'v2hit', lab);
      b.type = 'button';
      b.setAttribute('data-hit', o.key);
      b.addEventListener('click', function () { jumpToCard(o.key); });
      hitBox.appendChild(b);
    });
  }

  function jumpToCard(key) {
    var box = byId('v2CustList');
    if (!box) return;
    var node = null;
    Array.prototype.forEach.call(box.children, function (c) {
      if (c && c.getAttribute && c.getAttribute('data-key') === key) node = c;
    });
    if (!node) return;
    try { node.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    catch (e) { try { node.scrollIntoView(); } catch (e2) {} }
    try { node.classList.remove('hitpulse'); void node.offsetWidth; node.classList.add('hitpulse'); } catch (e3) {}
    setTimeout(function () { try { node.classList.remove('hitpulse'); } catch (e4) {} }, 1400);
  }

  function findUni(key) {
    var l = custUniverse();
    for (var i = 0; i < l.length; i++) if (l[i].key === key) return l[i];
    return null;
  }

  /* 왼쪽 버튼 순환: 📦 보류 → 🚫 취소 → ↩️ 복구 */
  function cycleHold(key) {
    if (!findUni(key)) return;
    setHeld(key, true);
    try { groupKeep(key); } catch (e) { console.warn('[cycle hold]', e); }
    try { paint(); } catch (e2) {}
  }
  function cycleCancel(key) {
    var o = findUni(key);
    if (!o || o.canceled) return;
    var id = aiDocIdOf(key);
    var e = AIQ.items[id];
    if (e && aiNormStatus(e.status) !== 'sent') aiRemove(id);   /* 대기·실패 건은 취소하면 빼 둔다 */
    setHeld(key, false);
    try { groupCancel(key); } catch (err) { console.warn('[cycle cancel]', err); }
    try { paint(); } catch (err2) {}
  }
  function cycleRestore(key) {
    try { trashRestore(key); } catch (err) { console.warn('[cycle restore]', err); }
    setHeld(key, false);
    try { paint(); } catch (err2) {}
  }

  function custRow(o) {
    var g = o.g, key = o.key, canceled = !!o.canceled;
    var st = canceled ? '' : aiStatusOf(g);
    var art = el('article', 'v2cust' + (canceled ? ' ai-cancel' : (st ? ' ai-' + st : '')) + ((!canceled && Q.sel[key]) ? ' sel' : ''));
    art.setAttribute('data-key', key);
    art.setAttribute('data-ai', canceled ? 'cancel' : st);

    /* ── v47: 헤더 1줄 = 체크박스 · 틱톡 칩 + 틱톡 아이디(26px·800) · 한국어 알약 · [오른쪽] 금액 + 발송 상태(그대로) ── */
    var top = el('div', 'v2c-top');
    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.className = 'v2c-cbx';
    cb.checked = !canceled && !!Q.sel[key];
    cb.disabled = canceled;
    cb.setAttribute('aria-label', t('ai_sel_aria') + ' ' + ((g.fb && g.fb !== '-') ? g.fb : (g.tt || '')));
    cb.addEventListener('click', function (ev) { ev.stopPropagation(); });
    cb.addEventListener('change', function () {
      if (cb.checked) Q.sel[key] = true; else delete Q.sel[key];
      paintCust();
    });
    top.appendChild(cb);

    var ttVal = (g.tt && g.tt !== '-') ? String(g.tt).trim() : '';
    var fbVal = (g.fb && g.fb !== '-') ? String(g.fb).trim() : '';
    var who = el('div', 'v2c-who');
    who.appendChild(el('span', 'v2cid-l v2c-idchip', t('id_tt')));
    var nmEl = el('span', 'v2c-th v2c-th-tt v2cid-v v2cid-tt', ttVal || '-');
    nmEl.title = ttVal || '-';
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
    top.appendChild(who);

    var side = el('div', 'v2c-side');
    var amt = el('div', 'v2c-amt', num(totalOf(g)));
    amt.appendChild(el('span', '', t('won')));
    side.appendChild(amt);
    if (st) side.appendChild(el('span', 'v2c-stat st-' + st, t('ai_st_' + st)));
    top.appendChild(side);
    art.appendChild(top);

    /* ── v47: 2줄 = 페이스북 칩 + 페이스북 아이디(26px·800, 틱톡과 동일) + 📋 복사 (아이디가 없으면 복사 버튼 숨김) ── */
    var idl = el('div', 'v2c-id v2c-id2');
    idl.appendChild(el('span', 'v2cid-l v2c-idchip', t('id_fb')));
    var fbEl = el('span', 'v2c-th v2c-th-fb v2cid-v v2cid-fb', fbVal || '-');
    fbEl.title = fbVal || '-';
    idl.appendChild(fbEl);
    if (fbVal) {
      var fbc = el('button', 'v2c-fbcopy', t('id_fb_copy'));
      fbc.type = 'button';
      fbc.setAttribute('aria-label', t('id_fb_copy_aria').replace('{id}', fbVal));
      fbc.addEventListener('click', function (ev) {
        ev.stopPropagation();
        ev.preventDefault();
        copyFbId(fbVal, fbc);
      });
      idl.appendChild(fbc);
    }
    art.appendChild(idl);

    /* ── 상태 배지 — 맨 앞에 큰 🛍 총 N개 배지 (v42) ── */
    var bd = el('div', 'v2c-bd');
    var cnt = el('span', 'v2c-cnt');
    var cntPre = t('v2_cnt_pre');
    if (cntPre) cnt.appendChild(el('small', '', cntPre));
    cnt.appendChild(document.createTextNode(String((g.items || []).length) + t('v2_cnt_unit')));
    bd.appendChild(cnt);
    if (canceled) {
      bd.appendChild(el('span', 'v2bd cancel', t('ai_bd_cancel')));
    } else {
      if (groupPaid(g)) bd.appendChild(el('span', 'v2bd pay', t('v2_bd_paid')));
      else bd.appendChild(el('span', 'v2bd unpay', t('v2_bd_unpaid')));
      if (isHeld(key)) bd.appendChild(el('span', 'v2bd keep on', t('v2_keep_b')));
      else if (isKeptGroup(g)) bd.appendChild(el('span', 'v2bd keep', t('v2_f_keep')));
      if (groupDone(g)) bd.appendChild(el('span', 'v2bd pay', '📦 ' + t('cls_st_done')));
    }
    if (window.DreamSalesTools) {
      /* v34.1 판매 직접 수정 — 버튼 줄을 늘리지 않고 배지 줄 오른쪽 끝에 작은 ✏️ 수정 */
      var edit = el('button', 'v2c-edit se-customer-edit', LANG === 'th' ? 'แก้ไข' : LANG === 'en' ? 'Edit' : '수정');
      edit.type = 'button';
      edit.setAttribute('data-edit-cust', key);
      edit.addEventListener('click', function (ev) { ev.stopPropagation(); window.DreamSalesTools.openCustomer(g.items.map(function (x) { return x.id; })); });
      bd.appendChild(edit);
    }
    art.appendChild(bd);

    /* v43: 🤖 AI 상태 배지 줄(입금없음·입금확인필요·택배요청) 제거 — CS·입금확인은 드림택배 전담.
       데이터(kv sb_ai_tags · 판매 줄 aiTag)는 그대로 보존하고 화면 표기만 안 한다. */

    /* ── 🧾 영수증 보드 (v42: 1열 · 큰 #번호 배지 + 금액 · v43: 0원만 ⚠️ 가격 확인 알약) / 택배비 ── */
    var rc = el('div', 'v2c-receipt');
    var grid = el('div', 'v2c-grid');
    (g.items || []).forEach(function (x) {
      var amtX = amtOf(x);
      var zeroX = amtX === 0 && !(Number(x.refundAmount || 0) > 0);
      var it = el('div', 'v2c-it' + (x.paid === 'paid' ? ' pay' : '') + (zeroX ? ' need' : ''));
      it.appendChild(el('i', 'v2ci-no', '#' + (x.no || '-')));
      if (zeroX) it.appendChild(el('span', 'v2ci-warn', t('v2_zero_warn')));
      it.appendChild(el('b', 'v2ci-amt', num(amtX) + t('won')));
      grid.appendChild(it);
    });
    rc.appendChild(grid);
    var ship = shipOf(g);
    var sr = el('div', 'v2c-sum');
    var sh = el('div', 'v2c-ship');
    sh.appendChild(el('span', '', t('fbmsg_ship')));
    sh.appendChild(el('b', '', num(ship) + t('won')));
    sr.appendChild(sh);
    rc.appendChild(sr);
    art.appendChild(rc);

    /* ── v43 버튼 3개 — 윗줄: 📋 페북발송복사 | 🤖 AI 대행발송 / 아랫줄: [📦 보류→🚫 취소→↩️ 복구] ── */
    var acts = el('div', 'v2c-acts2');
    var row1 = el('div', 'v2c-a1');
    var cp = el('button', 'v2c-pack', t('fb_copy'));
    cp.type = 'button';
    cp.addEventListener('click', function (ev) { ev.stopPropagation(); copyFb(fbSettleMsg(g), cp); });
    row1.appendChild(cp);

    if (!archiveRec) {
      var ab = el('button', 'v2c-ai' + (canceled ? '' : (st ? ' ' + st : '')));
      if (canceled) ab.textContent = t('ai_btn');
      else if (st === 'queued') ab.textContent = t('ai_btn_queued');
      else if (st === 'sent') ab.textContent = t('ai_btn_sent');
      else if (st === 'failed') ab.textContent = t('ai_btn_failed');
      else ab.textContent = t('ai_btn');
      ab.type = 'button';
      ab.disabled = canceled;
      ab.setAttribute('data-ai-act', canceled ? 'off' : (st || 'idle'));
      ab.title = t('ai_btn');
      ab.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (canceled) return;
        aiRequest(g);
      });
      row1.appendChild(ab);
    }
    acts.appendChild(row1);

    if (!archiveRec) {
      var row2 = el('div', 'v2c-a2');
      var held = !canceled && isHeld(key);
      var stage = canceled ? 'restore' : (held ? 'cancel' : 'keep');
      var lb = el('button', 'v2c-sub ' + stage,
        canceled ? t('ai_restore_b') : (held ? t('v2_cancel_b') : t('v2_keep_b')));
      lb.type = 'button';
      lb.setAttribute('data-act', stage);
      lb.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (stage === 'restore') cycleRestore(key);
        else if (stage === 'cancel') cycleCancel(key);
        else cycleHold(key);
      });
      row2.appendChild(lb);
      acts.appendChild(row2);
    }
    art.appendChild(acts);

    /* v43: ⚠️ 확인 필요 체크 박스 제거 — 0원 상품은 영수증 안 노란 점선 + ⚠️ 가격 확인 알약으로만 표시.
       체크 기록(sb_need_check_by_fb)은 지우지 않고 그대로 둔다. */
    return art;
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
    setHeld(key, false);           /* v35: 분류완료(포장)하면 보류 표시는 끝 */
    groupPack(key);
  }

  /* ══════════════════════════════════════════════════════════════════
     📈 매출·셀러 — 사장님 3번 탭 (확정 시안 work/_dream_sales_preview)
     · 저장값은 읽기만: sb_sale_* · sb_daylog_* (revAllSales 로 합산)
     · 수수료율은 별도 키 sb_fee_s<번호> — 기존 s1Rate(정산율) 와 안 충돌,
       lsSet → Firestore kv 동기화 구조 그대로 탄다
     · 셀러 삭제는 sb_sellers 에 sNDel 표시만 남기고 이름·정산율은 보존
       (지난 매출 이름 유지 + 복구 가능). 삭제해도 지난 매출은 안 지워진다.
     ══════════════════════════════════════════════════════════════════ */
  var RV_FEE = 'sb_fee_';
  var RV = {
    seller: 'all',        /* 기본 = 전체 매출 (작업 규칙: 총매출 기본) */
    month: '',
    selStart: null,
    selEnd: null,
    week: null,
    menuOpen: false,
    addOpen: false,
    delOpen: false,
    delConfirm: '',
    feeSig: '',
    today: '',
    sellers: [],
    byDate: {}
  };

  function rvPad2(n) { return (n < 10 ? '0' : '') + n; }
  function rvEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function rvTpl(tpl, map) {
    var out = String(tpl == null ? '' : tpl);
    Object.keys(map || {}).forEach(function (k) { out = out.split('{' + k + '}').join(String(map[k])); });
    return out;
  }
  function rvParts(ds) { var p = String(ds || '').split('-').map(Number); return { y: p[0], m: p[1], d: p[2] }; }
  function rvWd(ds) {
    var p = rvParts(ds);
    var t0 = new Date(Date.UTC(p.y, p.m - 1, p.d));
    return (t0.getUTCDay() + 6) % 7;       /* 0=월 … 6=일 */
  }
  function rvWdNames() { return t('rv_wd').split(','); }
  function rvMonthNames() { return t('rv_months').split(','); }
  function rvMonthLabel(ym) {
    var p = String(ym || '').split('-').map(Number);
    return rvMonthNames()[p[1] - 1] || String(p[1] || '');
  }
  function rvYearMonthLabel(ym) {
    var p = String(ym || '').split('-').map(Number);
    return rvTpl(t('rv_ym_fmt'), { y: p[0], m: rvMonthLabel(ym) });
  }
  function rvMdLabel(ds) {
    var p = rvParts(ds);
    return rvTpl(t('rv_md_fmt'), { m: rvMonthLabel(String(ds).slice(0, 7)), d: p.d });
  }
  function rvMD(ds) { var p = rvParts(ds); return p.m + '/' + p.d; }
  function rvRangeLabel(lo, hi) {
    var a = rvParts(lo), b = rvParts(hi);
    if (String(lo).slice(0, 7) === String(hi).slice(0, 7)) {
      return rvTpl(t('rv_range_same'), { m: rvMonthLabel(lo), d1: a.d, d2: b.d });
    }
    return rvTpl(t('rv_range_diff'), { m1: rvMonthLabel(lo), d1: a.d, m2: rvMonthLabel(hi), d2: b.d });
  }
  function rvNextDate(ds) {
    var p = rvParts(ds);
    var t0 = new Date(Date.UTC(p.y, p.m - 1, p.d + 1));
    return t0.getUTCFullYear() + '-' + rvPad2(t0.getUTCMonth() + 1) + '-' + rvPad2(t0.getUTCDate());
  }
  function rvAddMonth(ym, delta) {
    var p = String(ym).split('-').map(Number);
    var t0 = new Date(Date.UTC(p[0], p[1] - 1 + delta, 1));
    return t0.getUTCFullYear() + '-' + rvPad2(t0.getUTCMonth() + 1);
  }
  /* 달력 칸의 짧은 금액 — 42.7만 (ko) / 427K · 1.2M (th·en) */
  function rvShortAmt(n) {
    var v = Number(n || 0);
    if (!v) return '';
    if (LANG === 'ko') {
      if (v >= 100000000) return (Math.round(v / 1000000) / 100) + t('rv_short_eok');
      return (Math.round(v / 1000) / 10) + t('rv_short_man');
    }
    if (v >= 1000000) return (Math.round(v / 100000) / 10) + t('rv_short_eok');
    return (Math.round(v / 100) / 10) + t('rv_short_man');
  }
  function rvSellerNameRaw(id) {
    var s = getSellers();
    return s[id + 'Name'] || id;
  }
  function rvShortName(name) {
    var n = String(name == null ? '' : name).trim();
    var k = SELLER_KR[n.toLowerCase()];
    return (LANG === 'ko' && k) ? k : n;
  }
  function rvFirst(name) {
    var a = Array.from(String(name == null ? '' : name).trim());
    return a.length ? a[0] : '?';
  }

  /* ── 데이터: 마감 기록 + 지금 판매표 (revAllSales) ── */
  function rvBuildIndex() {
    try { revCache = null; } catch (e) {}   /* index.html 3번 탭 캐시를 비우고 새로 읽는다 */
    var all = [];
    try { all = revAllSales() || []; } catch (e) { all = []; }
    var byDate = {};
    all.forEach(function (x) {
      if (!x || x.canceled) return;
      var d = String(x.date || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
      (byDate[d] = byDate[d] || []).push(x);
    });
    RV.byDate = byDate;
  }
  function rvSellerOf(x) { return (x && x.seller) || 's1'; }
  function rvRecs(ds, sid) {
    var list = RV.byDate[ds] || [];
    if (sid === 'all') return list.slice();
    return list.filter(function (x) { return rvSellerOf(x) === sid; });
  }
  function rvSum(recs) {
    var s = 0;
    (recs || []).forEach(function (x) { s += saleValue(x); });
    return s;
  }
  function rvAmt(ds, sid) { return rvSum(rvRecs(ds, sid)); }
  function rvCustKey(x) {
    var fb = String((x && x.fb) || '').trim();
    if (fb && fb !== '-') return 'fb:' + fb.toLowerCase();
    var tt = String((x && x.tt) || '').trim();
    return 'tt:' + tt.toLowerCase();
  }
  /* 손님 수 — 전체는 셀러별로 따로 센다 (시안 규칙) */
  function rvCustCount(recs, bySeller) {
    if (!bySeller) {
      var m = {};
      (recs || []).forEach(function (x) { m[rvCustKey(x)] = 1; });
      return Object.keys(m).length;
    }
    var per = {};
    (recs || []).forEach(function (x) {
      var sid = rvSellerOf(x);
      (per[sid] = per[sid] || {})[rvCustKey(x)] = 1;
    });
    var n = 0;
    Object.keys(per).forEach(function (sid) { n += Object.keys(per[sid]).length; });
    return n;
  }
  function rvCustRange(lo, hi, sid) {
    var cur = lo, guard = 0, m = {};
    while (cur <= hi && guard++ < 62) {
      rvRecs(cur, sid).forEach(function (x) {
        var k = (sid === 'all' ? rvSellerOf(x) + '|' : '') + rvCustKey(x);
        m[k] = 1;
      });
      cur = rvNextDate(cur);
    }
    return Object.keys(m).length;
  }
  function rvSortRows(recs) {
    return (recs || []).slice().sort(function (a, b) {
      var na = String((a && a.no) == null ? '' : a.no).trim();
      var nb = String((b && b.no) == null ? '' : b.no).trim();
      var aNum = /^\d+(\.\d+)?$/.test(na), bNum = /^\d+(\.\d+)?$/.test(nb);
      if (aNum && bNum) return Number(na) - Number(nb);
      if (aNum !== bNum) return aNum ? -1 : 1;
      return 0;
    });
  }
  function rvCustName(x) {
    var fb = String((x && x.fb) || '').trim();
    if (fb && fb !== '-') return fb;
    var tt = String((x && x.tt) || '').trim();
    return (tt && tt !== '-') ? tt : '-';
  }

  /* ── 주(월~일) — 그 달에 속한 날만 ── */
  function rvWeeksOf(ym) {
    var p = String(ym).split('-').map(Number);
    var first = new Date(Date.UTC(p[0], p[1] - 1, 1));
    var firstIdx = (first.getUTCDay() + 6) % 7;
    var dim = new Date(Date.UTC(p[0], p[1], 0)).getUTCDate();
    var cells = [];
    var i, d;
    for (i = 0; i < firstIdx; i++) cells.push(null);
    for (d = 1; d <= dim; d++) cells.push(ym + '-' + rvPad2(d));
    while (cells.length % 7) cells.push(null);
    var weeks = [];
    for (i = 0; i < cells.length; i += 7) {
      var row = cells.slice(i, i + 7);
      var real = row.filter(Boolean);
      weeks.push({ cells: row, from: real[0], to: real[real.length - 1] });
    }
    return weeks;
  }
  function rvWeekSum(ym, wkIdx, sid) {
    var w = rvWeeksOf(ym)[wkIdx];
    if (!w) return 0;
    var s = 0;
    w.cells.forEach(function (ds) { if (ds) s += rvAmt(ds, sid); });
    return s;
  }
  function rvMonthSum(ym, sid) {
    var s = 0;
    Object.keys(RV.byDate).forEach(function (ds) {
      if (ds.slice(0, 7) === ym) s += rvAmt(ds, sid);
    });
    return s;
  }
  function rvDefaultWeek() {
    var ws = rvWeeksOf(RV.month);
    for (var i = 0; i < ws.length; i++) if (ws[i].cells.indexOf(RV.today) >= 0) return i;
    return 0;
  }
  function rvRangeShort(w) {
    return rvMD(w.from) + (w.from !== w.to ? '~' + rvMD(w.to) : '');
  }

  /* ── 수수료율 — 별도 키 sb_fee_s<번호> · 기존 s1Rate(정산율) 와 안 충돌 ── */
  function rvRateGet(sid) {
    var raw = '';
    try { raw = localStorage.getItem(RV_FEE + sid) || ''; } catch (e) {}
    var v = Number(raw);
    if (!isFinite(v)) v = 0;
    return Math.max(0, Math.min(100, v));
  }
  function rvRateSet(sid, v) {
    try { lsSet(RV_FEE + sid, String(v)); } catch (e) {}
  }

  /* ── 그리기 ── */
  function rvPaint() {
    var root = byId('rvRoot');
    if (!root || ROLE !== 'owner') return;
    RV.today = todayStr();
    rvBuildIndex();
    RV.sellers = getSellerList(getSellers());
    if (!/^\d{4}-\d{2}$/.test(RV.month)) { RV.month = RV.today.slice(0, 7); RV.week = null; }
    if (RV.seller !== 'all' && !RV.sellers.some(function (s) { return s.id === RV.seller; })) RV.seller = 'all';
    var ws = rvWeeksOf(RV.month);
    if (RV.week == null || !(RV.week >= 0) || RV.week >= ws.length) RV.week = rvDefaultWeek();
    rvPaintToday();
    rvPaintCal();
    rvPaintDetail();
    rvPaintWeek();
    rvPaintFee();
    rvPaintSm();
  }

  function rvPaintToday() {
    var lb = byId('rvTodayLb'); if (lb) lb.textContent = t('rv_today_lb');
    var dt = byId('rvTodayDate');
    if (dt) dt.textContent = rvMD(RV.today) + ' (' + rvWdNames()[rvWd(RV.today)] + ')';
    var btn = byId('rvPickBtn'), nm = byId('rvPickName');
    var sel = RV.seller;
    if (nm) nm.textContent = sel === 'all' ? t('rv_all_sales') : rvShortName(rvSellerNameRaw(sel));
    if (btn) {
      btn.classList.toggle('all', sel === 'all');
      btn.setAttribute('aria-expanded', RV.menuOpen ? 'true' : 'false');
      btn.setAttribute('aria-label', t('rv_sel_seller_aria'));
    }
    var recs = rvRecs(RV.today, sel);
    var amt = rvSum(recs);
    var ta = byId('rvTodayAmt');
    if (ta) ta.innerHTML = rvEsc(num(amt)) + '<small>' + rvEsc(t('won')) + '</small>';
    var ts = byId('rvTodaySub');
    if (ts) ts.innerHTML = rvTpl(t(sel === 'all' ? 'rv_sub_all' : 'rv_sub_one'), { n: recs.length, m: rvCustCount(recs, sel === 'all') });

    var menu = byId('rvPickMenu');
    if (menu) {
      menu.hidden = !RV.menuOpen;
      if (RV.menuOpen) {
        var html = '<button type="button" class="rv-pick-item all' + (sel === 'all' ? ' on' : '') + '" role="option" data-sid="all">' +
          '<span class="rv-who"><span class="rv-av">' + rvEsc(rvFirst(t('rv_all'))) + '</span>' + rvEsc(t('rv_all_sales')) + '</span><span class="rv-ck">✓</span></button>';
        RV.sellers.forEach(function (s) {
          var nmS = rvShortName(s.name);
          html += '<button type="button" class="rv-pick-item' + (sel === s.id ? ' on' : '') + '" role="option" data-sid="' + rvEsc(s.id) + '">' +
            '<span class="rv-who"><span class="rv-av">' + rvEsc(rvFirst(nmS)) + '</span>' + rvEsc(nmS) + '</span><span class="rv-ck">✓</span></button>';
        });
        menu.innerHTML = html;
      }
    }
  }

  function rvPaintCal() {
    var ti = byId('rvCalTitle'); if (ti) ti.textContent = rvYearMonthLabel(RV.month);
    var pm = byId('rvPrevM'); if (pm) pm.setAttribute('aria-label', t('rv_prev_m'));
    var nm = byId('rvNextM'); if (nm) nm.setAttribute('aria-label', t('rv_next_m'));
    var wd = rvWdNames();
    var wdRow = byId('rvWdRow');
    if (wdRow) {
      wdRow.innerHTML = wd.map(function (w, i) {
        var cls = i === 5 ? 'sat' : (i === 6 ? 'sun' : '');
        return '<span' + (cls ? ' class="' + cls + '"' : '') + '>' + rvEsc(w) + '</span>';
      }).join('');
    }
    var hint = byId('rvCalHint'); if (hint) hint.textContent = t('rv_cal_hint');
    var lo = RV.selStart, hi = RV.selEnd || RV.selStart;
    if (lo && hi && hi < lo) { var tmp = lo; lo = hi; hi = tmp; }
    var ws = rvWeeksOf(RV.month);
    var today = RV.today;
    var html = '';
    ws.forEach(function (w) {
      w.cells.forEach(function (ds) {
        if (!ds) { html += '<div class="rv-cell blank" aria-hidden="true"></div>'; return; }
        var k = rvWd(ds);
        var cls = 'rv-cell';
        if (k === 5) cls += ' sat';
        if (k === 6) cls += ' sun';
        if (ds === today) cls += ' today';
        if (lo && ds >= lo && ds <= hi) cls += ' inrange';
        if (lo && (ds === lo || ds === hi)) cls += ' sel';
        var a = rvAmt(ds, RV.seller);
        html += '<button type="button" class="' + cls + '" data-date="' + ds + '">' +
          '<span class="rv-dn">' + rvParts(ds).d + '</span>' +
          '<span class="rv-da">' + (a ? rvEsc(rvShortAmt(a)) : '') + '</span>' +
          '</button>';
      });
    });
    var grid = byId('rvCalGrid'); if (grid) grid.innerHTML = html;
  }

  function rvSellerRow(label, amt, n, total, gone) {
    var pct = total ? Math.round(amt / total * 100) : 0;
    return '<div class="rv-sl-row">' +
      '<div class="rv-sl-av">' + rvEsc(rvFirst(label)) + '</div>' +
      '<div class="rv-sl-n"><div class="rv-sl-nm">' + rvEsc(label) + (gone ? ' <i>' + rvEsc(t('rv_deleted_tag')) + '</i>' : '') + '</div>' +
        '<div class="rv-sl-bar"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="rv-sl-am">' + rvEsc(num(amt) + t('won')) + '<span>' + pct + '% · ' + n + rvEsc(t('unit_row')) + '</span></div>' +
      '</div>';
  }

  function rvPaintDetail() {
    var box = byId('rvDetailCard');
    if (!box) return;
    if (window.DreamSalesTools && window.DreamSalesTools.isEditing(box)) return;
    if (!RV.selStart) {
      box.innerHTML = '<div class="rv-d-empty">' + rvEsc(t('rv_no_date')) + '</div>';
      return;
    }
    var lo = RV.selStart, hi = RV.selEnd || RV.selStart;
    if (hi < lo) { var tmp = lo; lo = hi; hi = tmp; }
    var isRange = lo !== hi;
    var isAll = RV.seller === 'all';
    var sid = RV.seller;
    var wd = rvWdNames();
    var tag = isAll
      ? '<span class="rv-d-tag all">' + rvEsc(t('rv_all')) + '</span>'
      : '<span class="rv-d-tag">' + rvEsc(rvShortName(rvSellerNameRaw(sid))) + '</span>';
    var clear = isRange ? '<button type="button" class="rv-d-clear" id="rvClearRange">✕ ' + rvEsc(t('rv_range_clear')) + '</button>' : '';
    var html = '';

    if (!isRange) {
      var recs = rvRecs(lo, sid);
      var amt = rvSum(recs);
      html += '<div class="rv-d-head"><span class="rv-d-date">' + rvEsc(rvMdLabel(lo)) + ' (' + rvEsc(wd[rvWd(lo)]) + ')</span>' + tag + clear + '</div>';
      html += '<div class="rv-d-amt">' + rvEsc(num(amt)) + '<small>' + rvEsc(t('won')) + '</small></div>';
      if (isAll) {
        html += '<div class="rv-d-sub">' + rvTpl(t('rv_sub_all'), { n: recs.length, m: rvCustCount(recs, true) }) + '</div>';
        /* 셀러별 내역 — 판매 많은 순 (지난 매출이 남은 삭제 셀러도 빠짐없이 보여 합계와 맞춘다) */
        var rows = [];
        var seen = {};
        RV.sellers.forEach(function (s) {
          var row = { id: s.id, name: rvShortName(s.name), amt: 0, n: 0, gone: false };
          rows.push(row); seen[s.id] = row;
        });
        recs.forEach(function (x) {
          var id = rvSellerOf(x);
          if (!seen[id]) {
            seen[id] = { id: id, name: rvShortName(rvSellerNameRaw(id)), amt: 0, n: 0, gone: true };
            rows.push(seen[id]);
          }
          seen[id].amt += saleValue(x);
          seen[id].n += 1;
        });
        rows.sort(function (a, b) { return b.amt - a.amt; });
        html += '<div class="rv-sl-rows">';
        rows.forEach(function (r) { html += rvSellerRow(r.name, r.amt, r.n, amt, r.gone); });
        html += '</div>';
      } else {
        html += '<div class="rv-d-sub">' + rvTpl(t('rv_sub_one'), { n: recs.length, m: rvCustCount(recs, false) }) + '</div>';
        if (!recs.length) {
          html += '<div class="rv-d-empty">' + rvEsc(t('rv_no_sales_day')) + '</div>';
        } else {
          var list = rvSortRows(recs);
          html += '<div class="rv-d-tcap">' + rvEsc(t('rv_tbl_title')) + '<span>' + recs.length + rvEsc(t('unit_row')) + '</span></div>';
          html += '<table class="rv-d-tbl"><colgroup><col style="width:34px"><col><col style="width:100px"></colgroup>' +
            '<thead><tr><th>' + rvEsc(t('rv_h_no')) + '</th><th>' + rvEsc(t('rv_h_cust')) + '</th><th class="r">' + rvEsc(t('h_amt')) + '</th></tr></thead><tbody>';
          list.forEach(function (x) {
            html += '<tr>' +
              '<td class="rv-no">' + rvEsc((x && x.no) || '-') + '</td>' +
              '<td class="rv-nm">' + rvEsc(rvCustName(x)) + '</td>' +
              '<td class="r rv-amt">' + rvEsc(num((x && x.amount) || 0)) + '</td>' +
              '</tr>';
          });
          html += '</tbody><tfoot><tr><td colspan="2">' + rvEsc(t('rv_sum_total').replace('{n}', String(recs.length))) + '</td>' +
            '<td class="r rv-amt">' + rvEsc(num(amt)) + '</td></tr></tfoot></table>';
        }
      }
    } else {
      var total = 0, allRows = [], dayN = 0, daysHtml = '';
      var cur = lo, guard = 0;
      while (cur <= hi && guard++ < 62) {
        var rr = rvRecs(cur, sid);
        var a2 = rvSum(rr);
        total += a2;
        allRows = allRows.concat(rr);
        dayN++;
        daysHtml += '<div class="rv-rng-row">' +
          '<span class="rv-rd">' + rvMD(cur) + ' (' + rvEsc(wd[rvWd(cur)]) + ')</span>' +
          '<span class="rv-rc">' + rr.length + rvEsc(t('unit_row')) + '</span>' +
          '<span class="rv-ra">' + rvEsc(num(a2) + t('won')) + '</span></div>';
        cur = rvNextDate(cur);
      }
      html += '<div class="rv-d-head"><span class="rv-d-date">' + rvEsc(rvRangeLabel(lo, hi)) + '</span>' + tag + clear + '</div>';
      html += '<div class="rv-d-amt">' + rvEsc(num(total)) + '<small>' + rvEsc(t('won')) + '</small></div>';
      html += '<div class="rv-d-sub">' + rvTpl(t('rv_sub_range'), { d: dayN, n: allRows.length, m: rvCustRange(lo, hi, sid) }) + '</div>';
      html += '<div class="rv-d-tcap">' + rvEsc(t('rv_tbl_range')) + '<span>' + rvEsc(t('rv_day_n').replace('{n}', String(dayN))) + '</span></div>';
      html += '<div class="rv-rng-rows">' + daysHtml +
        '<div class="rv-rng-row total"><span class="rv-rd">' + rvEsc(t('h_sum_row')) + '</span>' +
        '<span class="rv-rc">' + allRows.length + rvEsc(t('unit_row')) + '</span>' +
        '<span class="rv-ra">' + rvEsc(num(total) + t('won')) + '</span></div></div>';
    }
    box.innerHTML = html;
    if (window.DreamSalesTools) window.DreamSalesTools.renderRevenue(box, { from: lo, to: hi, seller: sid });
  }

  function rvPaintWeek() {
    var tt = byId('rvWkTtl');
    if (tt) tt.textContent = rvTpl(t('rv_month_sales_fmt'), { m: rvMonthLabel(RV.month) });
    var tg = byId('rvWkTag');
    if (tg) {
      tg.textContent = RV.seller === 'all' ? t('rv_all') : rvShortName(rvSellerNameRaw(RV.seller));
      tg.className = 'rv-wk-tag' + (RV.seller === 'all' ? ' all' : '');
    }
    var total = rvMonthSum(RV.month, RV.seller);
    var wt = byId('rvWkTotal');
    if (wt) wt.innerHTML = rvEsc(num(total)) + '<small>' + rvEsc(t('won')) + '</small>';
    var ws = rvWeeksOf(RV.month);
    var html = '';
    ws.forEach(function (w, i) {
      var v = rvWeekSum(RV.month, i, RV.seller);
      var isNow = w.cells.indexOf(RV.today) >= 0;
      var cls = 'rv-wk-row' + (i === RV.week ? ' on' : '') + (v ? '' : ' zero');
      html += '<button type="button" class="' + cls + '" data-wk="' + i + '">' +
        '<span class="rv-wk-n">' + rvEsc(t('rv_week_n').replace('{n}', String(i + 1))) + '</span>' +
        '<span class="rv-wk-r">' + rvEsc(rvRangeShort(w)) + '</span>' +
        (isNow ? '<span class="rv-wk-now">' + rvEsc(t('rv_wk_now')) + '</span>' : '') +
        '<span class="rv-wk-a">' + (v ? rvEsc(num(v)) : '—') + '</span>' +
        '</button>';
    });
    var wl = byId('rvWkList'); if (wl) wl.innerHTML = html;
  }

  function rvFeeSig() {
    return (RV.sellers || []).map(function (s) { return s.id + ':' + s.name; }).join(',') + '|' + RV.month + '|' + RV.week;
  }
  function rvPaintFee() {
    var tt = byId('rvFeeTtl'); if (tt) tt.textContent = t('rv_fee_title');
    var tg = byId('rvFeeTag'); if (tg) tg.textContent = t('rv_fee_tag');
    var ws = rvWeeksOf(RV.month);
    var wk = ws[RV.week] || ws[0];
    var wkName = rvTpl(t('rv_wk_name_fmt'), { m: rvMonthLabel(RV.month), n: RV.week + 1, r: rvRangeShort(wk) });
    var fw = byId('rvFeeWeek');
    if (fw) fw.textContent = rvTpl(t('rv_fee_week_fmt'), { wk: wkName, m: rvMonthLabel(RV.month) });
    var sig = rvFeeSig();
    if (RV.feeSig !== sig) {
      RV.feeSig = sig;
      var html = '';
      (RV.sellers || []).forEach(function (s) {
        var nm = rvShortName(s.name);
        html += '<div class="rv-fee-item" data-sid="' + rvEsc(s.id) + '">' +
          '<div class="rv-fi-top">' +
            '<span class="rv-fi-name">' + rvEsc(nm) + '</span>' +
            '<span class="rv-fi-rate">' + rvEsc(t('rv_fee_lb')) + ' <input type="number" inputmode="numeric" min="0" max="100" step="1" data-rate="' + rvEsc(s.id) + '" aria-label="' + rvEsc(t('rv_rate_aria').replace('{name}', nm)) + '" value="' + rvRateGet(s.id) + '" />%</span>' +
          '</div>' +
          '<div class="rv-fi-line"><span class="rv-fl-lb">' + rvEsc(t('rv_pay_w')) + '</span><span class="rv-fl-ex" data-k="we"></span><b class="rv-fl-am" data-k="wa"></b></div>' +
          '<div class="rv-fi-line"><span class="rv-fl-lb">' + rvEsc(t('rv_pay_m')) + '</span><span class="rv-fl-ex" data-k="me"></span><b class="rv-fl-am" data-k="ma"></b></div>' +
          '</div>';
      });
      var fl = byId('rvFeeList'); if (fl) fl.innerHTML = html;
    }
    rvPaintFeeMath(true);
  }
  function rvPaintFeeMath(fromPaint) {
    var sumW = 0, sumM = 0;
    var items = document.querySelectorAll('#rvFeeList .rv-fee-item');
    Array.prototype.forEach.call(items, function (item) {
      var sid = item.getAttribute('data-sid');
      var inp = item.querySelector('input[data-rate]');
      var stored = rvRateGet(sid);
      var focused = inp && document.activeElement === inp;
      var rate = stored;
      if (inp) {
        if (!focused && (fromPaint || Number(inp.value) !== stored || inp.value === '')) inp.value = String(stored);
        if (focused) rate = Math.max(0, Math.min(100, Number(inp.value) || 0));
      }
      var wAmt = rvWeekSum(RV.month, RV.week, sid);
      var mAmt = rvMonthSum(RV.month, sid);
      var wPay = Math.round(wAmt * rate / 100);
      var mPay = Math.round(mAmt * rate / 100);
      sumW += wPay; sumM += mPay;
      var e1 = item.querySelector('[data-k="we"]'); if (e1) e1.textContent = num(wAmt) + ' × ' + rate + '%';
      var a1 = item.querySelector('[data-k="wa"]'); if (a1) a1.textContent = num(wPay) + t('won');
      var e2 = item.querySelector('[data-k="me"]'); if (e2) e2.textContent = num(mAmt) + ' × ' + rate + '%';
      var a2 = item.querySelector('[data-k="ma"]'); if (a2) a2.textContent = num(mPay) + t('won');
    });
    var fs = byId('rvFeeSum');
    if (fs) fs.innerHTML = '<span>' + rvEsc(t('rv_sum_w')) + '</span><b>' + rvEsc(num(sumW) + t('won')) + '</b>' +
      '<span class="mid">' + rvEsc(t('rv_sum_m')) + '</span><b>' + rvEsc(num(sumM) + t('won')) + '</b>';
  }

  /* ── 셀러 등록 · 삭제(확인) · 복구 — sb_sellers 구조(sNName·sNRate·sNDel) 그대로 ── */
  function rvDeletedSellers() {
    var s = getSellers();
    var out = [];
    Object.keys(s).forEach(function (k) {
      var m = /^s(\d+)Del$/.exec(k);
      if (!m || !s[k]) return;
      var id = 's' + m[1];
      out.push({ id: id, name: s[id + 'Name'] || id });
    });
    out.sort(function (a, b) { return Number(a.id.slice(1)) - Number(b.id.slice(1)); });
    return out;
  }
  function rvPaintSm() {
    var os = byId('rvOldSum'); if (os) os.textContent = t('rv_old_fold');
    var smt = byId('rvSmTtl'); if (smt) smt.textContent = t('rv_seller_mgmt');
    var ab = byId('rvAddSellerBtn'); if (ab) ab.textContent = t('rv_seller_add');
    var db = byId('rvDelSellerBtn'); if (db) db.textContent = t('rv_seller_del');
    var addBox = byId('rvAddBox');
    if (addBox) {
      addBox.hidden = !RV.addOpen;
      if (RV.addOpen) {
        var inp = byId('rvAddName');
        if (inp) { inp.setAttribute('placeholder', t('rv_seller_add_ph')); inp.setAttribute('aria-label', t('rv_seller_add_ph')); }
        var ok = byId('rvAddOk'); if (ok) ok.textContent = t('rv_seller_ok');
        var cc = byId('rvAddCancel'); if (cc) cc.textContent = t('rv_cancel');
      }
    }
    var delBox = byId('rvDelBox');
    if (delBox) {
      delBox.hidden = !RV.delOpen;
      if (RV.delOpen) {
        if (RV.delConfirm) {
          var nmc = rvShortName(rvSellerNameRaw(RV.delConfirm));
          delBox.innerHTML = '<div class="rv-sm-conf">' +
            '<div class="rv-conf-q">' + rvEsc(t('rv_seller_del_q').replace('{name}', nmc)) + '</div>' +
            '<div class="rv-conf-n">' + rvEsc(t('rv_seller_del_note')) + '</div>' +
            '<div class="rv-conf-acts">' +
            '<button type="button" class="rv-sm-cancel" data-delcancel="1">' + rvEsc(t('rv_cancel')) + '</button>' +
            '<button type="button" class="rv-sm-danger" data-delok="' + rvEsc(RV.delConfirm) + '">' + rvEsc(t('rv_seller_del_ok')) + '</button>' +
            '</div></div>';
        } else {
          var html = '';
          (RV.sellers || []).forEach(function (sl) {
            var isBase = sl.id === 's1';
            html += '<div class="rv-sm-row"><span class="rv-sm-nm">' + rvEsc(rvShortName(sl.name)) + '</span>' +
              (isBase
                ? '<span class="rv-sm-base">' + rvEsc(t('rv_seller_base')) + '</span>'
                : '<button type="button" class="rv-sm-x" data-del="' + rvEsc(sl.id) + '">' + rvEsc(t('rv_seller_del_ok')) + '</button>') +
              '</div>';
          });
          delBox.innerHTML = html;
        }
      }
    }
    var rb = byId('rvRestoreBox');
    if (rb) {
      var dels = rvDeletedSellers();
      rb.hidden = !dels.length;
      if (dels.length) {
        var h2 = '<div class="rv-sm-restt">' + rvEsc(t('rv_seller_deleted_list')) + '</div>';
        dels.forEach(function (d) {
          h2 += '<div class="rv-sm-row"><span class="rv-sm-nm">' + rvEsc(rvShortName(d.name)) + '</span>' +
            '<button type="button" class="rv-sm-restore" data-restore="' + rvEsc(d.id) + '">' + rvEsc(t('rv_seller_restore_b')) + '</button></div>';
        });
        rb.innerHTML = h2;
      } else {
        rb.innerHTML = '';
      }
    }
  }

  function rvAddSeller() {
    var inp = byId('rvAddName');
    var name = String((inp && inp.value) || '').trim().slice(0, 20);
    if (!name) { flashMsg(t('rv_seller_need_name')); return; }
    var s = getSellers();
    var dup = false;
    Object.keys(s).forEach(function (k) {
      if (/^s\d+Name$/.test(k) && String(s[k] || '').trim().toLowerCase() === name.toLowerCase()) dup = true;
    });
    if (dup) { flashMsg(t('rv_seller_dup')); return; }
    var n = 1;
    while (s['s' + n + 'Name'] != null || s['s' + n + 'Rate'] != null || s['s' + n + 'Del'] != null) n++;
    s['s' + n + 'Name'] = name;
    s['s' + n + 'Rate'] = 100;
    saveSellers(s);
    RV.addOpen = false;
    RV.feeSig = '';
    if (inp) inp.value = '';
    try { renderAll(); } catch (e) {}
    flashMsg(t('rv_seller_added').replace('{name}', rvShortName(name)));
  }
  function rvDeleteSeller(sid) {
    if (!sid || sid === 's1') return;              /* 기본 셀러(s1)는 지울 수 없다 */
    var s = getSellers();
    if (!s[sid + 'Name']) return;
    var nm = rvShortName(s[sid + 'Name']);
    s[sid + 'Del'] = true;
    saveSellers(s);
    if (RV.seller === sid) RV.seller = 'all';
    RV.delConfirm = '';
    RV.feeSig = '';
    try { renderAll(); } catch (e) {}
    flashMsg(t('rv_seller_deleted').replace('{name}', nm));
  }
  function rvRestoreSeller(sid) {
    if (!sid) return;
    var s = getSellers();
    if (!s[sid + 'Del']) return;
    var nm = rvShortName(s[sid + 'Name'] || sid);
    delete s[sid + 'Del'];
    saveSellers(s);
    RV.feeSig = '';
    try { renderAll(); } catch (e) {}
    flashMsg(t('rv_seller_restored').replace('{name}', nm));
  }
  function rvShiftMonth(delta) {
    RV.month = rvAddMonth(RV.month, delta);
    RV.selStart = null;
    RV.selEnd = null;
    RV.menuOpen = false;
    RV.week = rvDefaultWeek();
    rvPaint();
  }

  function wireRev() {
    var root = byId('rvRoot');
    if (!root) return;
    var b;
    b = byId('rvPickBtn');
    if (b) b.addEventListener('click', function () { RV.menuOpen = !RV.menuOpen; rvPaintToday(); });
    b = byId('rvPickMenu');
    if (b) b.addEventListener('click', function (e) {
      var it = e.target.closest ? e.target.closest('.rv-pick-item') : null;
      if (!it) return;
      RV.seller = it.getAttribute('data-sid') || 'all';
      RV.menuOpen = false;
      rvPaint();
    });
    b = byId('rvCalGrid');
    if (b) b.addEventListener('click', function (e) {
      var c = e.target.closest ? e.target.closest('.rv-cell[data-date]') : null;
      if (!c) return;
      var ds = c.getAttribute('data-date');
      if (!RV.selStart || RV.selEnd) { RV.selStart = ds; RV.selEnd = null; }
      else if (RV.selStart === ds) { RV.selEnd = null; }
      else {
        RV.selEnd = ds;
        if (RV.selEnd < RV.selStart) { var tmp = RV.selStart; RV.selStart = RV.selEnd; RV.selEnd = tmp; }
      }
      rvPaintCal();
      rvPaintDetail();
    });
    b = byId('rvDetailCard');
    if (b) b.addEventListener('click', function (e) {
      var x = e.target.closest ? e.target.closest('#rvClearRange') : null;
      if (!x) return;
      RV.selEnd = null;
      rvPaintCal();
      rvPaintDetail();
    });
    b = byId('rvPrevM'); if (b) b.addEventListener('click', function () { rvShiftMonth(-1); });
    b = byId('rvNextM'); if (b) b.addEventListener('click', function () { rvShiftMonth(1); });
    b = byId('rvWkList');
    if (b) b.addEventListener('click', function (e) {
      var r = e.target.closest ? e.target.closest('.rv-wk-row[data-wk]') : null;
      if (!r) return;
      RV.week = Number(r.getAttribute('data-wk'));
      rvPaintWeek();
      rvPaintFee();
    });
    b = byId('rvFeeList');
    if (b) {
      b.addEventListener('input', function (e) {
        var inp = e.target && e.target.closest ? e.target.closest('input[data-rate]') : null;
        if (!inp) return;
        var v = Math.max(0, Math.min(100, Number(inp.value) || 0));
        rvRateSet(inp.getAttribute('data-rate'), v);
        rvPaintFeeMath(false);
      });
      b.addEventListener('change', function (e) {
        var inp = e.target && e.target.closest ? e.target.closest('input[data-rate]') : null;
        if (!inp) return;
        var v = Math.max(0, Math.min(100, Math.round(Number(inp.value) || 0)));
        inp.value = String(v);
        rvRateSet(inp.getAttribute('data-rate'), v);
        rvPaintFeeMath(false);
      });
    }
    b = byId('rvAddSellerBtn');
    if (b) b.addEventListener('click', function () {
      RV.addOpen = !RV.addOpen;
      if (RV.addOpen) { RV.delOpen = false; RV.delConfirm = ''; }
      rvPaintSm();
      if (RV.addOpen) { try { byId('rvAddName').focus(); } catch (e) {} }
    });
    b = byId('rvAddCancel');
    if (b) b.addEventListener('click', function () { RV.addOpen = false; rvPaintSm(); });
    b = byId('rvAddOk');
    if (b) b.addEventListener('click', rvAddSeller);
    b = byId('rvAddName');
    if (b) b.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); rvAddSeller(); } });
    b = byId('rvDelSellerBtn');
    if (b) b.addEventListener('click', function () {
      RV.delOpen = !RV.delOpen;
      RV.delConfirm = '';
      if (RV.delOpen) RV.addOpen = false;
      rvPaintSm();
    });
    b = byId('rvDelBox');
    if (b) b.addEventListener('click', function (e) {
      var x = e.target && e.target.closest ? e.target.closest('[data-del],[data-delok],[data-delcancel]') : null;
      if (!x) return;
      if (x.hasAttribute('data-delcancel')) { RV.delConfirm = ''; rvPaintSm(); return; }
      if (x.hasAttribute('data-delok')) { rvDeleteSeller(x.getAttribute('data-delok')); return; }
      RV.delConfirm = x.getAttribute('data-del');
      rvPaintSm();
    });
    b = byId('rvRestoreBox');
    if (b) b.addEventListener('click', function (e) {
      var x = e.target.closest ? e.target.closest('[data-restore]') : null;
      if (!x) return;
      rvRestoreSeller(x.getAttribute('data-restore'));
    });
  }

  /* ── v40: 상단 고정 실시간 매출 바 — 어느 탭에 있든 같은 기준(선택 날짜)으로 한 줄 표시 ── */
  function paintSaleBar() {
    var sb = byId('v2SaleBar');
    if (!sb) return;
    var pr = periodRows(ROLE === 'staff' ? 'day' : null);
    var keys = {};
    pr.sales.forEach(function (x) { keys[fbKeyOf(x)] = 1; });
    var custN = Object.keys(keys).length;
    var vd = vdCur();
    var perKey = (ROLE === 'owner' && period === 'week') ? 'v2_lb_week' : (ROLE === 'owner' && period === 'month') ? 'v2_lb_month' : (ROLE === 'owner' && period === 'all') ? 'v2_lb_all' : '';
    var lb = perKey ? t(perKey) : t('v2_day_sales_fmt').replace('{d}', vdLabel(vd));
    var amt = num(pr.agg.sum);
    var sub = t('v2_salebar_sub').replace('{n}', String(pr.agg.n)).replace('{m}', String(custN));
    var lbEl = byId('v2SaleBarLb'); if (lbEl) lbEl.textContent = lb;
    var amtEl = byId('v2SaleBarAmt');
    if (amtEl) { amtEl.textContent = amt; amtEl.appendChild(el('small', '', t('won'))); }
    var subEl = byId('v2SaleBarSub'); if (subEl) subEl.textContent = sub;
    sb.setAttribute('aria-label', t('v2_salebar_aria').replace('{d}', lb).replace('{a}', amt + t('won')).replace('{s}', sub));
  }

  /* ── 10. paint 전체 ───────────────────────────────────────── */
  function paint() {
    if (!built) return;
    paintShell();
    try { paintSaleBar(); } catch (e) { console.warn('[v2] salebar', e); }
    if (currentTab === 'live' || currentTab === 'cust') {
      paintLive();
      paintCust();
    }
    if (currentTab === 'rev' && ROLE === 'owner') {
      try { rvPaint(); } catch (e) { console.warn('[v2] rev', e); }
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
    aiLoadLocal();                 /* v35: AI정산서 발송 큐(기기 저장분) 먼저 읽기 */
    build();
    qdRestore();                   /* v38 — 빠른 입력 초안 복원 (#v2No·#v2Tt·#v2Fb·#v2Amt·날짜·셀러) */
    var root = document.documentElement;
    root.classList.toggle('role-owner', ROLE === 'owner');
    root.classList.toggle('role-staff', ROLE === 'staff');
    /* v38 — PIN 게이트가 떠 있는 동안에는 게이트 언어(한국어 기본 · 게이트 안 전환)를 건드리지 않는다 */
    var gateShown = (function () { var g = byId('pinGate'); return !!(g && !g.hidden); })();
    var lang = lsGet('ds_lang_' + ROLE) || (ROLE === 'owner' ? 'ko' : 'th');
    if (!gateShown && LANG !== lang) { try { setLang(lang); } catch (e) {} }
    if (byId('saleSeller')) SEL_SELLER = byId('saleSeller').value || '';
    if (TABS[ROLE].indexOf(currentTab) < 0) v2SwitchTab('live');
    else v2SwitchTab(currentTab);
    paint();
    /* v35: 클라우드가 붙는 순간부터 ai_send_queue 를 실시간 구독 (연결 전에는 1.5초마다 확인) */
    setInterval(function () { if (!AIQ.watching && !AIQ.dead) aiWatch(); }, 1500);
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
    rv: function () {
      return { seller: RV.seller, month: RV.month, selStart: RV.selStart, selEnd: RV.selEnd, week: RV.week, today: RV.today };
    },
    rvState: function (patch) { Object.keys(patch || {}).forEach(function (k) { RV[k] = patch[k]; }); rvPaint(); },
    rvAmt: rvAmt, rvWeekSum: rvWeekSum, rvMonthSum: rvMonthSum, rvRateGet: rvRateGet,
    open: function () { return { q: Q.q, filter: Q.filter, ai: Q.ai, tab: currentTab }; },
    krMap: function () { return krAll(); },
    x: function () { return { id: XED.id, field: XED.field }; },
    /* v35 검사용 손잡이 */
    aiQueue: function () { return AIQ.items; },
    aiResult: function (key, status, reason) {
      var id = aiDocIdOf(key);
      var e = AIQ.items[id] || { key: key };
      e.status = aiNormStatus(status);
      if (reason) e.failReason = String(reason);
      e.updatedAt = Date.now();
      AIQ.items[id] = e;
      aiSaveLocal();
      try { paint(); } catch (err) {}
    },
    aiSet: function (key, patch) {   /* 검사용: 큐 항목 직접 만들기 */
      var id = aiDocIdOf(key);
      AIQ.items[id] = Object.assign({ key: key, status: 'queued', requestedAt: Date.now() }, patch || {});
      aiSaveLocal();
      try { paint(); } catch (err) {}
    },
    aiReset: function () { AIQ.items = {}; aiSaveLocal(); try { paint(); } catch (err) {} },
    aiSig: groupSig, aiDocId: aiDocIdOf, fbMsg: fbSettleMsg, shipOf: shipOf, totalOf: totalOf,
    aiTagOf: aiTagOf, needRowsOf: needRowsOf,   /* v42 검사용 */
    held: function (key) { return key ? isHeld(key) : holdAll(); },
    sel: function () { return Object.keys(Q.sel); },
    /* v39 검사용 손잡이 — 보는 날짜 · 달력 열기 · 날짜 고르기 */
    vd: function () { return vdCur(); },
    openDate: openDatePicker,
    pick: pickViewDate
  };

  /* v36: 화면 복귀·재연결 때 AI 발송 큐 구독도 다시 붙인다 */
  window.ds2NetResume = function () {
    try {
      if (AIQ.un) { try { AIQ.un(); } catch (e) {} AIQ.un = null; }
      AIQ.watching = false;
      AIQ.dead = false;
      AIQ.fails = 0;
      aiWatch();
    } catch (e) {}
  };
})();
