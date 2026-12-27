// 제국의 혈통 V4.0 — dt 기반 8상태 전투 FSM · 유화 병력 스프라이트 · 무기 VFX · 히트스톱/넉백/잔류 데칼
const spriteCache = new Map();

let fxRaf = null;
let lastFrameTs = 0;
let fxParticles = [];
let fxSlashes = [];
let fxRings = [];
let fxDust = [];
let fxDecals = [];
let fxAction = {
  cmd: null,
  state: 'idle', // idle | advance | attack | guard | recoil | rout | duel | ult
  timer: 0,
  maxTimer: 0.72,
  hitstop: 0,
  shake: 0,
  shakeSeed: 0,
  foeHitFlash: 0,
  allyHitFlash: 0,
  allyLunge: 0,
  foeLunge: 0,
  time: 0,
  battleKey: '',
  allyNationId: 0,
  foeNationId: 2,
  allyColor: '#5ec9a7',
  foeColor: '#f07160',
  allyRatio: 1,
  foeRatio: 1,
  allyMorale: 90,
  foeMorale: 90,
  wallRatio: 1,
  equippedWeapon: null,
  terrain: '성곽',
  mode: 'siege',
  lanes: null,
  isUlt: false,
  duelWon: false,
  combo: 0,
};

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const cultureKey = (nationId) => (nationId <= 4 ? 'east' : nationId === 5 ? 'silk' : 'west');

function getUnitSprite(nationId, role, isAlly = false) {
  const bucket = typeof window !== 'undefined' ? window.ASSETS?.units : null;
  if (!bucket) return null;
  const cul = cultureKey(nationId);
  const candidates = (role === 'siege' && isAlly && fxAction.equippedWeapon === 'wp_greekfire')
    ? ['west_siege', `n${nationId}_siege`, `${cul}_siege`, 'east_siege']
    : [`n${nationId}_${role}`, `${cul}_${role}`, 'east_' + role, 'west_' + role];
  const srcKey = candidates.find((k) => bucket[k]);
  if (!srcKey) return null;
  if (!spriteCache.has(srcKey)) {
    const img = new Image();
    img.src = bucket[srcKey];
    spriteCache.set(srcKey, img);
  }
  const img = spriteCache.get(srcKey);
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function dustColorForTerrain(terrain) {
  if (terrain === '설원') return '220,235,250';
  if (terrain === '사막') return '218,182,118';
  if (terrain === '고딕성') return '132,126,120';
  return '182,154,118';
}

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
  const nextKey = opts.battleKey ?? fxAction.battleKey;
  if (nextKey && nextKey !== fxAction.battleKey) {
    fxDecals = [];
    fxParticles = [];
    fxSlashes = [];
    fxRings = [];
    fxAction.state = 'idle';
    fxAction.timer = 0;
  }
  Object.assign(fxAction, opts);
  const c = ensureCanvas();
  if (c) {
    drawFrame(c, 0);
    if (!fxRaf) startFxLoop();
  }
}

export function triggerBattleFx(cmd, opts = {}) {
  const c = ensureCanvas();
  if (!c) return;
  if (opts.allyColor) fxAction.allyColor = opts.allyColor;
  if (opts.foeColor) fxAction.foeColor = opts.foeColor;
  if (opts.allyNationId != null) fxAction.allyNationId = opts.allyNationId;
  if (opts.foeNationId != null) fxAction.foeNationId = opts.foeNationId;
  if (opts.allyRatio != null) fxAction.allyRatio = opts.allyRatio;
  if (opts.foeRatio != null) fxAction.foeRatio = opts.foeRatio;
  if (opts.wallRatio != null) fxAction.wallRatio = opts.wallRatio;
  if (opts.equippedWeapon !== undefined) fxAction.equippedWeapon = opts.equippedWeapon;
  if (opts.terrain) fxAction.terrain = opts.terrain;
  if (opts.combo != null) fxAction.combo = opts.combo;

  const wp = fxAction.equippedWeapon;
  const isGreen = !!opts.greekFire || (cmd === '공성' && wp === 'wp_greekfire');
  const speed = opts.speed === 2 ? 1.45 : 1;
  const rm = reducedMotion();

  fxAction.cmd = cmd;
  fxAction.isUlt = cmd === '필살기';
  fxAction.duelWon = !!opts.duelWon;
  fxAction.maxTimer = (cmd === '필살기' ? 0.92 : cmd === '일기토' ? 0.78 : 0.64) / (speed === 1 ? 1 : 1.25);
  fxAction.timer = fxAction.maxTimer;
  fxAction.state = cmd === '방어' ? 'guard' : cmd === '필살기' ? 'ult' : cmd === '일기토' ? 'duel' : cmd === '보급' ? 'idle' : 'attack';

  // Hitstop & camera shake scaled by weapon/combo/command
  if (!rm && ['돌격', '우회', '공성', '일기토', '필살기'].includes(cmd)) {
    fxAction.hitstop = cmd === '필살기' ? 0.08 : cmd === '일기토' ? 0.07 : cmd === '공성' ? 0.065 : 0.048;
    fxAction.shake = cmd === '필살기' ? 11 : cmd === '공성' ? 8 : cmd === '일기토' ? 9 : (4.5 + fxAction.combo * 1.2);
    fxAction.shakeSeed = Math.random() * 100;
  }
  if (['돌격', '우회', '화살', '공성', '필살기'].includes(cmd)) fxAction.foeHitFlash = 0.28;
  if (opts.duelWon === false || (cmd === '돌격' && fxAction.wallRatio > 0.45)) fxAction.allyHitFlash = 0.20;

  const w = c.width || 900;
  const h = c.height || 460;
  const cy = h * 0.56;
  const cx = w * 0.5;
  const dustRgb = dustColorForTerrain(fxAction.terrain);

  // Terrain-tinted dust plumes (soft ground haze)
  for (let i = 0; i < 14; i++) {
    fxDust.push({
      x: w * (cmd === '우회' ? 0.16 + Math.random() * 0.25 : 0.18 + Math.random() * 0.62),
      y: h * (0.66 + Math.random() * 0.10),
      vx: (Math.random() - 0.5) * 65,
      vy: -10 - Math.random() * 26,
      r: 18 + Math.random() * 24,
      life: 0.9 + Math.random() * 0.55,
      maxLife: 1.45,
      rgb: dustRgb,
    });
  }

  if (cmd === '화살') {
    const arrowCol = wp === 'wp_bow' ? '#7ff2cb' : '#f2dca4';
    for (let i = 0; i < 42; i++) {
      fxParticles.push({
        kind: 'arrow',
        delay: (i % 7) * 0.045 + Math.random() * 0.05,
        x: w * (0.09 + Math.random() * 0.13),
        y: h * (0.56 + (Math.random() - 0.5) * 0.12),
        vx: (460 + Math.random() * 240) * speed,
        vy: (-260 - Math.random() * 110) * speed,
        g: 520 * speed,
        life: 0.72 + Math.random() * 0.34,
        maxLife: 1.06,
        color: i % 4 === 0 ? arrowCol : '#d9c39b',
        len: 20 + Math.random() * 10,
        decal: i % 5 === 0,
      });
    }
  } else if (cmd === '돌격' || cmd === '우회') {
    const slashCol = wp === 'wp_damascus' ? '#a8e6ff' : wp === 'wp_mace' ? '#ff6a55' : (cmd === '우회' ? '#f2c15b' : '#ff7b7b');
    for (let i = 0; i < 3; i++) {
      fxSlashes.push({
        x: cx + (Math.random() - 0.5) * 160,
        y: cy + (Math.random() - 0.5) * 90,
        ang: (cmd === '우회' ? -0.58 : 0.42) + (Math.random() - 0.5) * 0.35,
        len: 145 + Math.random() * 85,
        life: 0.42,
        maxLife: 0.42,
        color: slashCol,
      });
    }
    if (wp === 'wp_mace' || wp === 'wp_steed' || fxAction.combo >= 2) {
      fxRings.push({ x: cx + 28, y: cy, r: 16, maxR: 130, life: 0.46, maxLife: 0.46, color: wp === 'wp_steed' ? '#f2b84b' : '#ff6b6b' });
    }
    for (let i = 0; i < 34; i++) {
      fxParticles.push({
        kind: 'spark',
        x: cx - 35 + Math.random() * 105,
        y: cy + (Math.random() - 0.5) * 80,
        vx: (120 + Math.random() * 380) * speed,
        vy: (Math.random() - 0.5) * 320 * speed,
        g: 360,
        life: 0.44 + Math.random() * 0.34,
        maxLife: 0.78,
        r: 2 + Math.random() * 3.2,
        color: wp === 'wp_steed' ? '#ffe088' : slashCol,
      });
    }
  } else if (cmd === '공성' || cmd === '필살기') {
    const count = isGreen ? 78 : (cmd === '필살기' ? 72 : 52);
    for (let i = 0; i < count; i++) {
      const target = Math.random() < 0.78;
      fxParticles.push({
        kind: 'flame',
        x: target ? cx + (Math.random() - 0.5) * 145 : w * (0.37 + Math.random() * 0.06),
        y: target ? cy - 30 + (Math.random() - 0.5) * 72 : cy + 56,
        vx: (target ? (Math.random() - 0.5) * 360 : 360 + Math.random() * 240) * speed,
        vy: (target ? -160 - Math.random() * 260 : -260 - Math.random() * 120) * speed,
        g: target ? -140 : 420,
        life: 0.58 + Math.random() * 0.55,
        maxLife: 1.13,
        r: isGreen ? 4.5 + Math.random() * 9.5 : 4 + Math.random() * 8.5,
        color: isGreen
          ? (i % 3 === 0 ? '#b2ffe0' : i % 2 === 0 ? '#3df5a4' : '#0fc77e')
          : (cmd === '필살기' && i % 3 === 0 ? '#fff0a6' : i % 2 === 0 ? '#ff7c3a' : '#e03e36'),
      });
    }
    fxRings.push({
      x: cx, y: cy - 10, r: 18, maxR: cmd === '필살기' ? 210 : 145, life: 0.55, maxLife: 0.55,
      color: isGreen ? '#3df5a4' : '#f2c15b',
    });
    if (cmd === '필살기') {
      fxSlashes.push({ x: cx, y: cy, ang: -0.32, len: w * 0.68, life: 0.52, maxLife: 0.52, color: isGreen ? '#3df5a4' : '#f0d79a' });
      if (wp === 'wp_excal') {
        fxSlashes.push({ x: cx, y: cy, ang: Math.PI / 2, len: h * 0.65, life: 0.52, maxLife: 0.52, color: '#fff3ba' });
      }
    }
    for (let i = 0; i < 20; i++) {
      fxParticles.push({
        kind: 'rubble',
        x: cx + (Math.random() - 0.5) * 130,
        y: cy + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 480,
        vy: -200 - Math.random() * 320,
        g: 840,
        life: 0.68 + Math.random() * 0.36,
        maxLife: 1.04,
        r: 3 + Math.random() * 4.5,
        color: '#9c8f7d',
        decal: i % 4 === 0,
      });
    }
  } else if (cmd === '일기토') {
    const colA = wp === 'wp_excal' ? '#fff3ba' : wp === 'wp_damascus' ? '#a8e6ff' : '#fff3c4';
    const colB = opts.duelWon ? '#5ec9a7' : '#ff6a6a';
    fxSlashes.push({ x: cx, y: cy, ang: -0.75, len: 265, life: 0.48, maxLife: 0.48, color: colA });
    fxSlashes.push({ x: cx, y: cy, ang: 0.75, len: 265, life: 0.48, maxLife: 0.48, color: colB });
    fxRings.push({ x: cx, y: cy, r: 12, maxR: 155, life: 0.48, maxLife: 0.48, color: colB });
    for (let i = 0; i < 54; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 140 + Math.random() * 480;
      fxParticles.push({
        kind: 'spark',
        x: cx, y: cy,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        g: 220, life: 0.50 + Math.random() * 0.38, maxLife: 0.88,
        r: 2 + Math.random() * 3.5, color: i % 2 === 0 ? colA : colB,
      });
    }
  } else if (cmd === '방어' || cmd === '보급') {
    const col = cmd === '방어' ? '#8cc9ff' : '#e2bd6d';
    fxRings.push({ x: w * 0.25, y: cy + 36, r: 18, maxR: 96, life: 0.62, maxLife: 0.62, color: col });
    for (let i = 0; i < 24; i++) {
      fxParticles.push({
        kind: 'spark',
        x: w * (0.24 + (Math.random() - 0.5) * 0.16),
        y: cy + 50 - Math.random() * 100,
        vx: (Math.random() - 0.5) * 80,
        vy: -80 - Math.random() * 120,
        g: -60,
        life: 0.70 + Math.random() * 0.38,
        maxLife: 1.08,
        r: 2.5 + Math.random() * 2.5,
        color: col,
      });
    }
  }
  if (!fxRaf) startFxLoop();
}

// ---------- 정밀 중세 병종 렌더러 (유화 스프라이트 우선 + 세력 실루엣 폴백) ----------

function drawShadow(ctx, rx, ry, color = null) {
  const grad = ctx.createRadialGradient(0, 2, rx * 0.1, 0, 2, rx);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.scale(1, ry / Math.max(1, rx));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, (2 * rx) / Math.max(1, ry), rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (color) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 2, rx * 1.04, ry * 1.08, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawBanner(ctx, x, y, color, dir, wave, fallen) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(fallen ? dir * -0.42 : dir * 0.04);
  ctx.strokeStyle = '#a88a50';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -40); ctx.stroke();
  ctx.fillStyle = '#e5cb8f';
  ctx.beginPath(); ctx.moveTo(0, -45); ctx.lineTo(2, -40); ctx.lineTo(-2, -40); ctx.closePath(); ctx.fill();
  const bGrad = ctx.createLinearGradient(0, -39, dir * 20, -29);
  bGrad.addColorStop(0, color);
  bGrad.addColorStop(1, 'rgba(18,16,14,0.88)');
  ctx.globalAlpha = 0.88;
  ctx.fillStyle = bGrad;
  ctx.beginPath();
  ctx.moveTo(0, -39);
  ctx.quadraticCurveTo(dir * 9, -39 + wave * 2.2, dir * 20, -36 - wave * 1.8);
  ctx.lineTo(dir * 14, -33 + wave * 1.0);
  ctx.lineTo(dir * 20, -30 + wave * 1.8);
  ctx.quadraticCurveTo(dir * 9, -29 + wave * 1.6, 0, -30);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = '#d9b56c';
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.restore();
}

function drawSpriteSoldier(ctx, img, x, y, color, dir, phase, role, scale = 1, state = 'idle', hitFlash = 0) {
  const isAttack = state === 'attack' || state === 'ult' || state === 'duel';
  const isGuard = state === 'guard';
  const isRout = state === 'rout';
  const bob = isRout ? Math.sin(phase * 2.2) * 1.6 : Math.sin(phase) * (role === 'cavalry' ? 2.6 : 1.2);
  const breath = 1 + Math.sin(phase) * 0.018;
  const tilt = isAttack ? dir * 0.11 : isGuard ? -dir * 0.06 : isRout ? -dir * 0.14 : 0;
  const drawH = (role === 'siege' ? 68 : role === 'cavalry' ? 62 : 52) * scale;
  const drawW = drawH;

  ctx.save();
  ctx.translate(x, y);
  drawShadow(ctx, 13 * scale, 3.6 * scale, color);
  ctx.translate(0, bob);
  ctx.rotate(tilt);
  ctx.scale(dir * (1 / breath), breath);
  if (hitFlash > 0) ctx.filter = `brightness(${(1 + hitFlash * 2.4).toFixed(2)})`;
  ctx.drawImage(img, -drawW / 2, -drawH + 4, drawW, drawH);
  ctx.filter = 'none';
  ctx.restore();
}

function drawProceduralSoldier(ctx, x, y, color, dir, phase, role, state = 'idle', hitFlash = 0) {
  const isAttack = state === 'attack' || state === 'ult' || state === 'duel';
  const isGuard = state === 'guard';
  const isRout = state === 'rout';
  const bob = Math.sin(phase) * (role === 'cavalry' ? 2.6 : 1.1);
  ctx.save();
  ctx.translate(x, y);
  drawShadow(ctx, role === 'cavalry' ? 12 : 6, 2.8, isGuard ? '#8cc9ff' : null);
  ctx.translate(0, bob);
  if (isAttack) ctx.rotate(dir * 0.09);
  if (isRout) ctx.rotate(-dir * 0.12);

  const flash = hitFlash > 0.05 ? '#ffe8d8' : null;
  if (role === 'cavalry') {
    const blackHorse = fxAction.equippedWeapon === 'wp_steed' && dir > 0;
    ctx.fillStyle = flash || (blackHorse ? '#100d12' : '#1d1614');
    ctx.beginPath(); ctx.ellipse(0, -8, 10, 5.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(dir * 7, -10); ctx.lineTo(dir * 12, -19); ctx.lineTo(dir * 16, -16);
    ctx.lineTo(dir * 11, -7); ctx.closePath(); ctx.fill();
    const leg = Math.sin(phase * (isAttack ? 3.2 : 2)) * 3.8;
    ctx.strokeStyle = blackHorse ? '#0d0a0f' : '#1a1312'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -4); ctx.lineTo(-8 - leg, 2);
    ctx.moveTo(5, -4); ctx.lineTo(8 + leg, 2);
    ctx.stroke();
    ctx.fillStyle = color; ctx.fillRect(-6, -11, 11, 5);
    ctx.fillStyle = flash || '#2a2220'; ctx.fillRect(-3, -22, 6, 11);
    ctx.fillStyle = blackHorse ? '#c83e3b' : color;
    ctx.beginPath(); ctx.moveTo(-3, -21); ctx.quadraticCurveTo(dir * -12, -18, dir * -11, -10); ctx.lineTo(-2, -14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9c49d'; ctx.beginPath(); ctx.arc(0, -25, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = blackHorse ? '#d8b464' : '#555b66'; ctx.beginPath(); ctx.arc(0, -26.5, 3.2, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#d4c9b8'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(dir * -4, -15); ctx.lineTo(dir * (isAttack ? 32 : 26), isAttack ? -20 : -24); ctx.stroke();
    ctx.fillStyle = '#eef4ff';
    ctx.beginPath(); ctx.moveTo(dir * (isAttack ? 35 : 29), isAttack ? -21 : -25); ctx.lineTo(dir * 23, -21); ctx.lineTo(dir * 23, -26); ctx.closePath(); ctx.fill();
  } else if (role === 'archer') {
    ctx.fillStyle = flash || '#221c1a'; ctx.fillRect(-2.5, -13, 5, 11);
    ctx.fillStyle = color; ctx.fillRect(-3.2, -14, 6.4, 6);
    ctx.fillStyle = '#d9c49d'; ctx.beginPath(); ctx.arc(0, -17, 2.7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b98952'; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.arc(dir * 4, -13, 7, dir > 0 ? -1.1 : Math.PI - 1.1, dir > 0 ? 1.1 : Math.PI + 1.1); ctx.stroke();
    ctx.strokeStyle = '#e7ddc8'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(dir * 6.5, -19.5); ctx.lineTo(dir * 6.5, -6.5); ctx.stroke();
  } else if (role === 'siege') {
    drawShadow(ctx, 20, 4);
    const isGreek = fxAction.equippedWeapon === 'wp_greekfire' && dir > 0;
    ctx.fillStyle = flash || (isGreek ? '#4f462d' : '#4f3524');
    ctx.strokeStyle = isGreek ? '#c9a356' : '#2b1b12'; ctx.lineWidth = 1.5;
    ctx.fillRect(-16, -20, 32, 16); ctx.strokeRect(-16, -20, 32, 16);
    ctx.fillStyle = isGreek ? '#2d3b32' : '#332319';
    ctx.beginPath(); ctx.moveTo(-18, -20); ctx.lineTo(0, -34); ctx.lineTo(18, -20); ctx.closePath(); ctx.fill();
    const swing = isAttack ? Math.sin(phase * 2.2) * 0.65 : Math.sin(phase * 0.7) * 0.22;
    ctx.save(); ctx.translate(0, -24); ctx.rotate(dir * (-0.5 + swing));
    ctx.strokeStyle = isGreek ? '#b89444' : '#8b6340'; ctx.lineWidth = isGreek ? 4 : 3;
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(18, -14); ctx.stroke();
    ctx.fillStyle = isGreek ? '#3df5a4' : '#ff9852';
    ctx.beginPath(); ctx.arc(19, -15, isGreek ? 4.2 : 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#2d1e15'; ctx.strokeStyle = '#a0784d'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(-11, -1, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(11, -1, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color; ctx.fillRect(-12, -16, 24, 5);
  } else {
    ctx.fillStyle = flash || '#241e1d'; ctx.fillRect(-2.6, -13, 5.2, 11);
    ctx.fillStyle = '#535a66'; ctx.beginPath(); ctx.arc(0, -17.5, 3, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#d9c49d'; ctx.beginPath(); ctx.arc(0, -16.5, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d6cebe'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(dir * -2, -5); ctx.lineTo(dir * (isAttack ? 16 : isGuard ? 10 : 6), isGuard ? -22 : -32); ctx.stroke();
    ctx.fillStyle = '#f2f7ff';
    ctx.beginPath(); ctx.moveTo(dir * (isAttack ? 18 : 6.5), isGuard ? -24 : -35); ctx.lineTo(dir * (isAttack ? 13 : 4.5), isGuard ? -19 : -30); ctx.lineTo(dir * (isAttack ? 19 : 8), isGuard ? -19 : -30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = color; ctx.strokeStyle = isGuard ? '#8cc9ff' : '#f0d79a'; ctx.lineWidth = isGuard ? 1.8 : 1;
    ctx.beginPath(); ctx.roundRect(dir * 2 - 4, -14, 8, 10, 3); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawUnitRegiment(ctx, x, y, color, nationId, ratio, morale, isAlly, role, label, time, scaleFactor, state, hitFlash) {
  const dir = isAlly ? 1 : -1;
  const wave = Math.sin(time * 4.2 + x * 0.03);
  const fallen = ratio < 0.30 || morale <= 30;
  const effState = fallen && state === 'idle' ? 'rout' : state;
  const sprite = getUnitSprite(nationId, role, isAlly);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scaleFactor, scaleFactor);
  if (role === 'siege') {
    if (sprite) drawSpriteSoldier(ctx, sprite, 0, 0, color, dir, time * 3.8, 'siege', 1.18, effState, hitFlash);
    else drawProceduralSoldier(ctx, 0, 0, color, dir, time * 4.2, 'siege', effState, hitFlash);
    drawBanner(ctx, -dir * 26, -6, color, dir, wave, fallen);
  } else {
    const count = sprite
      ? (role === 'cavalry' ? Math.max(2, Math.round(ratio * 3)) : Math.max(2, Math.round(ratio * 3)))
      : (role === 'cavalry' ? Math.max(2, Math.round(ratio * 4)) : Math.max(3, Math.round(ratio * 6)));
    const spacingX = sprite ? (role === 'cavalry' ? 28 : 22) : (role === 'cavalry' ? 19 : 11.5);
    for (let i = 0; i < count; i++) {
      const row = i % 2;
      const col = Math.floor(i / 2);
      const sx = -dir * col * spacingX + (row === 1 ? dir * 8 : -dir * 4);
      const sy = row === 0 ? -7 : 6;
      const depthSc = row === 0 ? 0.90 : 1.02;
      const phase = time * (role === 'cavalry' ? 9.5 : 5.2) + i * 0.9;
      if (sprite) drawSpriteSoldier(ctx, sprite, sx, sy, color, dir, phase, role, depthSc, effState, hitFlash);
      else drawProceduralSoldier(ctx, sx, sy, color, dir, phase, role, effState, hitFlash);
    }
    drawBanner(ctx, -dir * (sprite ? 28 : 18), -8, color, dir, wave, fallen);
  }
  ctx.restore();

  // Minimal museum-style nameplate
  ctx.save();
  const compact = scaleFactor < 0.95;
  ctx.font = `600 ${compact ? 9.5 : 10.5}px Pretendard, sans-serif`;
  ctx.textAlign = 'center';
  const pw = compact ? 40 : 50;
  ctx.fillStyle = 'rgba(8,9,13,0.72)';
  ctx.beginPath(); ctx.roundRect(x - pw / 2, y + (compact ? 11 : 14), pw, compact ? 14 : 16, 3); ctx.fill();
  ctx.strokeStyle = fallen ? 'rgba(255,107,107,0.55)' : 'rgba(226,189,109,0.34)';
  ctx.lineWidth = 0.75; ctx.stroke();
  ctx.fillStyle = fallen ? '#ffb3b3' : '#ede1c8';
  ctx.fillText(label, x, y + (compact ? 21 : 25.5));
  ctx.restore();
}

function drawFrame(c, dt) {
  const ctx = c.getContext('2d');
  const w = c.width;
  const h = c.height;

  // Hitstop freeze frame (still shakes camera slightly!)
  if (fxAction.hitstop > 0) {
    fxAction.hitstop = Math.max(0, fxAction.hitstop - dt);
    dt *= 0.08;
  }
  fxAction.time += dt;
  if (fxAction.foeHitFlash > 0) fxAction.foeHitFlash = Math.max(0, fxAction.foeHitFlash - dt * 1.4);
  if (fxAction.allyHitFlash > 0) fxAction.allyHitFlash = Math.max(0, fxAction.allyHitFlash - dt * 1.4);

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // Subtle horizon mist & edge vignette to unify painted sprites with battlefield plate
  const mistY = h * 0.60;
  const mistGrad = ctx.createLinearGradient(0, mistY - 56, 0, h);
  mistGrad.addColorStop(0, 'rgba(18,16,14,0)');
  mistGrad.addColorStop(0.45, 'rgba(32,26,20,0.20)');
  mistGrad.addColorStop(1, 'rgba(6,7,10,0.48)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, mistY - 56, w, h - (mistY - 56));

  // Camera shake on heavy clashes
  if (fxAction.shake > 0.2) {
    const sx = Math.sin(fxAction.time * 75 + fxAction.shakeSeed) * fxAction.shake;
    const sy = Math.cos(fxAction.time * 61 + fxAction.shakeSeed) * fxAction.shake * 0.65;
    ctx.translate(sx, sy);
    fxAction.shake *= Math.pow(0.015, dt);
  } else {
    fxAction.shake = 0;
  }

  // Lingering battlefield decals (arrows & rubble left behind!)
  for (const dc of fxDecals) {
    ctx.save();
    ctx.globalAlpha = 0.50;
    if (dc.kind === 'arrow') {
      ctx.translate(dc.x, dc.y);
      ctx.rotate(dc.ang);
      ctx.strokeStyle = '#c8b082'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(2, 0); ctx.stroke();
    } else {
      ctx.fillStyle = '#6c6257';
      ctx.fillRect(dc.x, dc.y, dc.r, dc.r * 0.7);
    }
    ctx.restore();
  }

  // Terrain-matched soft radial-gradient ground haze
  fxDust = fxDust.filter((d) => d.life > 0);
  for (const d of fxDust) {
    const ratio = d.life / d.maxLife;
    const rad = d.r * (1.45 - ratio * 0.45);
    const a = ratio * 0.22;
    const g = ctx.createRadialGradient(d.x, d.y, rad * 0.1, d.x, d.y, rad);
    g.addColorStop(0, `rgba(${d.rgb || '182,154,118'},${a.toFixed(3)})`);
    g.addColorStop(1, `rgba(${d.rgb || '182,154,118'},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(d.x, d.y, rad, 0, Math.PI * 2); ctx.fill();
    d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt;
  }

  // 3-lane tactical ground guide lines (subtle cartographic bands — field & siege!)
  if (h >= 500 && w >= 860 && Array.isArray(fxAction.lanes) && fxAction.lanes.length === 3) {
    const laneTop = h * 0.25;
    const laneBot = h * 0.63;
    const laneH = (laneBot - laneTop) / 3;
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const ln = fxAction.lanes[i];
      const ly = laneTop + i * laneH;
      if (ln.flanked) {
        ctx.fillStyle = 'rgba(242,184,75,0.08)';
        ctx.fillRect(w * 0.19, ly, w * 0.62, laneH);
      } else if (ln.broken === 'foe') {
        ctx.fillStyle = 'rgba(94,201,167,0.06)';
        ctx.fillRect(w * 0.19, ly, w * 0.62, laneH);
      } else if (ln.broken === 'ally') {
        ctx.fillStyle = 'rgba(240,100,100,0.07)';
        ctx.fillRect(w * 0.19, ly, w * 0.62, laneH);
      }
      if (i > 0) {
        ctx.strokeStyle = 'rgba(226,189,109,0.14)';
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 8]);
        ctx.beginPath(); ctx.moveTo(w * 0.19, ly); ctx.lineTo(w * 0.81, ly); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  // Regiment formations — real 3-lane sprites matching lane unit composition!
  const norm = fxAction.maxTimer > 0 ? fxAction.timer / fxAction.maxTimer : 0;
  const progress = fxAction.timer > 0 ? Math.sin(norm * Math.PI) : 0;
  const foeRecoil = fxAction.foeHitFlash > 0 ? fxAction.foeHitFlash * 18 : 0;
  const allyRecoil = fxAction.allyHitFlash > 0 ? -fxAction.allyHitFlash * 16 : 0;
  const chargeShift = (fxAction.cmd === '돌격' || fxAction.cmd === '필살기') ? progress * w * 0.12 : 0;
  const flankArcY = fxAction.cmd === '우회' ? -progress * 24 : 0;
  const flankShiftX = fxAction.cmd === '우회' ? progress * w * 0.14 : 0;
  const siegeShift = fxAction.cmd === '공성' ? progress * w * 0.06 : 0;
  const allyState = fxAction.timer > 0 ? fxAction.state : 'idle';
  const foeState = fxAction.foeHitFlash > 0.06 ? 'recoil' : 'idle';
  const isField = fxAction.mode === 'field';

  if (h >= 560 && w >= 860 && Array.isArray(fxAction.lanes) && fxAction.lanes.length === 3) {
    const laneTop = h * 0.34;
    const laneStep = h * 0.11;
    const leftSafe = Math.max(0.28, 268 / w);
    const rightSafe = 1 - leftSafe;
    fxAction.lanes.forEach((ln, idx) => {
      const ly = laneTop + idx * laneStep;
      const sc = 0.68 + idx * 0.07;
      const aRole = (ln.ally.siege > 0 && idx === 1 && !isField) ? 'siege'
        : ln.ally.cav >= ln.ally.inf && ln.ally.cav >= ln.ally.arc ? 'cavalry'
        : ln.ally.arc > ln.ally.inf ? 'archer' : 'infantry';
      const fRole = ln.foe.cav >= ln.foe.inf && ln.foe.cav >= ln.foe.arc ? 'cavalry'
        : ln.foe.arc > ln.foe.inf ? 'archer' : 'infantry';
      const aTot = (ln.ally.inf || 0) + (ln.ally.cav || 0) + (ln.ally.arc || 0) + (ln.ally.siege || 0);
      const fTot = (ln.foe.inf || 0) + (ln.foe.cav || 0) + (ln.foe.arc || 0) + (ln.foe.siege || 0);
      const ax = w * (aRole === 'archer' ? leftSafe : aRole === 'siege' ? leftSafe + 0.05 : leftSafe + 0.07) + (ln.order === 'advance' ? chargeShift * 0.45 : ln.order === 'flank' ? flankShiftX * 0.35 : siegeShift * 0.25) + allyRecoil;
      const fx = w * (fRole === 'archer' ? rightSafe : rightSafe - 0.07) - (ln.order === 'advance' ? chargeShift * 0.2 : 0) + foeRecoil;
      if (aTot > 0) drawUnitRegiment(ctx, ax, ly + (ln.order === 'flank' ? flankArcY * 0.45 : 0), fxAction.allyColor, fxAction.allyNationId, Math.max(0.25, Math.min(1, aTot / 1200)), fxAction.allyMorale, true, aRole, `${ln.label}`, fxAction.time + idx * 0.45, sc, allyState, fxAction.allyHitFlash);
      if (aRole !== 'archer' && ln.ally.arc > 60) {
        drawUnitRegiment(ctx, w * (leftSafe - 0.01) + allyRecoil, ly, fxAction.allyColor, fxAction.allyNationId, Math.min(1, ln.ally.arc / 500), fxAction.allyMorale, true, 'archer', '궁병', fxAction.time + idx * 0.8, sc * 0.78, fxAction.cmd === '화살' ? allyState : 'idle', fxAction.allyHitFlash * 0.4);
      }
      if (fTot > 0) drawUnitRegiment(ctx, fx, ly, fxAction.foeColor, fxAction.foeNationId, Math.max(0.25, Math.min(1, fTot / 1200)), fxAction.foeMorale, false, fRole, `적 ${ln.label}`, fxAction.time + idx * 0.7, sc, foeState, fxAction.foeHitFlash);
      if (ln.flanked && fTot > 0) {
        ctx.save();
        ctx.font = '800 13px sans-serif';
        ctx.fillStyle = `rgba(242,197,94,${(0.55 + Math.sin(fxAction.time * 6) * 0.25).toFixed(2)})`;
        ctx.textAlign = 'center';
        ctx.fillText('포위 »', (ax + fx) * 0.5, ly - 16);
        ctx.restore();
      }
      if (fxAction.timer > 0.12 && (ln.lastFoeLoss > 0 || ln.lastAllyLoss > 0)) {
        const rise = (1 - norm) * 14;
        ctx.save();
        ctx.globalAlpha = Math.min(1, fxAction.timer * 2.2);
        ctx.font = '700 11px sans-serif';
        ctx.textAlign = 'center';
        if (ln.lastFoeLoss > 0) {
          ctx.fillStyle = '#79e6c4';
          ctx.fillText(`−${ln.lastFoeLoss}`, fx, ly - 22 - rise);
        }
        if (ln.lastAllyLoss > 0) {
          ctx.fillStyle = '#ff98a0';
          ctx.fillText(`−${ln.lastAllyLoss}`, ax, ly - 22 - rise);
        }
        ctx.restore();
      }
    });
  } else if (w >= 640 && h >= 410) {
    // Place regiments below side army-col cards and flanking the central fortress
    const baseY = h * 0.62;
    const sc = 0.62;
    const safeL = Math.max(0.16, Math.min(0.28, 250 / w));
    drawUnitRegiment(ctx, w * safeL + allyRecoil, baseY, fxAction.allyColor, fxAction.allyNationId, fxAction.allyRatio, fxAction.allyMorale, true, 'archer', '궁병', fxAction.time, sc * 0.92, fxAction.cmd === '화살' ? allyState : 'idle', fxAction.allyHitFlash);
    drawUnitRegiment(ctx, w * (safeL + 0.085) + flankShiftX * 0.3 + allyRecoil, baseY + 4, fxAction.allyColor, fxAction.allyNationId, fxAction.allyRatio, fxAction.allyMorale, true, 'cavalry', '기병', fxAction.time, sc, (fxAction.cmd === '우회' || fxAction.cmd === '돌격') ? allyState : 'idle', fxAction.allyHitFlash);
    drawUnitRegiment(ctx, w * (safeL + 0.16) + chargeShift * 0.3 + allyRecoil, baseY + 6, fxAction.allyColor, fxAction.allyNationId, fxAction.allyRatio, fxAction.allyMorale, true, 'infantry', '보병', fxAction.time, sc, allyState, fxAction.allyHitFlash);

    drawUnitRegiment(ctx, w * (1 - safeL - 0.16) - chargeShift * 0.15 + foeRecoil * 0.45, baseY + 6, fxAction.foeColor, fxAction.foeNationId, fxAction.foeRatio, fxAction.foeMorale, false, 'infantry', '적보', fxAction.time + 0.8, sc, foeState, fxAction.foeHitFlash);
    drawUnitRegiment(ctx, w * (1 - safeL - 0.085) + foeRecoil * 0.35, baseY + 4, fxAction.foeColor, fxAction.foeNationId, fxAction.foeRatio, fxAction.foeMorale, false, 'cavalry', '적기', fxAction.time + 0.4, sc, 'idle', fxAction.foeHitFlash * 0.4);
    drawUnitRegiment(ctx, w * (1 - safeL), baseY, fxAction.foeColor, fxAction.foeNationId, fxAction.foeRatio, fxAction.foeMorale, false, 'archer', '적궁', fxAction.time + 1.3, sc * 0.92, 'idle', fxAction.foeHitFlash * 0.5);
  } else if (w >= 560 && h >= 215 && h < 410) {
    // Compact mobile landscape (667x375, 747x365, 844x320, 844x390): flank fortress cleanly inside open gap!
    const baseY = h * 0.57;
    const sc = 0.48;
    const ax1 = w * 0.31 + allyRecoil;
    const ax2 = w * 0.375 + chargeShift * 0.25 + allyRecoil;
    const fx1 = w * 0.625 - chargeShift * 0.12 + foeRecoil * 0.4;
    const fx2 = w * 0.69 + foeRecoil * 0.3;
    if (w >= 720) {
      drawUnitRegiment(ctx, ax1, baseY, fxAction.allyColor, fxAction.allyNationId, fxAction.allyRatio, fxAction.allyMorale, true, 'archer', '궁', fxAction.time, sc, fxAction.cmd === '화살' ? allyState : 'idle', fxAction.allyHitFlash);
      drawUnitRegiment(ctx, fx2, baseY, fxAction.foeColor, fxAction.foeNationId, fxAction.foeRatio, fxAction.foeMorale, false, 'archer', '적', fxAction.time + 1.1, sc, 'idle', fxAction.foeHitFlash * 0.5);
    }
    drawUnitRegiment(ctx, ax2, baseY + 4, fxAction.allyColor, fxAction.allyNationId, fxAction.allyRatio, fxAction.allyMorale, true, 'infantry', '아군', fxAction.time, sc, allyState, fxAction.allyHitFlash);
    drawUnitRegiment(ctx, fx1, baseY + 4, fxAction.foeColor, fxAction.foeNationId, fxAction.foeRatio, fxAction.foeMorale, false, 'infantry', '적군', fxAction.time + 0.8, sc, foeState, fxAction.foeHitFlash);
  } else if (w < 600 && w >= 260 && h >= 260) {
    const baseY = h * 0.47;
    const sc = 0.52;
    drawUnitRegiment(ctx, w * 0.11 + allyRecoil, baseY + 6, fxAction.allyColor, fxAction.allyNationId, fxAction.allyRatio, fxAction.allyMorale, true, 'archer', '궁병', fxAction.time, sc, fxAction.cmd === '화살' ? allyState : 'idle', fxAction.allyHitFlash);
    drawUnitRegiment(ctx, w * 0.23 + chargeShift * 0.3, baseY + 10, fxAction.allyColor, fxAction.allyNationId, fxAction.allyRatio, fxAction.allyMorale, true, 'infantry', '아군', fxAction.time, sc, allyState, fxAction.allyHitFlash);
    drawUnitRegiment(ctx, w * 0.77 + foeRecoil * 0.4, baseY + 10, fxAction.foeColor, fxAction.foeNationId, fxAction.foeRatio, fxAction.foeMorale, false, 'infantry', '적군', fxAction.time + 0.8, sc, foeState, fxAction.foeHitFlash);
    drawUnitRegiment(ctx, w * 0.89, baseY + 6, fxAction.foeColor, fxAction.foeNationId, fxAction.foeRatio, fxAction.foeMorale, false, 'archer', '적궁', fxAction.time + 1.3, sc, 'idle', fxAction.foeHitFlash * 0.5);
  }

  // Shockwave rings
  fxRings = fxRings.filter((r) => r.life > 0);
  for (const rg of fxRings) {
    const p = 1 - rg.life / rg.maxLife;
    const radius = rg.r + (rg.maxR - rg.r) * p;
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.62;
    ctx.strokeStyle = rg.color;
    ctx.lineWidth = Math.max(1, 4 * (1 - p));
    ctx.beginPath();
    ctx.ellipse(rg.x, rg.y, radius, radius * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    rg.life -= dt;
  }

  // Sword/Lance slashes (two-pass glow, zero shadowBlur for smooth mobile FPS)
  fxSlashes = fxSlashes.filter((s) => s.life > 0);
  for (const s of fxSlashes) {
    const a = s.life / s.maxLife;
    ctx.save();
    ctx.translate(s.x, s.y); ctx.rotate(s.ang);
    ctx.strokeStyle = s.color;
    ctx.lineCap = 'round';
    ctx.globalAlpha = a * 0.24;
    ctx.lineWidth = 12 * a + 3;
    ctx.beginPath(); ctx.moveTo(-s.len / 2, 0); ctx.quadraticCurveTo(0, -18 * (1 - a + 0.3), s.len / 2, 0); ctx.stroke();
    ctx.globalAlpha = a * 0.92;
    ctx.lineWidth = 4 * a + 1.2;
    ctx.beginPath(); ctx.moveTo(-s.len / 2, 0); ctx.quadraticCurveTo(0, -18 * (1 - a + 0.3), s.len / 2, 0); ctx.stroke();
    ctx.restore();
    s.life -= dt;
  }

  // Projectiles, flames, sparks, rubble (sleek tapered arrows with staggered release)
  fxParticles = fxParticles.filter((p) => p.life > 0);
  for (const p of fxParticles) {
    if (p.delay && p.delay > 0) { p.delay -= dt; continue; }
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'arrow') {
      ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx));
      const trail = ctx.createLinearGradient(-p.len * 1.9, 0, 2, 0);
      trail.addColorStop(0, 'rgba(255,244,210,0)');
      trail.addColorStop(1, p.color);
      ctx.strokeStyle = trail; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-p.len * 1.9, 0); ctx.lineTo(0, 0); ctx.stroke();
      ctx.strokeStyle = '#3a2d20'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-p.len, 0); ctx.lineTo(2, 0); ctx.stroke();
      ctx.fillStyle = '#efe5d0';
      ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(0, -1.7); ctx.lineTo(0, 1.7); ctx.closePath(); ctx.fill();
    } else if (p.kind === 'flame') {
      const r = (p.r * (0.75 + (1 - alpha) * 0.9) + 4) * 1.45;
      const g = ctx.createRadialGradient(p.x, p.y, r * 0.08, p.x, p.y, r);
      g.addColorStop(0, '#fff4cc');
      g.addColorStop(0.28, p.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * 0.42;
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    } else if (p.kind === 'rubble') {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
    } else {
      const r = p.r * alpha + 0.8;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha * 0.26;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = alpha * 0.92;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt;
    if (p.life <= 0 && p.decal && p.y > h * 0.62 && p.y < h * 0.88 && fxDecals.length < 28) {
      fxDecals.push({ kind: p.kind, x: Math.max(20, Math.min(w - 20, p.x)), y: p.y, ang: p.kind === 'arrow' ? 0.55 + Math.random() * 0.45 : 0, r: p.r || 3 });
    }
  }

  ctx.restore();
  if (fxAction.timer > 0) fxAction.timer = Math.max(0, fxAction.timer - dt);
}

function startFxLoop() {
  lastFrameTs = performance.now();
  const tick = (now) => {
    const c = ensureCanvas();
    if (!c) { fxRaf = null; return; }
    if (document.hidden) { lastFrameTs = now; fxRaf = requestAnimationFrame(tick); return; }
    const isIdle = fxAction.timer <= 0 && fxParticles.length === 0 && fxSlashes.length === 0 && fxRings.length === 0 && fxAction.foeHitFlash <= 0.01 && fxAction.allyHitFlash <= 0.01;
    const isMob = typeof window !== 'undefined' && window.innerWidth <= 820;
    if (isMob && isIdle && now - lastFrameTs < 32) { fxRaf = requestAnimationFrame(tick); return; }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000));
    lastFrameTs = now;
    drawFrame(c, dt);
    fxRaf = requestAnimationFrame(tick);
  };
  fxRaf = requestAnimationFrame(tick);
}

export function stopBattleFx() {
  if (fxRaf) { cancelAnimationFrame(fxRaf); fxRaf = null; }
  fxParticles = []; fxSlashes = []; fxRings = []; fxDust = []; fxAction.timer = 0;
}
