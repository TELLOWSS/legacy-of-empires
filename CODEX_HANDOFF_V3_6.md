# 제국의 혈통 (`V3.6`) — Codex 협업 핸드오프 브리핑

> **작성 시각**: `2026-12-26 14:36 KST`  
> **프로젝트 루트**: `c:\Users\user\OneDrive\Desktop\개발실\제국의혈통`  
> **개발 환경**: Windows PowerShell 5.1 (`npm.cmd` / `npx.cmd` 사용 — `npm.ps1` 실행정책 차단됨), Node `v24.16.0`, Python 미설치, `ffmpeg` 미설치, Chrome/Playwright 설치됨, **Git 미초기화(`.git` 없음)**

---

## 1. 절대 보존 원칙 & 제약
- **수정 금지 영역**: `rc1/`, `rc3/`, `v2/`, `제국의혈통_RC2.html`, `제국의혈통_RC3.html`, `제국의혈통_V2.html`, `v3/review/evidence/` (V3.4 기준선).
- **이미지 재사용 원칙**: RC1 미확인 이미지 **`0 / 60 (0.0%)`**. 모든 시각 자산은 `v3/assets_src/` 내 검증 완료 자산만 사용 ([ASSET_PROVENANCE.md](v3/ASSET_PROVENANCE.md)).
- **성인 콘텐츠 기준**: `19+ Adult-Only` 성인 전용 방향성. 등장인물은 전원 **만 26~32세 성인**, 합의된 관능 로맨스·치정·배신·전쟁 드라마. 미성년·비동의·노골적 음란물 금지. 진입 시 `localStorage['bloodline_v3_age_ok']` 기반 19+ 연령 확인 게이트 작동.
- **실행 환경 주의**: 단일 파일 `제국의혈통_V3.html`은 `file://`로 바로 열려야 하며, Service Worker(`sw.js`)와 상대 경로 `.woff2` `@font-face`는 `v3/dist/index.html` 전용으로 분리되어 있음.

---

## 2. 현재 완성 상태 (`V3.6` 검증 완료)

### 핵심 산출물
| 구분 | 경로 | 크기 / 상태 |
| --- | --- | --- |
| **단독 실행 HTML** | `제국의혈통_V3.html` | **`6.94 MB`** (초상화 `10/10` · 전용 CG `10/10` base64 내장) |
| **Steam / Mobile PWA 배포판** | `v3/dist/index.html` | **`414.9 KB`** + `assets/`, `fonts/`, `manifest.json`, `sw.js`, `steam_achievements.json` |
| **Windows 포터블 실행파일** | `v3/steam/dist/Legacy of Empires 3.6.0.exe` | **`83.93 MB`** (`extraResources` → `resources/game/` `41개 파일 · 7.86 MB` 실확인) |
| **CI 자동 빌드** | `.github/workflows/build-desktop.yml` | Windows `.exe` + Linux/Steam Deck `.AppImage` |
| **모바일 설정 & 가이드** | `v3/mobile/capacitor.config.json`, `README.md`, `DEVICE_TEST_CHECKLIST.md` | PWA + Capacitor Android APK 가이드 |
| **출시·음원·대본 문서** | `v3/steam/SUBMISSION_DRAFTS.md`, `STEAM_RELEASE_CHECKLIST.md`, `v3/dist/audio/VOICE_SCRIPT.md`, `BGM_AND_CC0_GUIDE.md` | 성우 대본 `50`슬롯 포함 |

### 아트 & 폰트 완성도
- **여인 초상화 `10 / 10`**: 전원 동일 화풍 고전 키아로스쿠로 유화 (`v3/assets_src/heroines/heroine_{0..9}.jpg`, 문장판 제거 완료)
- **전용 16:9 침전 CG `10 / 10`**: 전원 고유 유화 CG (`v3/assets_src/cgs/cg_{0..9}.jpg`, 공용 폴백 `cg_2.webp` 교체 완료)
- **앱 아이콘**: `v3/assets_src/icons/icon-{192,256,512}.png` (앤틱 골드 왕관 문장)
- **오프라인 SIL OFL 폰트 `3 / 3`**: `v3/dist/fonts/{NotoSerifKR-Bold,Pretendard-Regular,Pretendard-SemiBold}.woff2` (`wOF2` 매직바이트 검증 완료, Chrome HTTP 실검증 `loadedFonts: ["Noto Serif KR:700", "Pretendard:400", "Pretendard:600 800"]`)
- **오디오**: 내장 Web Audio 3채널(BGM/SFX/VOICE) 10대 문명권 합성음 가동 중. 외부 `.ogg`는 `0개` (`v3/dist/audio/{bgm,voice}/` 배치 후 `window.__BLOODLINE_VOICE_ENABLED__ = true;`로 전환)

### 검증 통과 내역
- `node v3\build.mjs` → `node --check passed!`, `Heroines: 10/10 | Dedicated CGs: 10/10`
- `node v3\qa_logic.mjs` → **`ALL 20 V3.6 LOGIC TESTS PASSED!`** (10세력×4난이도×25계절 1,000계절 포함)
- `node v3\qa_browser.mjs` → **`ERRORS_COUNT: 0`**, 오버플로우 전원 `false` (`1920/1366/1280/390/390Court/390Decree/390Battle`)
- HTTP `v3/dist/` 검증 → **`swRegs: 1`**, 폰트 3종 로드 완료, 이미지 OK, **`ERRORS: 0`**

---

## 3. V3.5 → V3.6 400회 시뮬레이션 실측 변화 (`SIM A / B / D`)
| 지표 | V3.5 | **V3.6 (`Pass 3`)** |
| --- | :---: | :---: |
| **패왕(3) 전투 승률** | `100.0%` (`3,600 / 0`) | **`92.5%` (`3,621 / 293`)** |
| **전략가(2) 전투 승률** | `100.0%` (`3,600 / 0`) | **`98.7%` (`3,650 / 49`)** |
| **패왕(3) 국고 (12 / 24 / 36계절)** | `37,319 / 108,406 / 211,420` | **`6,420 / 12,777 / 35,288`** |
| **표준(1) 국고 (12 / 24 / 36계절)** | `42,640 / 124,022 / 243,379` | **`10,669 / 26,053 / 53,804`** |
| **질투 팝업 (100판당)** | `4,788 ~ 4,892` | **`21 / 147 / 101 / 65`** (`6계절` 쿨타임) |
| **소문 스캔들 (100판당)** | `0` | **`298 / 444 / 411 / 422`** |
| **독잔 암살 / 해독 역전 (100판당)** | `0 / 0` | **`135~158` / `91~96`** |
| **반란 경보 (초보 / 표준~패왕)** | `0 / 0` | **`0` / `2,354 ~ 2,456`** |
| **직접 역공(`incoming_siege`) / 반격 동맹** | `0 / 0` | **`316 / 617 / 990` / `3단계` 도달** |
| **후계자 유년기(`6/12/16세`, 100판당)** | `0` | **`478 ~ 533`** |
| **유물 24종 (`SIM D`) / 요양 1턴 (`SIM B`)** | `24/24` / 돌격 `0/100승` | **`24/24` (최소 `359/400`)** / 돌격 `0/100승` |

---

## 4. 코드 아키텍처 지도 (`v3/src/` — ES 모듈 → `build.mjs` 무의존성 번들)
번들 순서 (`v3/build.mjs`):
1. `data/`: `world.js` (10세력·40거점), `heroines.js` (10인+전용 banter 6종×2), `relics.js` (24종), `events.js`, `wonders.js` (10대 수도 불가사의 Lv.1~3), `arcs.js` (10인 3막 서사)
2. `engine/`:
   - `audio.js`: Web Audio 3채널(BGM/SFX/VOICE) 10대 문명권 합성 + `.ogg` 슬롯
   - `platform.js`: `window.STEAM_BRIDGE` (업적·클라우드) + `navigator.vibrate` + Steam Deck 게임패드(`LB/RB/B/Y/Start`)
   - `state.js`: 스키마, 마이그레이션(`migrateState`), 3상태 저장/손상격리, 5턴 롤백, 영구 메타 갤러리(`bloodline_v3_meta`)
   - `promises.js`: 「연화의 붉은 인장」 3갈래 서사 약속 시제품
   - `relationship.js`: 접견/야연/밀약/19+ 침전/혼인/잉태/질투·소문 교대 쿨타임/가문 밀사 독잔 역전
   - `relics.js`, `dynasty.js` (`executeSuccession` 초기화 + 유년기 `6/12/16세` 이벤트 + `fastForwardToEvent`)
   - `combat.js`: 전술·예고 상성·필살기·수성전(`startDefenseBattle`)·수도 함락(`capital_fall`)·장수 중복 차단(`+8%` 상한)
   - `economy.js`: 계단식 군비 유지비, 황금 싱크 3종(대연회·용병·불가사의 증축), 반격 동맹(`12/22/30거점`), 직접 역공 경보
   - `autoPilot.js`: **「군주 칙령 반자동 & 감상 오토」** (`manual`/`decree`/`watch`, `1×/2×/4×`, 4축 칙령, 7종 정지 체크박스)
3. `ui/`: `icons.js`, `titleView.js`(19+ 연령 게이트 포함), `mapView.js`, `battleFx.js`, `battleView.js`, `courtView.js`, `dynastyView.js`, `archiveView.js`, `modals.js`
4. `main.js`: 이벤트 위임, 타이프라이터, 줌/팬/스와이프, 단축키(`1~5`, `Q/W/E/R/D/F/X/V`, `P` 반자동, `Space`, `Esc`, `Ctrl+S`, `M`, `?`/`Ctrl+K`), `window.__V3_DEBUG__`

---

## 5. Codex에 추천하는 시너지 작업 (중복 제로 · 높은 레버리지!)

### 우선순위 A — 코드 리뷰 & 실전 하드닝
1. **Git 초기화 & `.gitignore`**: `v3/steam/node_modules/`, `v3/steam/dist/`, `v3/qa_shots/` 제외 후 `.github/workflows/build-desktop.yml` 실동작 점검.
2. **Electron `.exe` 실구동 스모크 & Steamworks 양방향 클라우드**: `v3/steam/main.cjs`에서 `cloudLoad` 초기 복원 경로 연결, `steam_appid.txt` 개발 폴백, Windows 창/리소스/음소거/저장 정상 작동 자동 확인.
3. **`autoPilot.js` 장기 엣지 케이스 감사**: `crisis: 'iron'`(화친 미지급·수성전 강행) 시 400회 시뮬레이션 `defWR` 실측 및 무한 정지·자원 고갈 엣지 케이스 수정.
4. **오프라인 PWA `sw.js` 완성**: 현재 `CORE` 4파일만 프리캐시 → `assets/{bg,heroines,cgs}/*`와 `fonts/*.woff2` 전체를 안전하게 프리캐시해 비행기 모드 100% 구동 보장.

### 우선순위 B — 게임 깊이 확장 (P2)
5. **나머지 8인 여인 고유 서사 약속**: 「연화의 붉은 인장」(`promises.js`) 패턴을 `아르나·소란·아야메·샤리아·옐레나·테오도라·발레리아·카밀라`에 확장 (선택이 실제 전선·공성·보급·질투에 파급!).
6. **적장 숙적(Rival) 시스템**: 같은 적장과 2회 이상 교전 시 전용 대사·일기토 배율·전설 전리품 확률 상승.
7. **영문 `i18n` 레이어 분리**: 글로벌 Steam Adult-Only 시장을 위한 `KR / EN` 문자열 테이블 분리.
8. **Audio 고도화**: 추후 `v3/dist/audio/{bgm,voice}/*.ogg` 투입 시 `audio.js`에 크로스페이드·프리로드·볼륨 노멀라이즈 로직 완비.

### 참고: 미해결 / 사람 확인 필요 항목
- `v3/steam/dist/Legacy of Empires 3.6.0.exe`: `signAndEditExecutable: false` 상태(SmartScreen 경고 가능, 실제 창 띄우기 GUI 테스트는 미실시).
- Steamworks AppID 발급·\$100 결제, GRAC 19+ 심의, 실제 스마트폰(Android/iOS) 물리 기기 테스트, 상업 라이선스 `.ogg` BGM/성우 보이스 제작.

---

## 6. Codex에 바로 붙여넣을 시작 프롬프트
```text
이 폴더의 CODEX_HANDOFF_V3_6.md 를 먼저 끝까지 읽고, v3/build.mjs·v3/qa_logic.mjs·v3/src/engine/autoPilot.js·v3/steam/main.cjs 구조를 파악해 줘.
기존 보존 폴더(rc1/rc3/v2/제국의혈통_V2.html/v3/review/evidence)는 절대 건드리지 말고,
먼저 [우선순위 A] 항목(autoPilot iron 모드 400회 defWR 실측/하드닝, sw.js 전체 에셋 프리캐시, main.cjs cloudLoad 연동, .gitignore 정리)을 코드 리뷰 + 개선 구현한 뒤
node v3/build.mjs; node v3/qa_logic.mjs; node v3/qa_browser.mjs 로 검증해 줘.
```
