testdev5.js
[
  [ 1, 0 ], [ 1, 1 ],
  [ 1, 2 ], [ 1, 3 ],
  [ 1, 4 ], [ 1, 5 ],
  [ 2, 0 ], [ 2, 1 ],
  [ 2, 2 ], [ 2, 3 ],
  [ 2, 4 ], [ 2, 5 ]
]
testdev5b.js
[ 0, 1, 2, 3, 4, 5 ]
testdev5c.js
[ 0, 1, 2, 3, 4, 5 ]
testdev6.js
[ 0, 1, 2, 3, 4, 5 ]
testdev7.js
18
testdev8.js
252
testgrowth.js
[
  { i: 0, era: 3, t: 248, age: 32, kids: 0, ended: false },
  { i: 1, era: 3, t: 248, age: 32, kids: 0, ended: false },
  { i: 2, era: 3, t: 248, age: 32, kids: 0, ended: false },
  { i: 3, era: 3, t: 248, age: 32, kids: 0, ended: false },
  { i: 4, era: 3, t: 248, age: 32, kids: 0, ended: false },
  { i: 5, era: 3, t: 248, age: 32, kids: 0, ended: false }
]

## V0.20.0-dev1
Node syntax PASS; previous 7 scripts PASS; 24 launch combinations PASS; embedded image equality PASS. Mock DOM only; browser pending.

## V0.20.0-dev2
- 왕실 통합 화면 6인 원화 카드, 선택 강조, 관계 상태 및 국가별/정원 배경, 후대 전용 실루엣, 모바일 3열, 키보드 포커스 및 모션 감소 CSS. 기존 이미지 동일.
- Node 문법 및 기존 8개 테스트 파일 통과. 신규 왕실 화면 60개 조합 검증. 실제 브라우저 미검증. 신규 원화 및 음향 변경 없음.

## V0.20.0-dev3
- 관계 단계별 왕궁/접견실/정원/연회장/혼례장 배경 및 장소 표기, 모션 감소 대응.
- 초대 서사에 후대 대사가 표시되는 오류 수정.
- 기존 테스트 9종 및 신규 장면 상태 60건 통과. 실제 브라우저 미검증. 신규 원화 없음.
- 다음: 전투 그래픽 및 음향, 반응형 검증.

## V0.20.0-dev4
- node --check 통과. 기존 테스트 10종 및 testbattle204.js 통과 (36조합). SVG 문자열 검증이며 실제 렌더링 아님. 이미지 데이터 동일.

## V0.20.0-dev5 — 음향 리마스터
- 국가별 합성 음색, 화성 및 저음 반주 개선. 왕실 메뉴 BGM 분류 확대.
- 숨김/일시중단 상태에서도 단일 재생 타이머 유지, 중복 시작 방지.
- 기존 테스트 11종 및 신규 음향 모의 테스트 통과. 이미지 데이터 동일.
- 실제 청취 및 브라우저 오디오 정책 검증 미실시. 다음: PC·모바일 UI 최적화.

## V0.20.0-dev6 — 반응형 UI
- 단일 고정 명령창, 7/4/3열 자원 표시, 760/360px 분기, 터치 최소 높이, 지도 키보드 포커스와 가로 이동 안내, 하단 관리 버튼 그룹.
- Node 문법 및 기존 12종 테스트, 신규 6개국 UI 마크업 검사 통과. 내장 이미지 60개 동일. 실제 브라우저 레이아웃·터치·청취 미검증.
- 다음: PHASE 02 통합 시각 검증.

## V0.20.0 — 리마스터 소스 통합 검증판
- 실제 dev6 HTML에서 스크립트 직접 추출 후 14개 테스트 파일 통과. 신규 메뉴 렌더 432회(6개국, 2세대). 기존 이미지 60개 동일. 버전 표기만 변경.
- Chromium 파일 탐색은 관리자 정책으로 차단. 실제 시각·청취·터치 QA 미완료. PHASE 02 소스 구현 6/6, 실제 시각 검증 보류. V0.90 기술 검증 착수 가능하나 출시 승인 불가.

```
==== testaudio205.js
audio scheduling, visibility, suspension, six nation/court scenes, stop PASS
==== testbattle204.js
battle renders 36
==== testdev5.js
[
  [ 1, 0 ], [ 1, 1 ],
  [ 1, 2 ], [ 1, 3 ],
  [ 1, 4 ], [ 1, 5 ],
  [ 2, 0 ], [ 2, 1 ],
  [ 2, 2 ], [ 2, 3 ],
  [ 2, 4 ], [ 2, 5 ]
]
==== testdev5b.js
[ 0, 1, 2, 3, 4, 5 ]
==== testdev5c.js
[ 0, 1, 2, 3, 4, 5 ]
==== testdev6.js
[ 0, 1, 2, 3, 4, 5 ]
==== testdev7.js
18
==== testdev8.js
252
==== testgrowth.js
[
  { i: 0, era: 3, t: 248, age: 32, kids: 0, ended: false },
  { i: 1, era: 3, t: 248, age: 32, kids: 0, ended: false },
  { i: 2, era: 3, t: 248, age: 32, kids: 0, ended: false },
  { i: 3, era: 3, t: 248, age: 32, kids: 0, ended: false },
  { i: 4, era: 3, t: 248, age: 32, kids: 0, ended: false },
  { i: 5, era: 3, t: 248, age: 32, kids: 0, ended: false }
]
==== testintegrated207.js
Integrated menu render count: 432
==== testlaunch200.js
24 launch combinations passed
==== testroyal202.js
60 royal panel combinations passed
==== testscene203.js
60 scene states passed
==== testui206.js
6 country UI markup checks passed
BROWSER NOT VERIFIED: Page.goto: net::ERR_BLOCKED_BY_ADMINISTRATOR at file:///mnt/data/legacy_empires_v0200_dev6.html
Call log:
  - navigating to "file:///mnt/data/legacy_empires_v0200_dev6.html", waiting until "load"


```

## V0.90-dev1 — 경제 및 국경 습격 점검
- 6국 × 4난이도 × 80계절 수동 행동 없는 시뮬레이션: 1,920계절, 자원 유한·비음수, 국고 고갈 없음. 최종 국고 10,058~16,752, 식량 21,892~29,012.
- 민생 정책 비용 미충족 시 무료 안정도/민심 상승 제거. 12개 비용 조건 검사 통과. 국경 습격에 기존 인접 판정 적용.
- 기존 14개 회귀 파일 및 경제 테스트 통과. 실제 브라우저, 적극적 경제 플레이, 전쟁 밸런스 및 저장 검증 미완료.

V0.90-dev2: syntax, 144 battles, battle204, policy90, integrated207 passed. Full regression not completed this turn.

## V0.90-dev3 — AI 안정성
AI 모집 비용 실제 모집량 비례, 국경 소멸 시 4계절 휴전. 24개 조합 × 100계절 = 2400계절, 자원 및 영토 검사 14400회 통과. 비인접 전쟁 휴전 통과. 실제 브라우저 및 AI 전쟁 빈도 검증 미완료.
=== testai903.js
exit=0
=== testaudio205.js
exit=0
=== testbattle204.js
exit=0
=== testdev5.js
exit=0
=== testdev5b.js
exit=0
=== testdev5c.js
exit=0
=== testdev6.js
exit=0
=== testdev7.js
exit=0
=== testdev8.js
exit=0
=== testeconomy90.js
exit=0
=== testgrowth.js
exit=0
=== testintegrated207.js
exit=0
=== testlaunch200.js
exit=0
=== testpolicy90.js
exit=0
=== testroyal202.js
exit=0
=== testscene203.js
exit=0
=== testui206.js
exit=0
=== testwar902.js
testwar902.js: separately completed successfully before regression batch timeout

## V0.90-dev4
Node 문법 통과; testconquest904 24; testdev6 6국; testdev7 18; testdev8 252. 점령 상태 주입 테스트이며 전체 회귀 및 실제 브라우저 미실시.

## V0.90-dev5
후계자 추천에 능력·계승권·지지·가문 보정 통합. 잘못된 지정 및 중복 지정, 최대 지지 후원 차단. 신규 24건 및 자연 계승 6개국 통과. 브라우저 미검증.

## V0.90-dev6 — 다세대 장기 플레이
- 6개국 자연 성장 5대 도달, 각 496계절, 합계 2,976계절. 왕조 기록 4건씩, 연간 기록 상한 100, 후대 인물 및 가문 세대 일치 검사 통과.
- 즉위 시 이전 세대 미완료 정복 관계 사건 즉시 정치적 결별 처리. 6건 검증.
- 후계자 24건, 정복 관계 24건 회귀 통과. Node 문법 통과, 이미지 데이터 동일.
- 전체 회귀, 실제 브라우저, 다중 후계자 내전 장기 검증 미완료. 다음: 저장·복원 및 호환성.

## V0.90-dev7 — 저장·복원
- 손상된 현재 저장본이 정상 이전 백업을 덮어쓰지 않도록 검증 후 백업 회전. 군주 나이·세대 및 도시 소유권 합계 검사 추가.
- 저장 검증 42건, 5대 왕조 6국 JSON 완전 일치 복원, 계승 사건 6건, 후계자 24건, Node 문법 및 이미지 동일성 통과.
- 실제 구버전 파일 전체, 브라우저 저장소 및 파일 가져오기, 전체 회귀 미검증. 다음: 성능 및 중복 코드 정리.

## V0.90-dev8 — FINAL OPTIMIZATION
- 국경 및 진격 도시 탐색을 O(N²)에서 O(N)으로 개선. 기존 경로와 6480건 비교 일치.
- Node 문법, 정복 24건, 저장 42건, AI 2400계절/14400 검사, 메뉴 432회 통과. 이미지 60개 동일.
- 브라우저 성능 실측 및 전체 회귀 미실시. 다음: 통합 베타 기능 동결 검증.

## V0.90 — 통합 베타 기술 기능 동결 (2026-12-26)
- 최신 실행본: **legacy_empires_v090.html** / QA 패키지: **QA_v090.zip**. dev8 원본 및 기존 저장키 유지.
- PHASE 03의 통합 소스·로직 기술 검증 완료(기능 동결). PHASE 04 V0.99 실제 브라우저 및 사용자 QA로 이동. 정식 출시 승인 아님.
- 기존 회귀 테스트 25개 파일 정상 종료(3대 성장 관찰 출력 포함), 신규 1개 파일의 경쟁 계승 24건, 전투 중·종료 후 JSON 복원 24건, 네 가지 목표 달성 조건 24건 성공. 총 26개 파일. 모의 DOM 및 일부 상태 직접 설정.
- 전투 144회 종료, AI 2,400계절/14,400 검사, 내정 수동 행동 없는 1,920계절, 메뉴 432회, 국경 경로 비교 6,480건, 왕조 5대 6국/2,976계절 및 5대 복원, 저장 검증 42건 재실행 확인.
- HTML 제목과 메인 버전 표시만 V0.90으로 수정. 원본 JavaScript 전체 동일, 내장 이미지 60/60 기존 해시 매니페스트 완전 일치. 음향 로직 및 게임 밸런스 변경 없음.
- 실제 PC/모바일 브라우저 레이아웃·터치·오디오 청취·저장소·성능, 실제 구버전 저장 JSON, 적극적 플레이 밸런스 및 장시간 사용자 재미 검증은 아직 미실시. 이전 브라우저 탐색 제한 기록 유지. V0.99 QA 체크시트 참고. 완료까지 신규 단계 또는 기능을 추가하지 않는다.

### 재현 및 증빙
- Node.js v24.24.0, Python 3.12.16. 실제 HTML 내 단일 스크립트 추출 후 dev5.js와 바이트 일치 확인 및 node --check 성공. 본체 표시 변경 후 추출 스크립트 동일.
- logs/results.txt: 26개 종료코드, logs/*.log: 각 출력. testgrowth.js는 관찰형이며 6국 모두 3대 도달을 출력으로 확인. testfreeze909.js는 72개 조합을 직접 검증한다.
- 테스트 실행 환경은 Node VM 모의 DOM/저장소이며, 실제 화면 렌더링·청취·브라우저 저장정책·게임 재미 평가가 아니다.
- HTML SHA-256: 62773201c698d600432424ddff9e75cb3e1b450ac4f0971a7e0b74c68d072b95
- 원본 dev8 SHA-256: 9f709a2ff9bccb1077a8eee1e33ab43e066cc2d753b63ef585e80b2454b9c2eb
- run_qa.py: ZIP 해제 후 Python 3, Node.js 설치 환경에서 실행. HTML 및 기존 자산 해시를 먼저 확인하고 로그를 생성한다.
