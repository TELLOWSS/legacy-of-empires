// Web Audio mixer. Pre-recorded scene loops and dialogue share the existing SFX context.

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
    this.clips = new Map();
    this.musicRequest = 0;
    this.voiceRequest = 0;
    this.visibleCue = '';
    this.loopKey = null;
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
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -12;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.008;
      this.compressor.release.value = 0.16;
      this.compressor.connect(this.ctx.destination);

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = this.voiceVol;
      this.voiceGain.connect(this.compressor);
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

      this.bgmGain.connect(this.compressor);
      this.sfxGain.connect(this.compressor);

      const len = Math.floor(this.ctx.sampleRate * 1.5);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.preloadMusic();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  preloadMusic() {
    if (this._preloaded || typeof window === 'undefined' || !window.BLOODLINE_AUDIO) return;
    this._preloaded = true;
    const isMobOrSaver = window.innerWidth <= 820 || !!navigator.connection?.saveData;
    if (isMobOrSaver) return;
    const keys = ['title', 'map', 'battle', 'court'].filter((k) => window.BLOODLINE_AUDIO[k]);
    keys.forEach((k, idx) => {
      setTimeout(() => {
        if (this.enabled && this.ctx) this.clip(k).catch(() => {});
      }, 600 + idx * 900);
    });
  }

  setEnabled(on) {
    this.enabled = !!on;
    this.savePrefs();
    if (!this.enabled) {
      this.stopLoop();
      this.stopVoice();
      if (this.ctx) {
        this.bgmGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.bgmGain.gain.value = this.sfxGain.gain.value = 0;
      }
    } else if (this.ensure()) {
      this.sfxGain.gain.value = this.sfxVol;
      this.mixMusic();
      this.startLoop();
    }
  }

  mixMusic() {
    if (!this.ctx) return;
    const param = this.bgmGain.gain, now = this.ctx.currentTime;
    const duck = !!this.voiceAudio && this.voiceVol > 0;
    param.cancelScheduledValues(now);
    param.setTargetAtTime(this.enabled ? this.bgmVol * (duck ? 0.5 : 1) : 0, now, duck ? 0.035 : 0.1);
  }

  setVolume(channel, val) {
    const v = Math.max(0, Math.min(1, val));
    if (channel === 'bgm') { this.bgmVol = v; this.mixMusic(); }
    else if (channel === 'sfx') { this.sfxVol = v; if (this.sfxGain) this.sfxGain.gain.value = this.enabled ? v : 0; }
    else if (channel === 'voice') {
      this.voiceVol = v;
      if (this.voiceGain) this.voiceGain.gain.value = v;
      this.mixMusic();
    }
    this.savePrefs();
  }

  setScene(scene, nationId = this.nationId) {
    this.scene = scene;
    this.nationId = nationId;
    if (this.enabled && this.ctx) this.startLoop();
  }

  setBattleIntensity(high) { this.battleHigh = !!high; }

  // Full-file requests also work with a service worker offline (no HTTP Range requests).
  clip(key) {
    if (!this.clips.has(key)) {
      const url = window.BLOODLINE_AUDIO[key];
      const bytes = new Promise((resolve, reject) => {
        const req = new XMLHttpRequest();
        req.open('GET', url);
        req.responseType = 'arraybuffer';
        req.timeout = 12000;
        req.onload = () => req.response?.byteLength && (req.status === 200 || req.status === 0)
          ? resolve(req.response) : reject(new Error(key));
        req.onerror = req.ontimeout = reject;
        req.send();
      });
      this.clips.set(key, bytes.then(data => this.ctx.decodeAudioData(data)).catch(err => {
        this.clips.delete(key);
        throw err;
      }));
    }
    return this.clips.get(key);
  }

  async playClip(key) {
    this.stopVoice();
    if (!key || !this.voiceVol || !this.ensure() || !window.BLOODLINE_AUDIO?.[key]) return;
    const request = this.voiceRequest;
    try {
      const buffer = await this.clip(key);
      if (request !== this.voiceRequest) return;
      const node = this.ctx.createBufferSource();
      node.buffer = buffer;
      node.connect(this.voiceGain);
      node.onended = () => {
        if (this.voiceAudio?.node === node) {
          this.voiceAudio = null;
          this.mixMusic();
        }
      };
      this.voiceAudio = {key, node};
      this.mixMusic();
      node.start();
      return buffer.duration;
    } catch {
      if (request === this.voiceRequest) this.stopVoice();
    }
  }

  playVoice(heroineId, cueKey) {
    this.playClip('h' + heroineId + '_' + cueKey);
  }

  stopVoice() {
    this.voiceRequest++;
    if (!this.voiceAudio) return;
    this.voiceAudio.node.stop();
    this.voiceAudio = null;
    this.mixMusic();
  }

  syncCue(key) {
    if (this.visibleCue === key) return;
    this.visibleCue = key;
    this.playClip(key);
  }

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
    if (kind === 'breach' || kind === 'gate') {
      const heavy = kind === 'breach';
      this.drumHit(heavy ? 78 : 104, 0.64, heavy ? 0.43 : 0.18);
      this.noiseBurst(0.86, 'lowpass', heavy ? 630 : 340, 1, 0.32);
      for (let i = 0; i < (heavy ? 13 : 5); i++) {
        const offset = 0.04 + i * (heavy ? 0.046 : 0.103);
        this.noiseBurst(0.16, 'bandpass', 430 + (i * 571 % 2300), 2, 0.11, offset);
        this.drumHit(135 + (i * 73 % 116), 0.12, 0.061, offset);
      }
      return;
    }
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
    else if (kind === 'combo') { this.tone(523.25, 0.16, 'triangle', 0.07, 0, null, 'sfx', true); this.tone(659.25, 0.22, 'triangle', 0.075, 0.06, null, 'sfx', true); this.tone(783.99, 0.34, 'sine', 0.08, 0.12, null, 'sfx', true); }
  }

  async startLoop() {
    if (!this.ctx || !this.enabled || this.loopKey === this.scene) return;
    this.stopLoop(this.scene === 'silence' ? 0.18 : 0.65);
    const request = this.musicRequest;
    const key = this.loopKey = this.scene;
    if (key === 'silence') return;
    this.step = 0;
    if (window.BLOODLINE_AUDIO?.[key]) {
      try {
        const buffer = await this.clip(key);
        if (request !== this.musicRequest) return;
        const node = this.ctx.createBufferSource(), fade = this.ctx.createGain();
        node.buffer = buffer;
        node.loop = true;
        node.connect(fade);
        fade.connect(this.bgmGain);
        fade.gain.setValueAtTime(0, this.ctx.currentTime);
        fade.gain.linearRampToValueAtTime(1, this.ctx.currentTime + 0.55);
        node.start();
        this.bgmAudio = {key, node, fade};
        return;
      } catch {
        if (request !== this.musicRequest) return;
      }
    }
    this.startSynth();
  }

  startSynth() {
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

  stopLoop(seconds = 0) {
    this.musicRequest++;
    this.loopKey = null;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (!this.bgmAudio) return;
    const {node, fade} = this.bgmAudio, now = this.ctx.currentTime;
    this.bgmAudio = null;
    if (typeof fade.gain.cancelAndHoldAtTime === 'function') {
      fade.gain.cancelAndHoldAtTime(now);
    } else {
      fade.gain.cancelScheduledValues(now);
      fade.gain.setValueAtTime(fade.gain.value, now);
    }
    fade.gain.linearRampToValueAtTime(0, now + seconds);
    node.stop(now + seconds);
  }
}

export const sound = new SoundEngine();
