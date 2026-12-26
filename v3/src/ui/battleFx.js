// 제국의 혈통 V3.2 — 실시간 60fps 미니 전장 대형(보병/기병/궁병/공성탑) + 타격감 VFX Canvas 엔진

let fxRaf = null;
let fxParticles = [];
let fxSlashes = [];
let fxAction = { cmd: null, timer: 0, allyColor: '#5ec9a7', foeColor: '#f07160', allyRatio: 1, foeRatio: 1, wallRatio: 1, isUlt: false };

function ensureCanvas() {
  const c = document.getElementById('battle-fx-canvas');
  if (!c) return null;
  const r = c.getBoundingClientRect();
  if (r.width > 0 && r.height > 0 && (c.width !== Math.round(r.width) || c.height !== Math.round(r.height))) {
    c.width = Math.round(r.width);
    c.height = Math.round(r.height);
  }
  return c;
}

export function syncBattlefieldState(opts = {}) {
  Object.assign(fxAction, opts);
  const c = ensureCanvas();
  if (c && !fxRaf) drawFrame(c);
}

export function triggerBattleFx(cmd, opts = {}) {
  const c = ensureCanvas();
  if (!c) return;
  if (opts.allyColor) fxAction.allyColor = opts.allyColor;
  if (opts.foeColor) fxAction.foeColor = opts.foeColor;
  if (opts.allyRatio != null) fxAction.allyRatio = opts.allyRatio;
  if (opts.foeRatio != null) fxAction.foeRatio = opts.foeRatio;
  if (opts.wallRatio != null) fxAction.wallRatio = opts.wallRatio;
  fxAction.cmd = cmd;
  fxAction.timer = cmd === '필살기' ? 42 : 28;
  fxAction.isUlt = cmd === '필살기';

  const w = c.width || 900;
  const h = c.height || 460;
  const cy = h * 0.5;
  const cx = w * 0.5;
  const isGreen = !!opts.greekFire;
  const speed = opts.speed === 2 ? 1.4 : 1;

  if (cmd === '화살') {
    for (let i = 0; i < 38; i++) {
      fxParticles.push({
        kind: 'arrow', x: w * (0.1 + Math.random() * 0.14), y: h * (0.28 + Math.random() * 0.44),
        vx: (9.5 + Math.random() * 6) * speed, vy: (-3.8 - Math.random() * 2) * speed,
        g: 0.15 * speed, life: 48 + Math.random() * 24, maxLife: 72,
        color: i % 3 === 0 ? '#f0d79a' : '#ff9f6e', len: 18 + Math.random() * 10,
      });
    }
  } else if (cmd === '돌격' || cmd === '우회') {
    for (let i = 0; i < 3; i++) {
      fxSlashes.push({
        x: cx + (Math.random() - 0.5) * 140, y: cy + (Math.random() - 0.5) * 90,
        ang: (cmd === '우회' ? -0.6 : 0.45) + (Math.random() - 0.5) * 0.4,
        len: 130 + Math.random() * 70, life: 24, maxLife: 24,
        color: cmd === '우회' ? '#f2b84b' : '#ff7b7b',
      });
    }
    for (let i = 0; i < 30; i++) {
      fxParticles.push({
        kind: 'spark', x: cx - 30 + Math.random() * 100, y: cy + (Math.random() - 0.5) * 80,
        vx: (2 + Math.random() * 7) * speed, vy: (Math.random() - 0.5) * 6 * speed,
        g: 0.12, life: 28 + Math.random() * 20, maxLife: 48,
        r: 2 + Math.random() * 3, color: cmd === '우회' ? '#ffd97a' : '#ff9482',
      });
    }
  } else if (cmd === '공성' || cmd === '필살기') {
    const count = isGreen ? 78 : (cmd === '필살기' ? 68 : 44);
    for (let i = 0; i < count; i++) {
      const target = Math.random() < 0.6;
      fxParticles.push({
        kind: 'flame',
        x: target ? cx + (Math.random() - 0.5) * 180 : w * (0.14 + Math.random() * 0.14),
        y: target ? cy + (Math.random() - 0.5) * 100 : cy + 40,
        vx: (target ? (Math.random() - 0.5) * 7.5 : 8 + Math.random() * 5) * speed,
        vy: (target ? -2.8 - Math.random() * 5 : -3.5 - Math.random() * 2) * speed,
        g: target ? -0.05 : 0.12,
        life: 36 + Math.random() * 38, maxLife: 74,
        r: isGreen ? 5 + Math.random() * 10 : 4 + Math.random() * 8,
        color: isGreen
          ? (i % 3 === 0 ? '#b2ffe0' : i % 2 === 0 ? '#3df5a4' : '#0fc77e')
          : (cmd === '필살기' && i % 3 === 0 ? '#fff0a6' : i % 2 === 0 ? '#ff7c3a' : '#e03e36'),
      });
    }
    if (cmd === '필살기') {
      fxSlashes.push({ x: cx, y: cy, ang: -0.35, len: w * 0.62, life: 30, maxLife: 30, color: isGreen ? '#3df5a4' : '#f0d79a' });
    }
    for (let i = 0; i < 18; i++) {
      fxParticles.push({
        kind: 'rubble', x: cx + (Math.random() - 0.5) * 120, y: cy + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 8, vy: -3 - Math.random() * 5,
        g: 0.28, life: 42 + Math.random() * 24, maxLife: 66,
        r: 3 + Math.random() * 4, color: '#9c8f7d',
      });
    }
  } else if (cmd === '일기토') {
    fxSlashes.push({ x: cx, y: cy, ang: -0.75, len: 240, life: 28, maxLife: 28, color: '#fff3c4' });
    fxSlashes.push({ x: cx, y: cy, ang: 0.75, len: 240, life: 28, maxLife: 28, color: opts.duelWon ? '#5ec9a7' : '#ff6a6a' });
    for (let i = 0; i < 54; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 8.5;
      fxParticles.push({
        kind: 'spark', x: cx, y: cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        g: 0.08, life: 32 + Math.random() * 24, maxLife: 56,
        r: 2 + Math.random() * 3.5, color: i % 2 === 0 ? '#fff2be' : (opts.duelWon ? '#5ec9a7' : '#ff6b72'),
      });
    }
  } else if (cmd === '방어' || cmd === '보급') {
    const col = cmd === '방어' ? '#8cc9ff' : '#e2bd6d';
    for (let i = 0; i < 24; i++) {
      fxParticles.push({
        kind: 'spark', x: w * (0.24 + (Math.random() - 0.5) * 0.16), y: cy + 50 - Math.random() * 100,
        vx: (Math.random() - 0.5) * 1.4, vy: -1.4 - Math.random() * 2.2,
        g: -0.02, life: 44 + Math.random() * 22, maxLife: 66, r: 2.5 + Math.random() * 2.5, color: col,
      });
    }
  }

  if (!fxRaf) startFxLoop();
}

function drawSquad(ctx, x, y, color, count, isAlly, label, fallen) {
  ctx.save();
  ctx.translate(x, y);
  // Subtle unit block tokens (troop formation dots + banner pole)
  const cols = 4;
  const n = Math.max(1, Math.min(12, Math.round(count * 12)));
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const dx = (c - 1.5) * 8;
    const dy = (r - 1) * 7;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(dx, dy, 2.7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Faction banner pole (tilts when weakened!)
  ctx.globalAlpha = 0.95;
  ctx.rotate(fallen ? (isAlly ? -0.42 : 0.42) : 0);
  ctx.strokeStyle = '#f0d79a';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(isAlly ? 18 : -18, 12); ctx.lineTo(isAlly ? 18 : -18, -20); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(isAlly ? 18 : -18, -20);
  ctx.lineTo(isAlly ? 34 : -34, -15);
  ctx.lineTo(isAlly ? 18 : -18, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,248,232,0.8)';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, 22);
  ctx.restore();
}

function drawFrame(c) {
  const ctx = c.getContext('2d');
  const w = c.width;
  const h = c.height;
  ctx.clearRect(0, 0, w, h);

  // Formation strip cleanly placed on the open horizon field BELOW unit stat cards (zero overlap!)
  if (h >= 360 && w >= 640) {
    const progress = fxAction.timer > 0 ? Math.sin((fxAction.timer / 28) * Math.PI) : 0;
    const baseY = h * 0.68;
    const chargeShift = (fxAction.cmd === '돌격' || fxAction.cmd === '필살기') ? progress * w * 0.12 : 0;
    const flankArcY = fxAction.cmd === '우회' ? -progress * 32 : 0;
    const flankShiftX = fxAction.cmd === '우회' ? progress * w * 0.16 : 0;
    const siegeShift = fxAction.cmd === '공성' ? progress * w * 0.10 : 0;

    // Ally formations lined left-to-right across lower open ground
    drawSquad(ctx, w * 0.09, baseY, fxAction.allyColor, fxAction.allyRatio, true, '궁병', fxAction.allyRatio < 0.35);
    drawSquad(ctx, w * 0.18 + flankShiftX, baseY + flankArcY - 4, fxAction.allyColor, fxAction.allyRatio, true, '기병', fxAction.allyRatio < 0.35);
    drawSquad(ctx, w * 0.27 + chargeShift, baseY, fxAction.allyColor, fxAction.allyRatio, true, '보병', fxAction.allyRatio < 0.35);
    drawSquad(ctx, w * 0.36 + siegeShift, baseY - 6, '#e2bd6d', Math.max(0.25, fxAction.allyRatio), true, '공성', false);

    // Enemy formations mirrored on right open ground
    drawSquad(ctx, w * 0.64 - siegeShift * 0.2, baseY - 6, '#c48f6e', Math.max(0.2, fxAction.wallRatio), false, '수성대', fxAction.wallRatio < 0.3);
    drawSquad(ctx, w * 0.73 - chargeShift * 0.3, baseY, fxAction.foeColor, fxAction.foeRatio, false, '적 보병', fxAction.foeRatio < 0.35);
    drawSquad(ctx, w * 0.82, baseY - 4, fxAction.foeColor, fxAction.foeRatio, false, '적 기병', fxAction.foeRatio < 0.35);
    drawSquad(ctx, w * 0.91, baseY, fxAction.foeColor, fxAction.foeRatio, false, '적 궁병', fxAction.foeRatio < 0.35);
  }

  // Kinetic slash arcs
  fxSlashes = fxSlashes.filter((s) => s.life > 0);
  for (const s of fxSlashes) {
    const a = s.life / s.maxLife;
    ctx.save();
    ctx.translate(s.x, s.y); ctx.rotate(s.ang);
    ctx.globalAlpha = a; ctx.strokeStyle = s.color;
    ctx.lineWidth = 6 * a + 1.5; ctx.shadowColor = s.color; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.moveTo(-s.len / 2, 0); ctx.quadraticCurveTo(0, -18 * (1 - a + 0.3), s.len / 2, 0); ctx.stroke();
    ctx.restore();
    s.life--;
  }

  // Particles
  fxParticles = fxParticles.filter((p) => p.life > 0);
  for (const p of fxParticles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'arrow') {
      ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.strokeStyle = p.color; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-p.len, 0); ctx.lineTo(0, 0); ctx.stroke();
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-4, -3); ctx.lineTo(-4, 3); ctx.closePath(); ctx.fill();
    } else if (p.kind === 'flame') {
      ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * alpha + 1.5, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'rubble') {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
    } else {
      ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * alpha + 0.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life--;
  }

  if (fxAction.timer > 0) fxAction.timer--;
}

function startFxLoop() {
  const tick = () => {
    const c = ensureCanvas();
    if (!c) { fxRaf = null; return; }
    drawFrame(c);
    if (fxParticles.length || fxSlashes.length || fxAction.timer > 0) fxRaf = requestAnimationFrame(tick);
    else fxRaf = null;
  };
  fxRaf = requestAnimationFrame(tick);
}

export function stopBattleFx() {
  if (fxRaf) { cancelAnimationFrame(fxRaf); fxRaf = null; }
  fxParticles = []; fxSlashes = []; fxAction.timer = 0;
}
