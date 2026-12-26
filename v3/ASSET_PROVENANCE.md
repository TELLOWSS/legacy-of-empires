# 제국의 혈통 V3.9 — 에셋 출처 및 라이선스 관리 대장 (ASSET PROVENANCE)

> **RC1 미확인 이미지 재사용률: 0 / 60 (0.0%)**  
> 모든 V3.9 탑재 시각 자산은 신규 생성 고전 유화 원화 또는 워크스페이스 내 출처가 확인된 배경 플레이트만 사용합니다. (Steam **AI Content Disclosure** 제출 근거 대장)  
> **워터마크 정비 (2026-12-26)**: Gemini 생성 `v3/assets_src/clean/{eurasia_map,field,fortress_wall,loot_chest,war}.png` 우측 하단 96×96 가시 별 마크(`✦`)를 투명 배경 알파 초기화 및 역알파 블렌딩 복원으로 제거했습니다(원본은 Git 이력 `bcdaf37` 보존).

## 1. 배경 · 지도 · 소품 플레이트 (`dist/assets/bg/`)

| 파일 | 용도 | 출처 | 비고 |
| --- | --- | --- | --- |
| `title.webp` | 타이틀 히어로 배경 | 워크스페이스 `rc3/art/title.webp` (ART.md 검증) | 1600px 최적화 |
| `eurasia_map.jpg` | 대유라시아 40거점 전략 지도 | `v3/assets_src/clean/eurasia_map.png` (2986×1280 유화 원판) | 1400×580, 별 마크 복원 제거 완료 |
| `map.webp` | 보조 지도 백업 | 워크스페이스 `rc3/art/map.webp` | 1400px 최적화 |
| `field.jpg` | 전술 전투 배경 | `v3/assets_src/clean/field.png` (2688×1512 유화 원판) | 1400×788, 별 마크 복원 제거 완료 |
| `war.jpg` | 전후 회담 · 성문 컷신 배경 | `v3/assets_src/clean/war.png` (2688×1512 유화 원판) | 1280×720, 별 마크 복원 제거 완료 |
| `night.webp` | 궁정 · 공용 밤무대 배경 | 워크스페이스 `rc3/art/night.webp` | 1280px 최적화 |
| `fortress_wall.png` | 성곽 · 성문 붕괴 투명 소품 | `v3/assets_src/clean/fortress_wall.png` (2304×1728 RGBA) | 520px 투명 PNG, 별 마크 알파 제거 완료 |
| `loot_chest.png` | 왕실 전리품 상자 투명 소품 | `v3/assets_src/clean/loot_chest.png` (2048×2048 RGBA) | 360px 투명 PNG, 별 마크 알파 제거 완료 |

## 2. 10인 성인 히로인 초상화 (`dist/assets/heroines/`)

| ID | 인물 (연령) | 소속 | 파일 | 상태 |
| --- | --- | --- | --- | --- |
| 0 | 서연 (30세) | 고려 | `heroine_0.jpg` | 신규 유화 생성 (어두운 키아로스쿠로) |
| 1 | 아르나 (27세) | 몽골 | `heroine_1.jpg` | 신규 유화 생성 |
| 2 | 연화 (29세) | 금 | `heroine_2.jpg` | 신규 유화 생성 (`2026-12-26`, 3:4 키아로스쿠로) |
| 3 | 소란 (28세) | 남송 | `heroine_3.jpg` | 신규 유화 생성 |
| 4 | 아야메 (26세) | 일본 | `heroine_4.jpg` | 신규 유화 생성 |
| 5 | 샤리아 (31세) | 호라즘 | `heroine_5.jpg` | 신규 유화 생성 |
| 6 | 옐레나 (28세) | 러시아(루스) | `heroine_6.jpg` | 신규 유화 생성 (`2026-12-26`, 3:4 키아로스쿠로) |
| 7 | 테오도라 (32세) | 비잔티움 | `heroine_7.jpg` | 신규 유화 생성 (`2026-12-26`, 3:4 키아로스쿠로) |
| 8 | 발레리아 (27세) | 동유럽 기사국 | `heroine_8.jpg` | 신규 유화 생성 (`2026-12-26`, 3:4 키아로스쿠로) |
| 9 | 카밀라 (29세) | 서유럽 왕실 | `heroine_9.jpg` | 신규 유화 생성 (`2026-12-26`, 3:4 키아로스쿠로) |

## 3. 19+ 비밀 침전 전용 CG (`dist/assets/cgs/` — 10/10 완비!)

| ID | 인물 | 파일 | 상태 |
| --- | --- | --- | --- |
| 0 | 서연 | `cg_0.jpg` | 신규 생성 전용 16:9 유화 원화 (성인 합의 R-19 품격 연출) |
| 1 | 아르나 | `cg_1.jpg` | 신규 생성 전용 16:9 유화 원화 |
| 2 | 연화 | `cg_2.jpg` | 신규 생성 전용 16:9 유화 원화 (`2026-12-26`) |
| 3 | 소란 | `cg_3.jpg` | 신규 생성 전용 16:9 유화 원화 (`2026-12-26`) |
| 4 | 아야메 | `cg_4.jpg` | 신규 생성 전용 16:9 유화 원화 (`2026-12-26`) |
| 5 | 샤리아 | `cg_5.jpg` | 신규 생성 전용 16:9 유화 원화 (`2026-12-26`) |
| 6 | 옐레나 | `cg_6.jpg` | 신규 생성 전용 16:9 유화 원화 (`2026-12-26`) |
| 7 | 테오도라 | `cg_7.jpg` | 신규 생성 전용 16:9 유화 원화 (`2026-12-26`) |
| 8 | 발레리아 | `cg_8.jpg` | 신규 생성 전용 16:9 유화 원화 (`2026-12-26`) |
| 9 | 카밀라 | `cg_9.jpg` | 신규 생성 전용 16:9 유화 원화 (`2026-12-26`) |

## 4. 오디오 & 폰트

- **오디오**: 배경음악 4곡(`title`, `map`, `battle`, `court.ogg`) 및 한국어 합성 음성 11줄(`.ogg`, [`dist/audio/AUDIO_PROVENANCE.md`](dist/audio/AUDIO_PROVENANCE.md)에 SHA-256 기록), 효과음 및 대체 음악은 내장 Web Audio 3채널(BGM/SFX/VOICE) 실시간 합성.
- **폰트**: `Noto Serif KR` / `Pretendard` (SIL OFL) 오프라인 번들 `.woff2` 3종 및 시스템 폴백 스택 (`Batang` / `Malgun Gothic`).
- **아이콘**: `src/ui/icons.js` 자체 제작 앤틱 골드 SVG 벡터 아이콘 (유니코드 이모지 미사용).

## 5. V4.0 신규 유화 자산 (2026-12-26)
- **지형별 전장 원판 (`assets_src/fields/` → `dist/assets/fields/`, 5/5 추가 완료, 기존 `field.jpg` 포함 6개 전 지형 완비)**: `field_plain.jpg`(평원), `field_mountain.jpg`(산악), `field_desert.jpg`(사막), `field_snow.jpg`(설원), `field_gothic.jpg`(고딕성)
- **전설 병기·장비 아이콘 (`assets_src/relics/` → `dist/assets/relics/`, 6/6 완비)**: `relic_wp_bow.jpg`(고려 각궁), `relic_wp_steed.jpg`(초원의 흑마), `relic_wp_mace.jpg`(철부도 중창), `relic_wp_damascus.jpg`(다마스쿠스 곡도), `relic_wp_greekfire.jpg`(그리스의 불 화통), `relic_wp_excal.jpg`(성전사의 대검)
- **전장 병력 투명 스프라이트 (`assets_src/units/` → `dist/assets/units/`, 2종 선탑재)**: `unit_east_infantry.png`, `unit_east_archer.png` (흰색 단색 배경 생성 → 엣지 플러드필·디프린지 투명 RGBA 변환)
- **자동 드롭인 대기 슬롯**: `assets_src/{rulers,generals,wonders}/` 및 추가 `units/`·`relics/`는 파일 투입 후 `node v3/build.mjs` 실행만으로 자동 번들링·프리캐시됩니다.

