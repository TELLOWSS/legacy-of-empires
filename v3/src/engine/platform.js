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
