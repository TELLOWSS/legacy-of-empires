// 제국의 혈통 V3.8 — 궁정·접견·밀회 시네마틱 60fps 분위기 파티클 엔진 (불씨·꽃잎·금가루·빗방울·눈송이)

let cineRaf = null;
let cinePts = [];
let cineKind = 'embers';

function seedParticles(w, h, kind) {
  const isMob = typeof window !== 'undefined' && window.innerWidth <= 820;
  const base = kind === 'rain' ? 42 : kind === 'snow' ? 32 : 26;
  const count = isMob ? Math.max(12, Math.round(base * 0.55)) : base;
  return Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: kind === 'rain' ? 1.2 : (kind === 'petals' ? 4 + Math.random() * 4 : 1.8 + Math.random() * 2.8),
    vx: kind === 'rain' ? -1.8 : (kind === 'petals' ? -0.6 - Math.random() * 0.7 : (Math.random() - 0.5) * 0.5),
    vy: kind === 'rain' ? 7 + Math.random() * 5 : (kind === 'embers' ? -0.6 - Math.random() * 0.9 : 0.45 + Math.random() * 0.8),
    a: 0.35 + Math.random() * 0.5,
    ang: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.05,
  }));
}

export function syncCineFx(kind = 'embers') {
  const c = document.getElementById('cine-fx-canvas');
  if (!c) { stopCineFx(); return; }
  if (cineKind !== kind || !cinePts.length) {
    cineKind = kind;
    const r = c.getBoundingClientRect();
    c.width = Math.max(320, Math.round(r.width || window.innerWidth));
    c.height = Math.max(200, Math.round(r.height || window.innerHeight));
    cinePts = seedParticles(c.width, c.height, kind);
  }
  if (!cineRaf) {
    const loop = () => {
      const el = document.getElementById('cine-fx-canvas');
      if (!el) { cineRaf = null; return; }
      if (document.hidden) { cineRaf = requestAnimationFrame(loop); return; }
      const ctx = el.getContext('2d');
      const w = el.width, h = el.height;
      ctx.clearRect(0, 0, w, h);
      for (const p of cinePts) {
        ctx.save();
        ctx.globalAlpha = p.a;
        if (cineKind === 'rain') {
          ctx.strokeStyle = 'rgba(180,215,245,0.55)'; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 5, p.y + 18); ctx.stroke();
        } else if (cineKind === 'petals') {
          ctx.translate(p.x, p.y); ctx.rotate(p.ang);
          ctx.fillStyle = '#f2a6b6';
          ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
        } else if (cineKind === 'snow') {
          ctx.fillStyle = 'rgba(235,245,255,0.85)';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.7, 0, Math.PI * 2); ctx.fill();
        } else {
          const col = cineKind === 'embers' ? '#f5b864' : '#f2d98c';
          ctx.fillStyle = col;
          ctx.globalAlpha = p.a * 0.28;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.5, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = p.a;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        p.x += p.vx; p.y += p.vy; p.ang += p.spin;
        if (p.y < -20) { p.y = h + 16; p.x = Math.random() * w; }
        if (p.y > h + 20) { p.y = -16; p.x = Math.random() * w; }
        if (p.x < -20) p.x = w + 16;
        if (p.x > w + 20) p.x = -16;
      }
      cineRaf = requestAnimationFrame(loop);
    };
    cineRaf = requestAnimationFrame(loop);
  }
}

export function stopCineFx() {
  if (cineRaf) { cancelAnimationFrame(cineRaf); cineRaf = null; }
  cinePts = [];
}
