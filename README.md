# 제국의 혈통 (`LEGACY OF EMPIRES : THRONE & DESIRE`)

유라시아 10대 제국·40개 거점·10인의 성인 히로인을 무대로 한 **대전략 × 공성전 × 궁정 로맨스/권모술수** 게임 (V3.9 · 19+ 성인 전용 `AO` 방향).

> **연령 및 콘텐츠 안내**: 본 게임은 **만 19세 이상 성인 인증 게이트**를 포함한 성인 합의(26~32세 등장인물) 기반 관능·치정·배신 드라마이며, 노골적 포르노그래피·비동의·미성년 묘사를 포함하지 않습니다.

---

## 주요 기능 (V3.9)

- **실측 유라시아 대전략 지도**: 비대칭 박물관풍 유화 원판(`1400×580`) 위에 10대 세력·40개 핵심 거점(고려·몽골·금·남송·일본·호라즘·러시아/루스·비잔티움·동유럽·서유럽)을 실제 지형 좌표에 정렬. 실선 교역로, 곡선 진군 리본 화살표, 3단계 안개(서방 해방) 지원.
- **키네틱 전술 공성전 & 성문 붕괴 컷신**: 중세 군단 실루엣(보병·기병·궁병·투석기) 60fps Canvas VFX, 유화 성곽 파노라마(`fortress_wall.png`), 적 의도 텔레그래프, 상성/반복 경고, 숙적 장수 각인, 그리스의 불 효과, **성문 붕괴 전환 연출(`conquest.js`)**.
- **풀블리드 궁정 시네마틱 & 10인 서약**: 10/10 전용 유화 초상화, 10/10 전용 16:9 침전 유화 CG, 60fps 모티프 파티클·레터박스·도장 연출, 4축 관계 다이아몬드(욕망·신뢰·경계·질투), 고유 서약·3막 서사·해독 영약 역전·왕조 계승.
- **「군주 칙령 반자동 & 감상 오토」**: 수동(`manual`) / 칙령 반자동(`decree`) / 감상 오토(`watch`) 3모드(`1×/2×/4×`, `P` 단축키).
- **오리지널 BGM 4곡 & 한국어 합성 음성 11줄**: `title`, `map`, `battle`, `court.ogg` 루프(덕킹·음소거·Web Audio 대체 지원) 및 서연(`h0`)·아르나(`h1`)·연화(`h2`) 음성. 출처와 SHA-256은 [`v3/dist/audio/AUDIO_PROVENANCE.md`](v3/dist/audio/AUDIO_PROVENANCE.md)에 기록.
- **오프라인 PWA & Steam PC/Steam Deck 래퍼**: SIL OFL `.woff2` 오프라인 폰트 3종, 65파일 프리캐시 Service Worker(`v3/dist/sw.js`), Electron 포터블 EXE/AppImage 래퍼 및 양방향 Steam Cloud 브리지(개발 모드 안전 격리), KR/EN UI 전환 기초(`i18n.js`).

---

## 빠른 실행

- **모바일·웹 라이브 PWA (GitHub Pages)**: https://tellowss.github.io/legacy-of-empires/ (Vercel 연동 시 루트 [`vercel.json`](vercel.json) 자동 인식)
- **단독 실행 HTML (로컬 빌드 산출물)**: `node v3/build.mjs` 실행 후 생성되는 `제국의혈통_V3.html`을 Chrome/Edge에서 열기
- **Steam PC / 모바일 PWA 배포본**: `v3/dist/index.html` (오프라인 프리캐시 65개 파일)
- **Windows / Linux 데스크톱 패키징**: [`.github/workflows/build-desktop.yml`](.github/workflows/build-desktop.yml) (`v*` 태그 푸시 시 자동 실행) 또는 로컬 `v3/steam/`에서 `electron-builder` 실행
- **모바일 안내**: [`v3/mobile/README.md`](v3/mobile/README.md) · [`v3/mobile/DEVICE_TEST_CHECKLIST.md`](v3/mobile/DEVICE_TEST_CHECKLIST.md)

---

## 빌드 & 검증 명령

```powershell
# 빌드 (단독 HTML + Steam/PWA dist/ 동시 생성 + 클래식 스크립트 구문 검사)
node v3/build.mjs

# 로직·저장·클라우드·서약·숙적·i18n 회귀 QA (29/29)
node v3/qa_logic.mjs

# 실제 Chrome E2E · 오프라인 프리캐시 · 오디오/공성 컷신 · 7개 뷰포트 오버플로우 QA
node v3/qa_browser.mjs

# 400판 Iron 모드 장기간 밸런스·무한 루프 시뮬레이션
node v3/qa_iron.mjs

# 패키징된 Windows 포터블 EXE 스모크 검증 (격리 프로필 사용)
node v3/qa_desktop.mjs "v3/steam/dist/v390/Legacy of Empires 3.9.0.exe"
```

---

## 주요 문서 및 폴더 구조

- `v3/src/` — 게임 데이터(`data/`), 엔진(`engine/`), UI(`ui/`), 스타일(`styles/`)
- `v3/assets_src/` — 원본 초상화(10), 전용 침전 CG(10), 유화 배경·소품(5), 오디오 마스터(`.ogg`), 오프라인 폰트(`.woff2`), 아이콘
- `v3/dist/` — Steam/PWA 배포용 최적화 런타임 번들(`index.html`, `sw.js`, `assets/`, `audio/`, `fonts/`)
- `v3/steam/` — Electron 래퍼, [`STEAM_RELEASE_CHECKLIST.md`](v3/steam/STEAM_RELEASE_CHECKLIST.md), [`SUBMISSION_DRAFTS.md`](v3/steam/SUBMISSION_DRAFTS.md)
- `v3/ASSET_PROVENANCE.md` · `v3/dist/audio/AUDIO_PROVENANCE.md` — 에셋·음원 출처 기록
- `PRIORITY_A_V3_6.md` · `CODEX_HANDOFF_V3_6.md` — 이전 단계 리뷰·핸드오프 기록

> 기존 보존 폴더(`rc1/`, `rc3/`, `v2/` 등)는 V3 개발과 분리되어 있으며 변경하지 않습니다.

---

## 상업 출시 전 남은 외부 작업

- **코드 서명**: 로컬 포터블 `.exe`는 미서명 상태입니다.
- **Steamworks 실계정 연동**: 실제 AppID 발급, 실계정 간 Steam Cloud 동기화 테스트, 스토어 페이지 AI 콘텐츠 공시(`Pre-Generated AI Content`) 제출
- **에셋·오디오 최종 검토**:
  - Gemini 생성 유화 PNG 5종의 우측 하단 가시 별 마크(`✦`)는 역알파 블렌딩·알파 초기화로 제거 완료(원본은 Git 이력 `bcdaf37` 보존)
  - 오리지널 `.ogg` 음원은 내부 시연용 기록 상태이며 상업 배포 전 이용 조건·유사성 검토 및 나머지 히로인(7인) 음성 추가 예정
- **EN 번역 확장**: 주요 UI 레이블(상단/모바일 내비, 지도, 전장 공백 화면, 궁정 다이아몬드, 혈통/서고 탭)에 KR/EN 전환 적용 완료. 장문 서사·대사는 한국어 원문 유지
- **실기기·심의**: Android/iOS 실기기 터치·진동 테스트 및 국내외 성인 등급 심의 절차
