// 제국의 혈통 V2 — Web Audio 합성 사운드 & 전장/궁중/야간 BGM (저작권 100% 클린 순수 합성)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.volume = 0.42;
    this.scene = 'title';
    this.step = 0;
    this.timer = null;
    this.masterGain = null;
    if (typeof localStorage !== 'undefined') {
      try {
        const saved = JSON.parse(localStorage.getItem('bloodline_v2_audio') || '{}');
        if (typeof saved.enabled === 'boolean') this.enabled = saved.enabled;
        if (typeof saved.volume === 'number') this.volume = Math.max(0, Math.min(1, saved.volume));
      } catch {}
    }
  }

  savePrefs() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem('bloodline_v2_audio', JSON.stringify({ enabled: this.enabled, volume: this.volume }));
    } catch {}
  }

  ensure() {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = !!on;
    this.savePrefs();
    if (!this.enabled) this.stopLoop();
    else {
      this.ensure();
      this.startLoop();
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain) this.masterGain.gain.value = this.volume;
    this.savePrefs();
  }

  setScene(scene) {
    if (this.scene === scene) return;
    this.scene = scene;
    this.step = 0;
    if (this.enabled && this.ctx) {
      this.stopLoop();
      this.startLoop();
    }
  }

  tone(freq, dur, type = 'sine', gain = 0.08, delay = 0, slide = null) {
    const ctx = this.ensure();
    if (!ctx || !this.masterGain) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  sfx(kind) {
    if (!this.enabled) return;
    if (kind === 'click') this.tone(520, 0.07, 'triangle', 0.05, 0, 390);
    else if (kind === 'war') {
      this.tone(110, 0.35, 'sawtooth', 0.14, 0, 52);
      this.tone(82, 0.45, 'triangle', 0.16, 0.16, 48);
      this.tone(220, 0.28, 'square', 0.04, 0.28, 330);
    } else if (kind === 'charge') {
      this.tone(95, 0.22, 'sawtooth', 0.13, 0, 42);
      this.tone(145, 0.18, 'triangle', 0.12, 0.09, 60);
    } else if (kind === 'volley') {
      for (let i = 0; i < 4; i++) this.tone(980 - i * 110, 0.08, 'triangle', 0.05, i * 0.045, 320);
    } else if (kind === 'siege') {
      this.tone(72, 0.48, 'sawtooth', 0.18, 0, 28);
      this.tone(120, 0.35, 'square', 0.06, 0.05, 36);
    } else if (kind === 'win') {
      [293.66, 369.99, 440, 587.33].forEach((f, i) => this.tone(f, 0.42, 'triangle', 0.09, i * 0.11));
    } else if (kind === 'lose') {
      [220, 207.65, 174.61].forEach((f, i) => this.tone(f, 0.48, 'sawtooth', 0.06, i * 0.18));
    } else if (kind === 'night') {
      [261.63, 311.13, 392.0].forEach((f, i) => this.tone(f, 1.1, 'sine', 0.055, i * 0.22));
    } else if (kind === 'scandal') {
      this.tone(185, 0.55, 'sawtooth', 0.09, 0, 130);
      this.tone(277, 0.42, 'triangle', 0.07, 0.12, 220);
    } else if (kind === 'bell') {
      this.tone(440, 1.2, 'sine', 0.08, 0, 438);
      this.tone(880, 0.85, 'sine', 0.035, 0, 875);
    } else if (kind === 'season') {
      this.tone(293.66, 0.28, 'triangle', 0.06, 0);
      this.tone(440, 0.35, 'sine', 0.06, 0.14);
    } else if (kind === 'heartbeat') {
      this.tone(68, 0.14, 'sine', 0.22, 0, 48);
      this.tone(62, 0.18, 'sine', 0.18, 0.21, 44);
      this.tone(68, 0.14, 'sine', 0.16, 0.72, 48);
      this.tone(62, 0.18, 'sine', 0.13, 0.93, 44);
    } else if (kind === 'silk') {
      this.tone(320, 0.45, 'sine', 0.05, 0, 520);
      this.tone(480, 0.55, 'triangle', 0.04, 0.12, 380);
    } else if (kind === 'seal') {
      this.tone(110, 0.24, 'triangle', 0.2, 0, 58);
      this.tone(330, 0.6, 'sine', 0.09, 0.06, 326);
      this.tone(660, 0.42, 'sine', 0.04, 0.08, 656);
    } else if (kind === 'duel') {
      this.tone(920, 0.18, 'sawtooth', 0.09, 0, 420);
      this.tone(1480, 0.28, 'triangle', 0.07, 0.05, 760);
      this.tone(95, 0.36, 'sawtooth', 0.15, 0.02, 48);
    } else if (kind === 'counter') {
      this.tone(240, 0.22, 'sawtooth', 0.1, 0, 175);
      this.tone(225, 0.28, 'sawtooth', 0.09, 0.15, 145);
    }
  }

  startLoop() {
    this.stopLoop();
    if (!this.enabled) return;
    const scales = {
      title: { notes: [146.83, 174.61, 220, 261.63, 293.66, 220, 196, 174.61], ms: 900, type: 'triangle', gain: 0.035 },
      map: { notes: [196, 220, 261.63, 293.66, 329.63, 261.63, 220, 196], ms: 850, type: 'sine', gain: 0.03 },
      battle: { notes: [110, 110, 146.83, 130.81, 110, 98, 130.81, 110], ms: 340, type: 'sawtooth', gain: 0.032 },
      court: { notes: [220, 261.63, 293.66, 329.63, 261.63, 246.94, 220, 196], ms: 1050, type: 'sine', gain: 0.036 },
      drama: { notes: [130.81, 155.56, 196, 185, 130.81, 123.47, 146.83, 130.81], ms: 700, type: 'triangle', gain: 0.04 },
    };
    const tick = () => {
      if (!this.enabled || !this.ctx || document.hidden || this.ctx.state !== 'running') {
        this.timer = setTimeout(tick, 700);
        return;
      }
      const cfg = scales[this.scene] || scales.title;
      const f = cfg.notes[this.step % cfg.notes.length];
      this.tone(f, cfg.ms / 950, cfg.type, cfg.gain);
      if (this.step % 4 === 0) this.tone(f / 2, cfg.ms / 480, 'sine', cfg.gain * 0.85);
      this.step++;
      this.timer = setTimeout(tick, cfg.ms);
    };
    this.timer = setTimeout(tick, 120);
  }

  stopLoop() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}

export const sound = new SoundEngine();
