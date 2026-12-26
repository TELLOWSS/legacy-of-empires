# Steam PC / Steam Deck 성인전용(Adult-Only 19+) 출시 체크리스트

## 1. Steam 빌드 명령
```bash
cd v3/steam
npm install
# 개발 테스트 (Spacewar 480 폴백)
npm start
# Windows 설치파일/포터블 빌드
npm run dist:win
# Steam Deck(Linux) AppImage 빌드
npm run dist:linux
```
- 배포판은 `STEAM_APP_ID` 또는 Steam이 제공한 `SteamAppId`를 읽는다. 값이 없으면 로컬 저장으로 실행한다.
- 개발 실행 시에만 환경변수가 없으면 `v3/steam/steam_appid.txt`의 숫자를 읽고 파일이 없으면 480을 사용한다. 개발용 파일은 Git과 배포판에서 제외한다.

## 2. 성인 콘텐츠(Adult-Only) & AI 생성물 고지 (Steam 필수!)
- **Content Survey**: `Adult Only Sexual Content` 체크 → 연령 확인 게이트 및 성인 필터 사용자에게만 노출.
- **등장인물 기준**: 모든 인물은 **성인(26~32세)** 이며 강압·미성년·실존 인물 복제 표현 배제.
- **한국 심의**: 대한민국 정식 출시 시 **게임물관리위원회(GRAC) 청소년이용불가** 심의 및 성인 인증 절차 확인 (Steam 내 지역 제한 여부 사전 점검).
- **AI Content Disclosure**:
  - 이미지 에셋: 생성 모델·날짜·프롬프트 대장 ([ASSET_PROVENANCE.md](../ASSET_PROVENANCE.md)) 첨부.
  - 오디오/음성: 배경음악 4곡 + 한국어 인물 음성 11줄(`.ogg`) 수록, 효과음 및 대체 음악은 내장 Web Audio 합성. 상업 배포 전 약관·유사성 검토 기록은 [AUDIO_PROVENANCE.md](../dist/audio/AUDIO_PROVENANCE.md) 참조.

## 3. Steamworks 도전과제 임포트 (9종)
- 스키마 원본: [steam_achievements.json](../dist/steam_achievements.json)
- 게임 내 `grantAchievement()`가 `window.STEAM_BRIDGE.unlockAchievement(id)`를 자동 호출합니다.

## 4. Steam Cloud 저장 및 복원
- Electron의 `app.getPath('userData')/steam_saves/`에 자동 저장과 수동 슬롯 3개를 JSON으로 보존한다. Steam 계정과 앱 양쪽에서 클라우드를 켠 경우 `steamworks.js`의 Cloud API도 사용한다.
- 시작 시 슬롯별로 디스크와 Steam을 비교한다. 새 저장은 `savedAt`이 더 큰 쪽을 우선하고, 동률이면 디스크를 우선한다. 브라우저 저장이 비어 있으면 복원한다. 로컬보다 신규인 시각이 확인되면 기존 값을 해당 키의 `_before_cloud` 사본에 보존한 뒤 복원한다. 손상되었거나 시각 비교가 불가능한 기존 로컬 값은 자동 교체하지 않는다.
- 서로 다른 기기에서 실제 AppID로 저장·복원 및 오프라인 충돌을 점검한다. 기기 시계가 다르면 저장 시각 순서가 부정확할 수 있다.

## 5. Steam Deck 최적화 확인 항목
- `1280×800` 오버플로우 `false` 검증 완료 (`qa_browser.mjs`).
- 게임패드 매핑([platform.js](../src/engine/platform.js)): `LB/RB` 탭 전환, `Start` 칙령 반자동 정지/재개·설정, `B` 닫기/Esc, `Y` 도움말.
- 배포 폰트 3종과 오프라인 PWA는 `node v3/qa_browser.mjs`에서 확인한다.
