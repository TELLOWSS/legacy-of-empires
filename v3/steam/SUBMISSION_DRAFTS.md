# Steamworks · GRAC(게임위) · AI Content Disclosure 제출 초안 (V3.9)

> 본인 명의 계정 인증·\$100 결제·법적 신청만 직접 진행하시면 되며, 아래 문구는 그대로 복사·수정해 제출하실 수 있는 초안입니다.

---

## 1. Steam 상점 짧은 소개 (KR / EN)
- **KR**: 유라시아 10대 제국과 40거점을 정복하고, 10인의 성인 여인들과 치명적 밀약·배신·사랑을 엮어 왕조의 혈통을 이어 가는 19+ 성인 전략 시뮬레이션. 직접 지휘는 물론 「군주 칙령 반자동/감상 오토」 모드로 두 손 편하게 즐기십시오.
- **EN**: Conquer 10 empires and 40 strongholds across Eurasia while weaving intrigue, jealousy, betrayal, and consensual adult romance with 10 aristocratic heroines. Play tactically by hand or sit back with the Royal Decree autopilot mode.

## 2. Steam Adult-Only Content Survey 체크 항목
- `Adult Only Sexual Content`: **예(Yes)** 체크 (성인 전용 필터 및 연령 확인 게이트 활성화)
- `Mature Content Description` 초안:
  > 본 작품은 만 26~32세 성인 등장인물 간 합의된 관능 로맨스, 궁중 치정, 질투·배신, 중세 전쟁 서사를 다룹니다. 미성년자·비동의·실존 인물 묘사는 일절 포함하지 않습니다. 게임 진입 시 만 19세 이상 연령 확인 게이트를 제공합니다.

## 3. Steam AI-Generated Content Disclosure (필수 공지 초안)
- **Pre-Generated (사전 생성 자산)**:
  > 본 작품의 인물 초상화(10종), 침전 16:9 일러스트(10종), 일부 배경·소품 유화 플레이트(5종)는 AI 이미지 생성 모델을 사용해 사전 제작하고 검수·보정(가시 워터마크 제거 포함)하였습니다. 게임 실행 중 외부 서버로 생성을 요청하는 실시간(Live-Generated) AI 기능은 포함하지 않습니다. 전체 자산 출처 및 생성 일시는 프로젝트 내 `ASSET_PROVENANCE.md`에 관리됩니다.
- **Audio**:
  > 배경음악 4곡과 일부 한국어 인물 대사 11줄은 사전 생성된 AI 오디오(`.ogg`)를 편집·정규화하여 내장하고 있으며, 효과음 및 대체 음악은 자체 Web Audio API 합성 음향을 사용합니다. 게임 실행 중 외부 음성 전송이나 실시간 생성은 없습니다. 상세 목록·SHA-256·상업 배포 전 검토 사항은 `AUDIO_PROVENANCE.md`에 기록되어 있습니다.

## 4. 게임물관리위원회(GRAC) 19+ 내용기술서 초안
- **장르**: 턴제 전략 시뮬레이션 / 로맨스 드라마
- **이용등급 신청**: 청소년이용불가 (성인 간 관능적 로맨스·암투·전쟁 표현)
- **폭력성**: 중세 공성·전투는 추상화된 병력 수치와 2D 이펙트로 표현되며 유혈·신체 훼손 없음
- **선정성**: 전 등장인물 만 26~32세 성인, 노골적 음란 묘사 없는 고전 유화풍 관능·로맨스 연출, 자발적 동의 및 연출 생략/보류 기능 제공
- **사행성**: 현금 결제·확률형 유료 아이템 없음 (전리품은 게임 내 전투 승리로만 무료 획득)

## 5. Steam Cloud / 도전과제 등록 체크
- **도전과제 9종**: [steam_achievements.json](../dist/steam_achievements.json) 그대로 Steamworks Partner 포털에 ID/이름/설명 입력
- **Auto-Cloud 경로**:
  - Windows: `%APPDATA%\Legacy of Empires : Throne & Desire\steam_saves\*.json`
  - Linux / Steam Deck: `~/.config/Legacy of Empires : Throne & Desire/steam_saves/*.json`
