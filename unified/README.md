# 드림통합 (정식) — https://jiwoncap1516-creator.github.io/dream-sales/unified/

정산 · 아침포장 · 택배입력 · CS · 매출을 한 앱에서. **드림 정산 · 드림 택배와 같은 실제 장부**를 쓴다.

- `index.html` 은 직접 고치지 않는다. 화면은 `../claude-test/index.html`(연습판)을 고치고 `python3 unified/build/build.py <dream-delivery 폴더>` 로 **테스트판 `next.html`** 을 만든다. 확인받은 뒤 `--live` 를 붙여 정식 `index.html` 까지 만든다.
- `next.html` 도 **실제 장부**에 저장한다 (지원님 2027-01-02: 테스트 칸도 실데이터). 진짜 장부로 시험했으면 시험으로 넣은 것은 꼭 원래대로 돌려놓는다. 가짜 데이터 시험은 `../claude-test/`.
- `engine.js` = 장부 연결. 저장 모양은 드림 정산 `writeRecord` · `aiRequest`, 드림 택배 `p30Save` · 등록 · CS 완료와 같다. 저장 규칙을 바꾸면 두 기존 앱도 같이 확인한다.
- 여기에만 있는 값: `kv/sb_uni_manual_sales`(달력 수기 매출), `kv/fbcs_uni_t3done`(오늘 송장 등록 완료 표시).
- 아직 기존 앱에서 해야 하는 일: 주소 사진 올리기 · CJ 송장 엑셀(드림 택배), 하루 마감 · 취소/보류 · A4 인쇄 그림 · 음성/사진 등록(드림 정산).
- 검증 구역: 주소 뒤에 `?shop=dream-sales-test-○○`.
