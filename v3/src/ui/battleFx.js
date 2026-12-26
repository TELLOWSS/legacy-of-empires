// 제국의 혈통 V3.8 — 리얼 중세 군단 실루엣(보병·기병·궁병·공성탑) + 깃발 물리 + 60fps 전술 VFX 엔진

let fxRaf = null;
let fxParticles = [];
let fxSlashes = [];
let fxDust = [];
let fxAction = {
  cmd: null, timer: 0, maxTimer: 32, tick: 0,
  allyColor: '#5ec9a7', foeColor: '#f07160',
  allyRatio: 1, foeRatio: 1, wallRatio: 1, isUlt: false,
};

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
  if (c && !fxRaf) startFxLoop();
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
  fxAction.maxTimer = cmd === '필살기' ? 48 : 34;
  fxAction.timer = fxAction.maxTimer;
  fxAction.isUlt = cmd === '필살기';

  const w = c.width || 900;
  const h = c.height || 460;
  const cy = h * 0.54;
  const cx = w * 0.5;
  const isGreen = !!opts.greekFire;
  const speed = opts.speed === 2 ? 1.4 : 1;

  // 발밑 전장 흙먼지 발생
  for (let i = 0; i < 16; i++) {
    fxDust.push({
      x: w * (cmd === '우회' ? 0.16 + Math.random() * 0.25 : 0.25 + Math.random() * 0.5),
      y: h * (0.64 + Math.random() * 0.08),
      vx: (Math.random() - 0.5) * 1.8, vy: -0.3 - Math.random() * 0.7,
      r: 10 + Math.random() * 14, life: 44 + Math.random() * 24, maxLife: 68,
    });
  }

  if (cmd === '화살') {
    for (let i = 0; i < 48; i++) {
      fxParticles.push({
        kind: 'arrow', x: w * (0.20 + Math.random() * 0.16), y: h * (0.31 + Math.random() * 0.10),
        vx: (8.5 + Math.random() * 5.2) * speed, vy: (-3.9 - Math.random() * 2.0) * speed,
        g: 0.15 * speed, life: 42 + Math.random() * 22, maxLife: 64,
        color: i % 3 === 0 ? '#f6e0a2' : '#ff9f6e', len: 18 + Math.random() * 11,
      });
    }
  } else if (cmd === '돌격' || cmd === '우회') {
    for (let i = 0; i < 3; i++) {
      fxSlashes.push({
        x: cx + (Math.random() - 0.5) * 150, y: cy + (Math.random() - 0.5) * 90,
        ang: (cmd === '우회' ? -0.58 : 0.42) + (Math.random() - 0.5) * 0.35,
        len: 145 + Math.random() * 80, life: 26, maxLife: 26,
        color: cmd === '우회' ? '#f2c15b' : '#ff7b7b',
      });
    }
    for (let i = 0; i < 34; i++) {
      fxParticles.push({
        kind: 'spark', x: cx - 35 + Math.random() * 105, y: cy + (Math.random() - 0.5) * 80,
        vx: (2.2 + Math.random() * 7.2) * speed, vy: (Math.random() - 0.5) * 6 * speed,
        g: 0.12, life: 28 + Math.random() * 20, maxLife: 48,
        r: 2 + Math.random() * 3.2, color: cmd === '우회' ? '#ffe088' : '#ff9482',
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
        vx: (target ? (Math.random() - 0.5) * 6.4 : 6.2 + Math.random() * 4.2) * speed,
        vy: (target ? -2.8 - Math.random() * 4.6 : -4.4 - Math.random() * 2) * speed,
        g: target ? -0.05 : 0.13,
        life: 36 + Math.random() * 34, maxLife: 70,
        r: isGreen ? 4.5 + Math.random() * 9.5 : 4 + Math.random() * 8.5,
        color: isGreen
          ? (i % 3 === 0 ? '#b2ffe0' : i % 2 === 0 ? '#3df5a4' : '#0fc77e')
          : (cmd === '필살기' && i % 3 === 0 ? '#fff0a6' : i % 2 === 0 ? '#ff7c3a' : '#e03e36'),
      });
    }
    if (cmd === '필살기') {
      fxSlashes.push({ x: cx, y: cy, ang: -0.32, len: w * 0.68, life: 32, maxLife: 32, color: isGreen ? '#3df5a4' : '#f0d79a' });
    }
    for (let i = 0; i < 22; i++) {
      fxParticles.push({
        kind: 'rubble', x: cx + (Math.random() - 0.5) * 130, y: cy + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 9, vy: -3.5 - Math.random() * 5.5,
        g: 0.28, life: 42 + Math.random() * 24, maxLife: 66,
        r: 3 + Math.random() * 4.5, color: '#9c8f7d',
      });
    }
  } else if (cmd === '일기토') {
    fxSlashes.push({ x: cx, y: cy, ang: -0.75, len: 260, life: 28, maxLife: 28, color: '#fff3c4' });
    fxSlashes.push({ x: cx, y: cy, ang: 0.75, len: 260, life: 28, maxLife: 28, color: opts.duelWon ? '#5ec9a7' : '#ff6a6a' });
    for (let i = 0; i < 58; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 9;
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

// ---------- 정밀 중세 병종 실루엣 렌더러 (도형 점 완전 폐기!) ----------

function drawShadow(ctx, rx, ry) {
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(0, 2, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}

function drawBanner(ctx, x, y, color, dir, wave, fallen) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(fallen ? dir * -0.45 : dir * 0.06);
  ctx.strokeStyle = '#d9b56c';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -44); ctx.stroke();
  ctx.fillStyle = '#f2d99a';
  ctx.beginPath(); ctx.arc(0, -46, 2.5, 0, Math.PI * 2); ctx.fill();
  // 펄럭이는 제비꼬리 군기
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -43);
  ctx.quadraticCurveTo(dir * 13, -43 + wave * 3.2, dir * 27, -39 - wave * 2.5);
  ctx.lineTo(dir * 20, -33 + wave * 1.5);
  ctx.lineTo(dir * 28, -28 + wave * 2.6);
  ctx.quadraticCurveTo(dir * 13, -27 + wave * 2.2, 0, -29);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(246,226,174,0.65)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawSoldier(ctx, x, y, color, dir, phase, role) {
  const bob = Math.sin(phase) * (role === 'cavalry' ? 2.6 : 1.1);
  ctx.save();
  ctx.translate(x, y);
  drawShadow(ctx, role === 'cavalry' ? 12 : 6, 2.8);
  ctx.translate(0, bob);

  if (role === 'cavalry') {
    // 군마 + 철갑 기수 실루엣
    ctx.fillStyle = '#1d1614';
    ctx.beginPath(); ctx.ellipse(0, -8, 10, 5.2, 0, 0, Math.PI * 2); ctx.fill();
    // 말 목·머리
    ctx.beginPath();
    ctx.moveTo(dir * 7, -10); ctx.lineTo(dir * 12, -19); ctx.lineTo(dir * 16, -16);
    ctx.lineTo(dir * 11, -7); ctx.closePath(); ctx.fill();
    // 달리는 말 다리
    const leg = Math.sin(phase * 2) * 3.5;
    ctx.strokeStyle = '#1a1312'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -4); ctx.lineTo(-8 - leg, 2);
    ctx.moveTo(5, -4); ctx.lineTo(8 + leg, 2);
    ctx.stroke();
    // 마갑 안장 덮개
    ctx.fillStyle = color;
    ctx.fillRect(-6, -11, 11, 5);
    // 기수 몸통·투구·망토
    ctx.fillStyle = '#2a2220'; ctx.fillRect(-3, -22, 6, 11);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(-3, -21); ctx.quadraticCurveTo(dir * -12, -18, dir * -11, -10); ctx.lineTo(-2, -14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9c49d'; ctx.beginPath(); ctx.arc(0, -25, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#555b66'; ctx.beginPath(); ctx.arc(0, -26.5, 3.2, Math.PI, 0); ctx.fill();
    // 장창
    ctx.strokeStyle = '#d4c9b8'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(dir * -4, -15); ctx.lineTo(dir * 26, -24); ctx.stroke();
    ctx.fillStyle = '#eef4ff';
    ctx.beginPath(); ctx.moveTo(dir * 29, -25); ctx.lineTo(dir * 23, -21); ctx.lineTo(dir * 23, -26); ctx.closePath(); ctx.fill();
  } else if (role === 'archer') {
    ctx.fillStyle = '#221c1a'; ctx.fillRect(-2.5, -13, 5, 11);
    ctx.fillStyle = color; ctx.fillRect(-3.2, -14, 6.4, 6);
    ctx.fillStyle = '#d9c49d'; ctx.beginPath(); ctx.arc(0, -17, 2.7, 0, Math.PI * 2); ctx.fill();
    // 활
    ctx.strokeStyle = '#b98952'; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.arc(dir * 4, -13, 7, dir > 0 ? -1.1 : Math.PI - 1.1, dir > 0 ? 1.1 : Math.PI + 1.1); ctx.stroke();
    ctx.strokeStyle = '#e7ddc8'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(dir * 6.5, -19.5); ctx.lineTo(dir * 6.5, -6.5); ctx.stroke();
  } else if (role === 'siege') {
    // 목조 충차 / 투석기(트레뷰셋)
    drawShadow(ctx, 20, 4);
    ctx.fillStyle = '#4f3524';
    ctx.strokeStyle = '#2b1b12'; ctx.lineWidth = 1.5;
    ctx.fillRect(-16, -20, 32, 16); ctx.strokeRect(-16, -20, 32, 16);
    ctx.fillStyle = '#332319';
    ctx.beginPath(); ctx.moveTo(-18, -20); ctx.lineTo(0, -34); ctx.lineTo(18, -20); ctx.closePath(); ctx.fill();
    // 투석 암
    const swing = Math.sin(phase * 0.7) * 0.25;
    ctx.save(); ctx.translate(0, -24); ctx.rotate(dir * (-0.5 + swing));
    ctx.strokeStyle = '#8b6340'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(18, -14); ctx.stroke();
    ctx.fillStyle = '#ff9852'; ctx.beginPath(); ctx.arc(19, -15, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 바퀴
    ctx.fillStyle = '#2d1e15'; ctx.strokeStyle = '#a0784d'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(-11, -1, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(11, -1, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 문장 깃발
    ctx.fillStyle = color; ctx.fillRect(-12, -16, 24, 5);
  } else {
    // 창병 + 방패
    ctx.fillStyle = '#241e1d'; ctx.fillRect(-2.6, -13, 5.2, 11);
    ctx.fillStyle = '#535a66'; ctx.beginPath(); ctx.arc(0, -17.5, 3, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#d9c49d'; ctx.beginPath(); ctx.arc(0, -16.5, 2.5, 0, Math.PI * 2); ctx.fill();
    // 장창
    ctx.strokeStyle = '#d6cebe'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(dir * -2, -5); ctx.lineTo(dir * 6, -32); ctx.stroke();
    ctx.fillStyle = '#f2f7ff';
    ctx.beginPath(); ctx.moveTo(dir * 6.5, -35); ctx.lineTo(dir * 4.5, -30); ctx.lineTo(dir * 8, -30); ctx.closePath(); ctx.fill();
    // 컬러 방패
    ctx.fillStyle = color; ctx.strokeStyle = '#f0d79a'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(dir * 2 - 4, -14, 8, 10, 3); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawUnitRegiment(ctx, x, y, color, ratio, isAlly, role, label, tick) {
  const dir = isAlly ? 1 : -1;
  const wave = Math.sin(tick * 0.1 + x * 0.03);
  const fallen = ratio < 0.35;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.24, 1.24);
  if (role === 'siege') {
    drawSoldier(ctx, 0, 0, color, dir, tick * 0.08, 'siege');
    drawBanner(ctx, -dir * 20, -4, color, dir, wave, fallen);
  } else {
    const count = role === 'cavalry' ? Math.max(2, Math.round(ratio * 4)) : Math.max(3, Math.round(ratio * 6));
    const spacingX = role === 'cavalry' ? 19 : 11.5;
    for (let i = 0; i < count; i++) {
      const row = i % 2;
      const col = Math.floor(i / 2);
      const sx = -dir * col * spacingX + (row === 1 ? dir * 6 : 0);
      const sy = row === 0 ? -4 : 6;
      drawSoldier(ctx, sx, sy, color, dir, tick * (role === 'cavalry' ? 0.18 : 0.1) + i * 0.7, role);
    }
    drawBanner(ctx, -dir * 18, -8, color, dir, wave, fallen);
  }
  ctx.restore();
  // 깔끔한 병종 네임플레이트 (스케일 고정으로 선명하게!)
  ctx.save();
  ctx.font = 'bold 10.5px Pretendard, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,12,18,0.88)';
  ctx.beginPath(); ctx.roundRect(x - 27, y + 15, 54, 17, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(226,189,109,0.52)'; ctx.lineWidth = 0.9; ctx.stroke();
  ctx.fillStyle = '#f8eed9';
  ctx.fillText(label, x, y + 27);
  ctx.restore();
}

function drawFrame(c) {
  const ctx = c.getContext('2d');
  const w = c.width;
  const h = c.height;
  ctx.clearRect(0, 0, w, h);
  fxAction.tick++;

  // 지면 대기 먼지
  fxDust = fxDust.filter((d) => d.life > 0);
  for (const d of fxDust) {
    const a = (d.life / d.maxLife) * 0.28;
    ctx.fillStyle = `rgba(182,154,118,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (1.2 - d.life / d.maxLife * 0.4), 0, Math.PI * 2); ctx.fill();
    d.x += d.vx; d.y += d.vy; d.life--;
  }

  // 리얼 중세 군단 진형 (데스크톱 & 넓은 화면!)
  if (h >= 340 && w >= 640) {
    const norm = fxAction.maxTimer > 0 ? fxAction.timer / fxAction.maxTimer : 0;
    const progress = fxAction.timer > 0 ? Math.sin(norm * Math.PI) : 0;
    const baseY = h * 0.69;
    const chargeShift = (fxAction.cmd === '돌격' || fxAction.cmd === '필살기') ? progress * w * 0.14 : 0;
    const flankArcY = fxAction.cmd === '우회' ? -progress * 26 : 0;
    const flankShiftX = fxAction.cmd === '우회' ? progress * w * 0.17 : 0;
    const siegeShift = fxAction.cmd === '공성' ? progress * w * 0.08 : 0;

    // 아군 (좌 → 우 진격)
    drawUnitRegiment(ctx, w * 0.08, baseY - 2, fxAction.allyColor, fxAction.allyRatio, true, 'archer', '궁병대', fxAction.tick);
    drawUnitRegiment(ctx, w * 0.18 + flankShiftX, baseY + flankArcY - 6, fxAction.allyColor, fxAction.allyRatio, true, 'cavalry', '기병단', fxAction.tick);
    drawUnitRegiment(ctx, w * 0.28 + chargeShift, baseY + 2, fxAction.allyColor, fxAction.allyRatio, true, 'infantry', '보병대', fxAction.tick);
    drawUnitRegiment(ctx, w * 0.37 + siegeShift, baseY + 2, '#e2bd6d', Math.max(0.3, fxAction.allyRatio), true, 'siege', '공성대', fxAction.tick);

    // 적군 (우 → 좌 대치)
    drawUnitRegiment(ctx, w * 0.63 - siegeShift * 0.2, baseY + 2, '#c98863', Math.max(0.3, fxAction.wallRatio), false, 'infantry', '수성대', fxAction.tick + 12);
    drawUnitRegiment(ctx, w * 0.72 - chargeShift * 0.28, baseY + 2, fxAction.foeColor, fxAction.foeRatio, false, 'infantry', '적 보병', fxAction.tick + 5);
    drawUnitRegiment(ctx, w * 0.82, baseY - 6, fxAction.foeColor, fxAction.foeRatio, false, 'cavalry', '적 기병', fxAction.tick + 9);
    drawUnitRegiment(ctx, w * 0.92, baseY - 2, fxAction.foeColor, fxAction.foeRatio, false, 'archer', '적 궁병', fxAction.tick + 3);
  }

  // 검격·돌격 섬광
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

  // 화살·불꽃·파편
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
    fxRaf = requestAnimationFrame(tick);
  };
  fxRaf = requestAnimationFrame(tick);
}

export function stopBattleFx() {
  if (fxRaf) { cancelAnimationFrame(fxRaf); fxRaf = null; }
  fxParticles = []; fxSlashes = []; fxDust = []; fxAction.timer = 0;
}
