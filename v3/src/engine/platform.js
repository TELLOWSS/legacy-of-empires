// 제국의 혈통 V3.6 — 크로스 플랫폼 어댑터 (Steam Bridge · 모바일 진동 · Steam Deck 패드 폴링)

export function unlockPlatformAchievement(id) {
  if (typeof window === 'undefined') return;
  try {
    if (window.STEAM_BRIDGE?.unlockAchievement) {
      Promise.resolve(window.STEAM_BRIDGE.unlockAchievement(id)).catch(() => {});
    }
  } catch {}
}

export function cloudMirrorSave(key, json) {
  if (typeof window === 'undefined') return;
  try {
    if (window.STEAM_BRIDGE?.cloudSave) {
      Promise.resolve(window.STEAM_BRIDGE.cloudSave(key, json))
        .then(result => { if (result?.ok === false) console.warn('Desktop mirror failed:', key); })
        .catch(() => console.warn('Desktop mirror unavailable:', key));
    }
  } catch {}
}

export function haptic(pattern = [35, 25, 45]) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try { navigator.vibrate(pattern); } catch {}
  }
}

export function startGamepadLoop(onBtn) {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
  const prev = {};
  const map = {
    4: 'prev_tab',   // LB
    5: 'next_tab',   // RB
    1: 'back',       // B
    3: 'help',       // Y
    9: 'autopilot',  // Start
  };
  setInterval(() => {
    const pads = navigator.getGamepads();
    const gp = pads && pads[0];
    if (!gp) return;
    for (const [idx, action] of Object.entries(map)) {
      const pressed = !!gp.buttons[Number(idx)]?.pressed;
      if (pressed && !prev[idx]) onBtn(action);
      prev[idx] = pressed;
    }
  }, 120);
}

const ORIENT_KEY = 'bloodline_v3_orient';

export function getOrientMode() {
  if (typeof localStorage === 'undefined') return 'auto';
  try {
    const v = localStorage.getItem(ORIENT_KEY);
    return v === 'portrait' || v === 'landscape' ? v : 'auto';
  } catch { return 'auto'; }
}

export function setOrientMode(mode) {
  const next = mode === 'portrait' || mode === 'landscape' ? mode : 'auto';
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(ORIENT_KEY, next); } catch {}
  }
  return next;
}

export function isFullscreenActive() {
  if (typeof document === 'undefined') return false;
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}

export function canUseFullscreen() {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement;
  return !!(el.requestFullscreen || el.webkitRequestFullscreen);
}

export async function toggleFullscreen() {
  if (typeof document === 'undefined') return { ok: false, active: false };
  try {
    if (isFullscreenActive()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) await exit.call(document);
      return { ok: true, active: false };
    }
    const el = document.documentElement;
    if (el.requestFullscreen) {
      await el.requestFullscreen({ navigationUI: 'hide' }).catch(() => el.requestFullscreen());
      return { ok: true, active: true };
    }
    if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
      return { ok: true, active: true };
    }
    return { ok: false, active: false };
  } catch {
    return { ok: false, active: isFullscreenActive() };
  }
}

export async function applyOrientLock(mode, { requestFs = false } = {}) {
  const next = setOrientMode(mode);
  const so = typeof screen !== 'undefined' ? screen.orientation : null;
  if (next === 'auto') {
    try { so?.unlock?.(); } catch {}
    return { ok: true, locked: false, mode: next };
  }
  const target = next === 'portrait' ? 'portrait' : 'landscape';
  if (!so || typeof so.lock !== 'function') {
    return { ok: false, locked: false, mode: next, reason: 'unsupported' };
  }
  try {
    await so.lock(target);
    return { ok: true, locked: true, mode: next };
  } catch {
    if (requestFs && !isFullscreenActive() && canUseFullscreen()) {
      try {
        const fsRes = await toggleFullscreen();
        if (fsRes.active) {
          await so.lock(target);
          return { ok: true, locked: true, mode: next, enteredFs: true };
        }
      } catch {
        return { ok: false, locked: false, mode: next, reason: 'fs_or_lock_denied' };
      }
    }
    return { ok: false, locked: false, mode: next, reason: 'needs_fullscreen_or_pwa' };
  }
}

export function bindOrientAutoSync(onChange) {
  if (typeof document === 'undefined') return;
  const reapply = () => {
    const mode = getOrientMode();
    if (mode !== 'auto' && (isFullscreenActive() || window.matchMedia?.('(display-mode: standalone)').matches)) {
      screen?.orientation?.lock?.(mode).catch(() => {});
    }
    if (typeof onChange === 'function') onChange();
  };
  document.addEventListener('fullscreenchange', reapply);
  document.addEventListener('webkitfullscreenchange', reapply);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reapply(); });
}

