// 제국의 혈통 V3.3 — 저작권 프리 다중 레이어 절차적 오디오 엔진 (드론 패드 + 에코 딜레이 + 10대 문명 음색 + 전장 텐션 + 노이즈 폴리)
// ※ 외부 저작권 음원 0건! Steam 상업 배포 리스크 제로. (dist/audio/ 확장 슬롯도 그대로 유지)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuf = null;
    this.delayNode = null;
    this.delayGain = null;
    this.enabled = true;
    this.bgmVol = 0.38;
    this.sfxVol = 0.60;
    this.voiceVol = 0.85;
    this.scene = 'title';
    this.nationId = 0;
    this.battleHigh = false;
    this.step = 0;
    this.timer = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.voiceAudio = null;
    this.bgmAudio = null;
    if (typeof localStorage !== 'undefined') {
      try {
        const p = JSON.parse(localStorage.getItem('bloodline_v3_audio') || '{}');
        if (typeof p.enabled === 'boolean') this.enabled = p.enabled;
        if (typeof p.bgmVol === 'number') this.bgmVol = p.bgmVol;
        if (typeof p.sfxVol === 'number') this.sfxVol = p.sfxVol;
        if (typeof p.voiceVol === 'number') this.voiceVol = p.voiceVol;
      } catch {}
    }
  }

  savePrefs() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem('bloodline_v3_audio', JSON.stringify({
        enabled: this.enabled, bgmVol: this.bgmVol, sfxVol: this.sfxVol, voiceVol: this.voiceVol,
      }));
    } catch {}
  }

  ensure() {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmVol;
      this.sfxGain.gain.value = this.sfxVol;

      // Subtle atmospheric echo bus for strings/chimes/bells
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.28;
      this.delayGain = this.ctx.createGain();
      this.delayGain.gain.value = 0.22;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1800;
      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.delayGain);
      this.delayGain.connect(this.delayNode);
      this.delayGain.connect(this.bgmGain);

      this.bgmGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);

      const len = Math.floor(this.ctx.sampleRate * 1.5);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = !!on; this.savePrefs();
    if (!this.enabled) { this.stopLoop(); this.stopVoice(); if (this.bgmAudio) this.bgmAudio.pause(); }
    else { this.ensure(); this.startLoop(); }
  }

  setVolume(channel, val) {
    const v = Math.max(0, Math.min(1, val));
    if (channel === 'bgm') { this.bgmVol = v; if (this.bgmGain) this.bgmGain.gain.value = v; if (this.bgmAudio) this.bgmAudio.volume = v; }
    else if (channel === 'sfx') { this.sfxVol = v; if (this.sfxGain) this.sfxGain.gain.value = v; }
    else if (channel === 'voice') { this.voiceVol = v; if (this.voiceAudio) this.voiceAudio.volume = v; }
    this.savePrefs();
  }

  setScene(scene, nationId = this.nationId) {
    if (this.scene === scene && this.nationId === nationId) return;
    this.scene = scene; this.nationId = nationId; this.step = 0;
    if (this.enabled && this.ctx) { this.stopLoop(); this.startLoop(); }
  }

  setBattleIntensity(high) { this.battleHigh = !!high; }

  playVoice(heroineId, cueKey) {
    this.stopVoice();
    if (!this.enabled || typeof window === 'undefined' || !window.__BLOODLINE_VOICE_ENABLED__) return;
    try {
      const a = new Audio(`audio/voice/h${heroineId}_${cueKey}.ogg`);
      a.volume = this.voiceVol; this.voiceAudio = a; a.play().catch(() => {});
    } catch {}
  }

  stopVoice() { if (this.voiceAudio) { try { this.voiceAudio.pause(); this.voiceAudio = null; } catch {} } }

  noiseBurst(dur, filterType, freq, q = 1, gain = 0.14, delay = 0, bus = 'sfx') {
    const ctx = this.ensure(); if (!ctx || !this.noiseBuf) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType; flt.frequency.setValueAtTime(freq, t0); flt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.025, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt); flt.connect(g); g.connect(bus === 'bgm' ? this.bgmGain : this.sfxGain);
    src.start(t0); src.stop(t0 + dur + 0.04);
  }

  drumHit(freq = 86, dur = 0.34, gain = 0.28, delay = 0, bus = 'sfx') {
    this.tone(freq * 1.42, dur, 'sine', gain, delay, freq * 0.5, bus);
    this.noiseBurst(dur * 0.44, 'bandpass', freq * 3.1, 1.4, gain * 0.42, delay, bus);
  }

  tone(freq, dur, type = 'sine', gain = 0.08, delay = 0, slide = null, bus = 'sfx', useEcho = false) {
    const ctx = this.ensure(); if (!ctx) return;
    const target = bus === 'bgm' ? this.bgmGain : this.sfxGain; if (!target) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(target);
    if (useEcho && this.delayNode) g.connect(this.delayNode);
    osc.start(t0); osc.stop(t0 + dur + 0.04);
  }

  padChord(freqs, dur, gain = 0.025) {
    const ctx = this.ensure(); if (!ctx || !this.bgmGain) return;
    const t0 = ctx.currentTime;
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(560, t0);
    flt.frequency.linearRampToValueAtTime(1120, t0 + dur * 0.48);
    flt.frequency.linearRampToValueAtTime(520, t0 + dur);
    flt.connect(this.bgmGain);
    for (const f of freqs) {
      for (const det of [-5, 5]) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(f, t0); osc.detune.value = det;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(gain, t0 + dur * 0.25);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(g); g.connect(flt);
        osc.start(t0); osc.stop(t0 + dur + 0.05);
      }
    }
  }

  sfx(kind) {
    if (!this.enabled) return;
    if (kind === 'click') { this.tone(490, 0.05, 'triangle', 0.045, 0, 320); this.noiseBurst(0.022, 'highpass', 2100, 1, 0.018); }
    else if (kind === 'horn') {
      // Deep war horn call
      this.tone(110, 1.15, 'sawtooth', 0.075, 0, 114, 'sfx', true);
      this.tone(164.81, 1.05, 'triangle', 0.055, 0.06, 166, 'sfx', true);
      this.noiseBurst(0.75, 'bandpass', 420, 2.2, 0.05, 0.05);
    } else if (kind === 'war') {
      this.drumHit(90, 0.5, 0.34, 0);
      this.drumHit(66, 0.65, 0.32, 0.22);
      this.tone(110, 1.05, 'sawtooth', 0.06, 0.1, 112, 'sfx', true);
    } else if (kind === 'charge') {
      this.drumHit(104, 0.22, 0.24, 0); this.drumHit(96, 0.24, 0.26, 0.13);
      this.noiseBurst(0.22, 'bandpass', 1450, 2, 0.09, 0.05);
    } else if (kind === 'volley') {
      for (let i = 0; i < 6; i++) {
        this.noiseBurst(0.085, 'bandpass', 1800 + i * 230, 2.4, 0.075, i * 0.036);
        this.tone(760 - i * 42, 0.04, 'triangle', 0.028, i * 0.036, 260);
      }
    } else if (kind === 'siege') {
      this.drumHit(60, 0.66, 0.35, 0);
      this.noiseBurst(0.72, 'lowpass', 420, 0.8, 0.24, 0.04);
      this.noiseBurst(0.4, 'bandpass', 950, 1.5, 0.14, 0.16);
    } else if (kind === 'greekfire') {
      this.drumHit(74, 0.52, 0.3, 0);
      this.noiseBurst(1.0, 'bandpass', 760, 0.55, 0.28, 0.02);
      this.noiseBurst(0.7, 'highpass', 2500, 1.2, 0.15, 0.08);
    } else if (kind === 'win') {
      [293.66, 369.99, 440, 587.33].forEach((f, i) => { this.tone(f, 0.6, 'triangle', 0.09, i * 0.11, null, 'sfx', true); this.drumHit(96, 0.28, 0.12, i * 0.11); });
    } else if (kind === 'lose') {
      this.drumHit(62, 0.7, 0.24, 0);
      [220, 196, 164.81].forEach((f, i) => this.tone(f, 0.62, 'triangle', 0.06, i * 0.2, null, 'sfx', true));
    } else if (kind === 'night') {
      this.noiseBurst(0.65, 'bandpass', 1200, 0.6, 0.025, 0);
      [261.63, 311.13, 392.0].forEach((f, i) => this.tone(f, 1.5, 'sine', 0.055, i * 0.24, null, 'sfx', true));
    } else if (kind === 'scandal') {
      this.drumHit(68, 0.48, 0.26, 0); this.noiseBurst(0.3, 'bandpass', 1650, 3, 0.085, 0.05);
      this.tone(185, 0.65, 'sawtooth', 0.06, 0, 126, 'sfx', true);
    } else if (kind === 'bell' || kind === 'chime') {
      this.tone(440, 1.8, 'sine', 0.08, 0, 437, 'sfx', true);
      this.tone(880, 1.2, 'sine', 0.032, 0, 875, 'sfx', true);
      this.tone(1320, 0.7, 'sine', 0.014, 0);
    } else if (kind === 'season') { this.tone(293.66, 0.36, 'triangle', 0.055, 0, null, 'sfx', true); this.tone(440, 0.5, 'sine', 0.055, 0.16, null, 'sfx', true); }
    else if (kind === 'heartbeat') { this.drumHit(62, 0.18, 0.26, 0); this.drumHit(56, 0.22, 0.22, 0.22); this.drumHit(60, 0.16, 0.18, 0.78); this.drumHit(54, 0.2, 0.15, 1.0); }
    else if (kind === 'silk' || kind === 'whisper') { this.noiseBurst(0.38, 'bandpass', 2350, 0.65, 0.04, 0); this.tone(330, 0.72, 'sine', 0.042, 0.05, 494, 'sfx', true); }
    else if (kind === 'seal') { this.drumHit(90, 0.26, 0.28, 0); this.tone(330, 0.72, 'sine', 0.075, 0.06, 326, 'sfx', true); }
    else if (kind === 'duel') {
      this.noiseBurst(0.14, 'highpass', 3200, 1.5, 0.19, 0);
      this.tone(1180, 0.34, 'triangle', 0.09, 0, 560, 'sfx', true);
      this.tone(1790, 0.26, 'sine', 0.06, 0.02, 1420);
      this.drumHit(88, 0.26, 0.22, 0.04);
    } else if (kind === 'ult') {
      this.drumHit(66, 0.7, 0.38, 0);
      this.noiseBurst(0.58, 'bandpass', 1200, 0.8, 0.22, 0.04);
      [220, 329.63, 440, 659.25].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.08, i * 0.06, null, 'sfx', true));
    } else if (kind === 'counter') { this.drumHit(80, 0.24, 0.22, 0); this.tone(240, 0.24, 'sawtooth', 0.08, 0, 165); }
    else if (kind === 'unbox') [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.45, 'triangle', 0.072, i * 0.08, null, 'sfx', true));
    else if (kind === 'coin') { this.tone(987, 0.1, 'sine', 0.065, 0); this.tone(1318, 0.28, 'sine', 0.065, 0.07, null, 'sfx', true); }
  }

  startLoop() {
    this.stopLoop(); if (!this.enabled) return;
    // 10대 문명권 고유 선율 + 악기 음색 (triangle pluck vs sine flute vs low organ/choir pad)
    const nationProfiles = [
      { scale: [196, 220, 261.63, 293.66, 329.63, 261.63], wave: 'triangle', pad: [98, 146.83], drum: false },       // 고려 가야금
      { scale: [146.83, 174.61, 196, 220, 261.63, 220], wave: 'sawtooth', pad: [73.42, 110], drum: true },          // 몽골 초원 맥박
      { scale: [130.81, 155.56, 174.61, 196, 233.08, 174.61], wave: 'triangle', pad: [65.41, 98], drum: true },     // 금 철기 행진
      { scale: [220, 261.63, 293.66, 329.63, 392, 329.63], wave: 'sine', pad: [110, 164.81], drum: false },         // 남송 강남 비단
      { scale: [220, 233.08, 293.66, 329.63, 349.23, 293.66], wave: 'triangle', pad: [110, 164.81], drum: false },  // 일본 인법 음계
      { scale: [196, 207.65, 246.94, 261.63, 293.66, 246.94], wave: 'triangle', pad: [98, 146.83], drum: true },    // 호라즘 비단길 히자즈
      { scale: [146.83, 164.81, 174.61, 220, 233.08, 174.61], wave: 'sine', pad: [73.42, 110], drum: false },       // 러시아 슬라브 단조
      { scale: [164.81, 196, 220, 246.94, 293.66, 246.94], wave: 'triangle', pad: [82.41, 123.47], drum: false },   // 비잔티움 성가 패드
      { scale: [174.61, 207.65, 233.08, 261.63, 311.13, 261.63], wave: 'triangle', pad: [87.31, 130.81], drum: true }, // 동유럽 고딕
      { scale: [196, 220, 246.94, 293.66, 329.63, 246.94], wave: 'sine', pad: [98, 146.83], drum: false },          // 서유럽 왕실 오르간
    ];
    const prof = nationProfiles[this.nationId] || nationProfiles[0];

    const sceneCfg = {
      title: { notes: [146.83, 174.61, 220, 261.63, 293.66, 220], ms: 1020, gain: 0.036, pad: [73.42, 110], wave: 'triangle', drum: false },
      map: { notes: prof.scale, ms: 940, gain: 0.032, pad: prof.pad, wave: prof.wave, drum: prof.drum },
      battle: { notes: [110, 110, 146.83, 130.81, 110, 98, 130.81, 110], ms: this.battleHigh ? 310 : 410, gain: 0.028, pad: [55, 82.41], wave: 'triangle', drum: true },
      court: { notes: [220, 261.63, 293.66, 329.63, 261.63, 246.94], ms: 1120, gain: 0.03, pad: [110, 164.81], wave: 'sine', drum: false },
      drama: { notes: [130.81, 155.56, 196, 185, 130.81, 123.47], ms: 720, gain: 0.035, pad: [65.41, 98], wave: 'triangle', drum: true },
    };

    const tick = () => {
      if (!this.enabled || !this.ctx || typeof document === 'undefined' || document.hidden || this.ctx.state !== 'running') {
        this.timer = setTimeout(tick, 700); return;
      }
      const cfg = sceneCfg[this.scene] || sceneCfg.title;
      const ms = this.scene === 'battle' && this.battleHigh ? 310 : cfg.ms;
      const f = cfg.notes[this.step % cfg.notes.length];
      // Layer 1: Expressive plucked/flute note with echo bus
      this.tone(f, ms / 720, cfg.wave === 'sawtooth' ? 'triangle' : cfg.wave, cfg.gain, 0, f * 0.997, 'bgm', true);
      // Layer 2: Soft fifth breathing drone pad every 6 steps
      if (this.step % 6 === 0) this.padChord(cfg.pad, ms * 5.8 / 1000, this.scene === 'battle' ? 0.014 : 0.011);
      // Layer 3: Subtle war/march percussion pulse
      if (cfg.drum && (this.step % 2 === 0 || (this.scene === 'battle' && this.battleHigh))) {
        this.drumHit(this.step % 4 === 0 ? 74 : 96, 0.22, this.scene === 'battle' ? 0.14 : 0.07, 0, 'bgm');
      }
      this.step++;
      this.timer = setTimeout(tick, ms);
    };
    this.timer = setTimeout(tick, 120);
  }

  stopLoop() { if (this.timer) { clearTimeout(this.timer); this.timer = null; } }
}

export const sound = new SoundEngine();
