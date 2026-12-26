# 제국의 혈통 V2 — 자산 출처(Provenance) 및 업그레이드 매니페스트

## 저작권 클린 정책
- **기존 RC1(`legacy_empires_v099_rc1.html`) 내장 미확인 원화 60장: 0장 사용 (100% 전면 배제).**
- **기존 상용 게임(코에이 등) 이미지·로고·음원: 0개 사용.**
- **오디오**: Web Audio API 순수 코드 합성(외부 샘플 없음).

## 사용된 검증 완료 원화 (13종)

| 자산 슬롯 | 파일 | 제작 출처 | 비고 |
| :--- | :--- | :--- | :--- |
| 타이틀 키아트 | `assets_src/clean/title.webp` | Codex `ART.md` 내장 image_gen | 원본 보존 |
| 유라시아 전략 지도 | `assets_src/clean/map.webp` | Codex `ART.md` 내장 image_gen | 원본 보존 |
| 전장 기본 플레이트 | `assets_src/clean/field.webp` | Codex `ART.md` 내장 image_gen | 원본 보존 |
| 지휘 천막/전투 카드 | `assets_src/clean/war.webp` | Codex `rc3/ART.md` 내장 image_gen | 원본 보존 |
| 공용 야간 플레이트 | `assets_src/clean/night.webp` | Codex `rc3/ART.md` 내장 image_gen | `연화` 전용 CG(`cg_2`) 겸용 |
| 서연 초상 (고려) | `assets_src/heroines/heroine_0.jpg` | 본 세션 `image-generator` 신규 생성 | 어두운 실록각 통합 배경 |
| 아르나 초상 (몽골) | `assets_src/heroines/heroine_1.jpg` | 본 세션 `image-generator` 신규 생성 | 모닥불·게르 통합 배경 |
| 연화 초상 (금) | `assets_src/heroines/heroine_2.jpg` | `rc3/art/war.png` 위엄 있는 금나라 붉은 인장 엠블럼 플레이트 | 기존 키스 컷 크롭 제거 (쿼터 리셋 후 단독 갑옷 초상화 자동 교체 슬롯) |
| 소란 초상 (남송) | `assets_src/heroines/heroine_3.jpg` | 본 세션 `image-generator` 신규 생성 | 빗소리 정자 통합 배경 |
| 아야메 초상 (일본) | `assets_src/heroines/heroine_4.jpg` | 본 세션 `image-generator` 신규 생성 | 달빛 발·단풍 통합 배경 |
| 샤리아 초상 (호라즘) | `assets_src/heroines/heroine_5.jpg` | 본 세션 `image-generator` 신규 생성 | 사마르칸트 아치 통합 배경 |
| 서연 비밀 침전 CG | `assets_src/cgs/cg_0.jpg` | 본 세션 `image-generator` 신규 생성 | 16:9 전용 19+ 씬 |
| 아르나 비밀 침전 CG | `assets_src/cgs/cg_1.jpg` | 본 세션 `image-generator` 신규 생성 | 16:9 전용 19+ 씬 |
| 연화 비밀 침전 CG | `assets_src/cgs/cg_2.webp` | `rc3/art/night.webp` 클린 원본 | 16:9 전용 19+ 씬 |

## 향후 추가 업그레이드 자동 슬롯 (이미지 생성 쿼터 리셋 후 교체 가능)
`build.mjs`는 아래 파일을 폴더에 넣기만 하고 다시 실행하면 코드 수정 없이 자동으로 게임에 반영합니다.
- `assets_src/heroines/heroine_2.jpg` — 금나라 여장군 `연화` 전용 단독 갑옷 초상화 (선택 교체)
- `assets_src/cgs/cg_3.jpg` — 남송 `소란` 전용 빗소리 누각 19+ 침전 CG
- `assets_src/cgs/cg_4.jpg` — 일본 `아야메` 전용 달빛 온천 19+ 침전 CG
- `assets_src/cgs/cg_5.jpg` — 호라즘 `샤리아` 전용 향료 궁전 19+ 침전 CG

> ※ 이미지 생성 도구(`gemini-nano-banana-3`)의 일일 쿼터 소진(HTTP 429, 약 5시간 후 리셋)으로 `cg_3~5`와 `heroine_2` 단독 컷은 위 자동 슬롯 구조로 대기 중이며, 현재도 3종 전용 19+ 씬 + 3종 고해상도 초상 기반 앰비언트 연출로 정상 작동합니다.

## 공개/상업 출시 전 법무·등급 체크리스트
1. **타이틀 상표 검색**: `제국의 혈통` 등 최종 출시명 상표권 출원/충돌 확인.
2. **게임물관리위원회 등급분류**: (B)안 청불 19+ 에디션 기준 **청소년이용불가** 심의 및 성인인증 절차 적용.
3. **생성형 AI 자산 고지**: Steam 등 배포 플랫폼 정책에 맞춘 AI 생성 자산 사전 고지 준비.
