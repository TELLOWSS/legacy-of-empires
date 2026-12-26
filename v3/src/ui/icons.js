// 제국의 혈통 V3.0 — 전용 앤틱 골드 SVG 아이콘 세트 (유니코드 이모지 제로!)

const ICON_PATHS = {
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6zm6-3v15m6-12v15"/>',
  battle: '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5L18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3"/>',
  court: '<path d="M12 20.5s-7.5-4.7-9.2-9C1.5 8.1 3.7 4.5 7.4 4.5c2 0 3.6 1.1 4.6 2.6 1-1.5 2.6-2.6 4.6-2.6 3.7 0 5.9 3.6 4.6 7-1.7 4.3-9.2 9-9.2 9z"/>',
  dynasty: '<path d="M3 18h18M4 18L3 8l5 4 4-6 4 6 5-4-1 10H4z"/>',
  archive: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zm0 16a2 2 0 0 0 2 2h13M8 7h7M8 11h5"/>',
  day: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  night: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/>',
  gold: '<circle cx="12" cy="12" r="8"/><path d="M9 12h6M12 9v6"/>',
  food: '<path d="M12 21V9m0 0c0-3 2.5-6 6-6-1 3.5-3 6-6 6zm0 0c0-3-2.5-6-6-6 1 3.5 3 6 6 6zm0 5c2.2 0 4.5-1.3 5-3.5-2.5 0-4.2 1.2-5 3.5zm0 0c-2.2 0-4.5-1.3-5-3.5 2.5 0 4.2 1.2 5 3.5z"/>',
  troops: '<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6l7-3zm0 4v9m-3-6h6"/>',
  shield: '<path d="M12 3l8 3.5V12c0 4.8-3.2 8.2-8 9.8C7.2 20.2 4 16.8 4 12V6.5L12 3z"/>',
  flame: '<path d="M12 2c.6 3.5 4 5.6 4 9.5a4 4 0 1 1-8 0c0-1.9 1-3.3 2-4.5.2 1.5 1.1 2.2 2 2.2-.2-2.6-.5-4.8 0-7.2z"/>',
  bow: '<path d="M5 19L19 5M14 5h5v5M5 9c3.5 0 10 6.5 10 10M4 13l7 7"/>',
  horse: '<path d="M5 20v-7l4-6 3-3 3 2-2 2 4 1 1 3-3 1-1 3 2 4M9 13h4"/>',
  skull: '<path d="M12 3a7 7 0 0 0-7 7c0 2.5 1.2 4.5 3 5.7V19h8v-3.3c1.8-1.2 3-3.2 3-5.7a7 7 0 0 0-7-7zM9 11h.01M15 11h.01M10 19v2m4-2v2"/>',
  chest: '<path d="M3 9h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9zm0 0l2-4h14l2 4M10 13h4v3h-4z"/>',
  gift: '<path d="M3 9h18v4H3V9zm2 4h14v8H5v-8zm7-4v12M12 9c-1.5-4-6-3.5-4.5-1S12 9 12 9zm0 0c1.5-4 6-3.5 4.5-1S12 9 12 9z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  fog: '<path d="M4 12h16M7 8h10M6 16h12M9 4h6"/>',
  scroll: '<path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm2 4h7M8 12h7M8 16h4"/>',
  save: '<path d="M5 4h11l3 3v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm3 0v5h7V4M8 21v-6h8v6"/>',
  undo: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 1 1 0 12h-3"/>',
  volume: '<path d="M5 9v6h4l5 4V5L9 9H5zm12.5 0a4 4 0 0 1 0 6m2.5-8.5a7.5 7.5 0 0 1 0 11"/>',
  mute: '<path d="M5 9v6h4l5 4V5L9 9H5zm12 0l4 6m0-6l-4 6"/>',
  zoomIn: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/>',
  zoomOut: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  star: '<path d="M12 3l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.6 6.7 19.5l1.1-6L3.4 9.3l6-.8L12 3z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M16 8l-2 6-6 2 2-6 6-2z"/>',
  trophy: '<path d="M6 4h12v5a6 6 0 0 1-12 0V4zm0 2H3v2a3 3 0 0 0 3 3m12-5h3v2a3 3 0 0 1-3 3M12 15v4m-4 2h8"/>',
  rotate: '<rect x="5" y="7" width="10" height="14" rx="2"/><path d="M13 3h3a4 4 0 0 1 4 4v4m0 0l-2.5-2.5M20 11l2.5-2.5"/>',
  fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  exitFs: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
};

export function ico(name, size = 16, cls = '') {
  const path = ICON_PATHS[name] || ICON_PATHS.star;
  return `<svg class="ico ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}
