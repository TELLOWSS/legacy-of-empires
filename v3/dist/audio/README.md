# V3.0 오디오 · 성우 보이스 배치 안내

- **BGM 슬롯**: `audio/bgm/nation_{0..9}.ogg` (미배치 시 내장 Web Audio 10대 문명권 선율 자동 재생)
- **성우 보이스 슬롯**: `audio/voice/h{0..9}_{cue}.ogg` (`cue`: `talk`, `feast`, `bribe`, `night_intro`, `night_wild`, `night_tender`, `marry`, `child`, `betray`)
- 보이스 파일 배치 후 `dist/index.html`에서 `window.__BLOODLINE_VOICE_ENABLED__ = true;` 로 전환하면 자동 재생됩니다.
