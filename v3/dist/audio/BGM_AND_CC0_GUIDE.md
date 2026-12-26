# 배경음(BGM) · 효과음 · 성우 보이스 안전 조달 가이드 (V3.6)

현재 내장 **Web Audio 3채널(BGM/SFX/VOICE) 10대 문명권 실시간 합성음**은 저작권 분쟁 위험이 **`0%`** 입니다. 추후 실제 `.ogg` 파일로 업그레이드할 때 아래 기준만 지키시면 상업 출시에 안전합니다.

## 1. 파일 배치 규칙 (`v3/dist/audio/`)
- **BGM**: `v3/dist/audio/bgm/nation_{0..9}.ogg` (48kHz 또는 44.1kHz, 128~160kbps OGG Vorbis, 루프 구간 자연 페이드)
  - `0`: 고려 · `1`: 몽골 · `2`: 금 · `3`: 남송 · `4`: 일본 · `5`: 호라즘 · `6`: 루스(러시아) · `7`: 비잔티움 · `8`: 동유럽 기사국 · `9`: 서유럽 왕실
- **성우 보이스**: `v3/dist/audio/voice/h{0..9}_{cue}.ogg` (대본: [VOICE_SCRIPT.md](VOICE_SCRIPT.md))
- 배치 후 `v3/build.mjs` 내 `window.__BLOODLINE_VOICE_ENABLED__ = true;` 로 변경 후 재빌드.

## 2. 상업적 이용 안전한 무료(CC0) · 유료 조달처
- **CC0 / 퍼블릭 도메인 BGM**:
  - [OpenGameArt.org](https://opengameart.org/) (`License: CC0` 필터 필수)
  - [Freesound.org](https://freesound.org/) (`Creative Commons 0` 필터 필수 — 효과음·환경음 탁월)
  - [Incompetech](https://incompetech.com/) (CC BY 4.0 — **크레딧 표기 필수**, 무료 상업 이용 가능)
- **AI 생성 음원 / TTS (상업 배포 시)**:
  - **Google AI Studio Paid / Vertex AI**: 유료 티어 결제 상태에서 생성해야 상업 이용·권리 관계 명확 (SynthID 워터마크 포함 가능).
  - **성우 녹음(추천)**: 크몽·숨고 등 프리랜서 성우와 **상업적 게임/스팀 2차 이용 + 19+ 프로젝트 고지 계약서** 체결. (타인/연예인 목소리 복제 절대 금지!)
- **MP3/WAV → OGG 변환**:
  - `ffmpeg` 설치(`winget install Gyan.FFmpeg`) 후: `ffmpeg -i input.wav -c:a libvorbis -q:a 5 output.ogg`

## 3. 출처 대장 기록 필수
모든 추가 파일은 [AUDIO_PROVENANCE.md](AUDIO_PROVENANCE.md)에 **파일명 · 플랫폼/작곡가 · 라이선스 · 생성/구매일**을 기록해 Steam 제출 시 첨부하십시오.
