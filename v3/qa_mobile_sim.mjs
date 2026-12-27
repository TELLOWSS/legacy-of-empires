// 제국의 혈통 V4.0 — 모바일 전방위 시뮬레이션 & UI/UX 텔레메트리 QA
// Viewports: 360x740 (소형 Android), 390x844 (iPhone 표준), 412x915 (대형 Android), 844x390 (가로모드)
import { CDP, sleep, waitForJson } from './qa_cdp.mjs';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'qa_mobile');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ogg': 'audio/ogg',
};

const CHROME_CANDIDATES = [
  process.env.CHROME_BIN,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean);
const chromeBin = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!chromeBin) throw new Error('Chrome binary not found');

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404); res.end('Not found'); return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const baseUrl = `http://127.0.0.1:${server.address().port}/index.html`;

const port = 9700 + Math.floor(Math.random() * 250);
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bloodline_mob_qa_'));
const proc = spawn(chromeBin, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  ...(process.platform === 'linux' ? ['--no-sandbox', '--disable-dev-shm-usage'] : []),
  `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, 'about:blank',
], { stdio: 'ignore' });

const report = [];

async function setVP(cdp, w, h, dpr = 2) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: true });
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await sleep(160);
}

async function audit(cdp, label) {
  const res = await cdp.eval(`(() => {
    const W = window.innerWidth, H = window.innerHeight;
    const overflowX = document.documentElement.scrollWidth > W + 1;
    const scrollW = document.documentElement.scrollWidth;
    const bodyScrollH = document.documentElement.scrollHeight;

    const isVis = (el) => {
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    };

    const clipped = [];
    const smallTargets = [];
    const tinyFonts = [];
    const occluded = [];

    const nav = document.querySelector('.mobile-nav');
    const navRect = nav && isVis(nav) ? nav.getBoundingClientRect() : null;
    const dock = document.querySelector('.map-bottom-dock');
    const dockRect = dock && isVis(dock) ? dock.getBoundingClientRect() : null;
    const insp = document.querySelector('.map-inspector');
    const inspRect = insp && isVis(insp) ? insp.getBoundingClientRect() : null;
    const topbar = document.querySelector('.topbar');
    const topRect = topbar && isVis(topbar) ? topbar.getBoundingClientRect() : null;
    const modalOpen = !!document.querySelector('.modal-backdrop, .cine-stage-backdrop, .conquest');

    const controls = [...document.querySelectorAll('button, a, select, input[type="range"], [role="button"]')].filter(isVis);
    for (const el of controls) {
      const r = el.getBoundingClientRect();
      const txt = (el.textContent || el.getAttribute('aria-label') || el.dataset.act || '').trim().replace(/\\s+/g, ' ').slice(0, 22);
      if (r.width === 0 || r.height === 0) continue;
      // Check offscreen horizontally (only if not inside a scrollable container)
      let inScrollX = false;
      let p = el.parentElement;
      while (p && p !== document.body) {
        const ps = getComputedStyle(p);
        if ((ps.overflowX === 'auto' || ps.overflowX === 'scroll') && p.scrollWidth > p.clientWidth + 1) { inScrollX = true; break; }
        p = p.parentElement;
      }
      if (!inScrollX && (r.right > W + 2 || r.left < -2)) {
        clipped.push({ txt, left: Math.round(r.left), right: Math.round(r.right), W });
      }
      if ((r.height < 36 || r.width < 32) && el.tagName !== 'INPUT') {
        smallTargets.push({ txt, w: Math.round(r.width), h: Math.round(r.height), act: el.dataset.act || '' });
      }
      // Check inspector / dock / nav collisions
      if (!modalOpen && !el.closest('.mobile-nav') && navRect && r.bottom > navRect.top + 3 && r.top < navRect.bottom) {
        // Ignore elements inside a scrolled-down area below fold (only flag if visible & within viewport right now)
        if (r.top < H && !el.closest('.map-stage') && !el.closest('.dynasty-view') && !el.closest('.archive-view') && !el.closest('.court-view')) {
          occluded.push({ txt, by: 'mobile-nav', bottom: Math.round(r.bottom), navTop: Math.round(navRect.top) });
        }
      }
    }

    // Check overlap between map-inspector and map-bottom-dock / map-top-stack
    const overlaps = [];
    if (inspRect && dockRect && inspRect.bottom > dockRect.top + 1 && inspRect.top < dockRect.bottom) {
      overlaps.push({ a: 'map-inspector', b: 'map-bottom-dock', inspBottom: Math.round(inspRect.bottom), dockTop: Math.round(dockRect.top) });
    }
    if (inspRect && topRect && inspRect.top < topRect.bottom - 1) {
      overlaps.push({ a: 'map-inspector', b: 'topbar', inspTop: Math.round(inspRect.top), topBottom: Math.round(topRect.bottom) });
    }
    const topStack = document.querySelector('.map-top-stack');
    const tsRect = topStack && isVis(topStack) ? topStack.getBoundingClientRect() : null;
    if (inspRect && tsRect && inspRect.top < tsRect.bottom - 1 && inspRect.left < tsRect.right && inspRect.right > tsRect.left) {
      overlaps.push({ a: 'map-inspector', b: 'map-top-stack', inspTop: Math.round(inspRect.top), tsBottom: Math.round(tsRect.bottom) });
    }
    if (dockRect && navRect && dockRect.bottom > navRect.top + 1) {
      overlaps.push({ a: 'map-bottom-dock', b: 'mobile-nav', dockBottom: Math.round(dockRect.bottom), navTop: Math.round(navRect.top) });
    }

    // Check battle card vs canvas units or topbar
    const bCanvas = document.querySelector('.battle-canvas');
    const bTop = document.querySelector('.battle-topbar');
    const bTactics = document.querySelector('.tactics-bar');
    if (bCanvas && isVis(bCanvas) && bTactics && isVis(bTactics)) {
      const cr = bCanvas.getBoundingClientRect(), tr = bTactics.getBoundingClientRect();
      if (navRect && tr.bottom > navRect.top + 2 && tr.top < navRect.bottom) {
        overlaps.push({ a: 'tactics-bar', b: 'mobile-nav', tacticsBottom: Math.round(tr.bottom), navTop: Math.round(navRect.top) });
      }
      if (cr.height < 140) overlaps.push({ a: 'battle-canvas', b: 'too-short', h: Math.round(cr.height) });
    }

    // Check tiny fonts
    const textEls = [...document.querySelectorAll('span, button, p, div, label, strong, h1, h2, h3, h4, li, small')].filter(isVis);
    const seenTiny = new Set();
    for (const el of textEls) {
      if (el.children.length > 0 && el.tagName !== 'BUTTON') continue;
      const t = (el.textContent || '').trim();
      if (!t || t.length < 2) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < 10) {
        const k = el.className + ':' + fs;
        if (!seenTiny.has(k)) {
          seenTiny.add(k);
          tinyFonts.push({ cls: String(el.className).slice(0, 28), txt: t.slice(0, 16), fs: Math.round(fs * 10) / 10 });
        }
      }
    }

    return {
      W, H, overflowX, scrollW, bodyScrollH,
      topbarH: topRect ? Math.round(topRect.height) : 0,
      navH: navRect ? Math.round(navRect.height) : 0,
      dockH: dockRect ? Math.round(dockRect.height) : 0,
      tsBottom: tsRect ? Math.round(tsRect.bottom) : 0,
      inspH: inspRect ? Math.round(inspRect.height) : 0,
      inspTop: inspRect ? Math.round(inspRect.top) : 0,
      inspBottom: inspRect ? Math.round(inspRect.bottom) : 0,
      clipped: clipped.slice(0, 8),
      smallCount: smallTargets.length,
      smallSample: smallTargets.slice(0, 8),
      tinyFonts: tinyFonts.slice(0, 8),
      overlaps,
      occluded: occluded.slice(0, 6),
    };
  })()`);
  const item = { label, ...res };
  report.push(item);
  const flags = [];
  if (res.overflowX) flags.push(`OVERFLOW(${res.scrollW}>${res.W})`);
  if (res.clipped.length) flags.push(`CLIPPED(${res.clipped.length})`);
  if (res.overlaps.length) flags.push(`OVERLAP(${res.overlaps.map(o => `${o.a}/${o.b}`).join(',')})`);
  if (res.occluded.length) flags.push(`OCCLUDED(${res.occluded.length})`);
  if (res.smallCount) flags.push(`SMALL_TAP(${res.smallCount})`);
  if (res.tinyFonts.length) flags.push(`TINY_FONT(${res.tinyFonts.length})`);
  console.log(`[AUDIT] ${label} ${res.W}x${res.H} => ${flags.length ? flags.join(' | ') : 'CLEAN'}`);
  if (res.overlaps.length) console.log('   overlaps:', JSON.stringify(res.overlaps));
  if (res.clipped.length) console.log('   clipped:', JSON.stringify(res.clipped));
  if (res.smallSample.length) console.log('   small:', JSON.stringify(res.smallSample));
  if (res.tinyFonts.length) console.log('   tiny:', JSON.stringify(res.tinyFonts));
}

try {
  const targets = await waitForJson(`http://127.0.0.1:${port}/json/list`);
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  const cdp = new CDP(pageTarget.webSocketDebuggerUrl, OUT_DIR);
  await cdp.ready;
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Console.enable');
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

  // 1. Standard 390x844
  await setVP(cdp, 390, 844, 2);
  await cdp.send('Page.navigate', { url: baseUrl });
  await sleep(900);
  await audit(cdp, '01_age_gate_390');
  await cdp.shot('01_age_gate_390', 250);

  // Small Android 360x740 age gate & title
  await setVP(cdp, 360, 740, 2);
  await audit(cdp, '01_age_gate_360');
  await cdp.click('[data-act="confirm-age"]');
  await cdp.shot('02_title_360', 300);
  await audit(cdp, '02_title_360');

  await setVP(cdp, 390, 844, 2);
  await cdp.shot('02_title_390', 300);
  await audit(cdp, '02_title_390');

  // Landscape 844x390 title
  await setVP(cdp, 844, 390, 2);
  await cdp.shot('02_title_land', 260);
  await audit(cdp, '02_title_land');

  // Start game -> Map across viewports
  await setVP(cdp, 390, 844, 2);
  await cdp.click('[data-act="start-game"]');
  await cdp.click('[data-act="reveal-west"]');
  await sleep(300);
  await cdp.shot('03_map_compact_390', 260);
  await audit(cdp, '03_map_compact_390');

  await cdp.click('[data-act="toggle-ins"]');
  await cdp.shot('03_map_expanded_390', 260);
  await audit(cdp, '03_map_expanded_390');
  await cdp.click('[data-act="toggle-ins"]');

  // Test map touch pan
  const mapPanRes = await cdp.eval(`(() => {
    const box = document.querySelector('.map-canvas-box');
    const sc = box && box.parentElement;
    if (!box) return { ok: false };
    return { ok: true, transform: box.style.transform, w: Math.round(box.getBoundingClientRect().width), h: Math.round(box.getBoundingClientRect().height) };
  })()`);
  console.log('[TOUCH] map state:', JSON.stringify(mapPanRes));

  // Small Android 360x740 map compact + expanded
  await setVP(cdp, 360, 740, 2);
  await cdp.shot('03_map_compact_360', 260);
  await audit(cdp, '03_map_compact_360');
  await cdp.click('[data-act="toggle-ins"]');
  await cdp.shot('03_map_expanded_360', 260);
  await audit(cdp, '03_map_expanded_360');
  await cdp.click('[data-act="toggle-ins"]');

  // Large Android 412x915 map
  await setVP(cdp, 412, 915, 2);
  await audit(cdp, '03_map_compact_412');

  // Landscape 844x390 map
  await setVP(cdp, 844, 390, 2);
  await cdp.shot('03_map_land', 260);
  await audit(cdp, '03_map_land');

  // Back to 390x844 for modals
  await setVP(cdp, 390, 844, 2);
  await cdp.click('[data-act="open-diplo"]');
  await cdp.shot('04_diplo_390', 260);
  await audit(cdp, '04_diplo_390');
  await cdp.click('[data-act="close-modal"]');

  await cdp.click('[data-act="open-decree"]');
  await cdp.shot('05_decree_390', 260);
  await audit(cdp, '05_decree_390');
  await cdp.click('[data-act="close-modal"]');

  await cdp.click('[data-act="open-help"]');
  await cdp.shot('06_help_390', 260);
  await audit(cdp, '06_help_390');
  await cdp.click('[data-act="close-modal"]');

  // Battle simulation (with Greek Fire + 2 tactics + combo check)
  await cdp.eval('window.__V3_DEBUG__.forceEquipGreekFire()');
  await cdp.click('[data-act="select-city"][data-id="10"]');
  await cdp.click('[data-act="start-battle"]');
  await sleep(300);
  await cdp.shot('07_battle_390', 300);
  await audit(cdp, '07_battle_390');
  await cdp.click('[data-act="tactic"][data-cmd="화살"]');
  await cdp.shot('07_battle_volley_390', 220);
  await cdp.click('[data-act="tactic"][data-cmd="공성"]');
  await cdp.shot('07_battle_greekfire_390', 240);

  // Small Android 360x740 battle
  await setVP(cdp, 360, 740, 2);
  await cdp.shot('07_battle_360', 260);
  await audit(cdp, '07_battle_360');

  // Landscape 844x390 battle
  await setVP(cdp, 844, 390, 2);
  await cdp.shot('07_battle_land', 260);
  await audit(cdp, '07_battle_land');

  // Retreat to map then test Court + swipe + Banter + Night CG
  await setVP(cdp, 390, 844, 2);
  await cdp.click('[data-act="retreat"]');
  await cdp.shot('08b_battle_report_390', 220);
  await cdp.eval(`document.querySelector('[data-act="close-report"]')?.click()`);
  await cdp.click('[data-act="go-tab"][data-tab="court"]');
  await sleep(260);
  await cdp.shot('09_court_390', 260);
  await audit(cdp, '09_court_390');

  // Test touch swipe on portrait
  const beforeH = await cdp.eval('window.__V3_DEBUG__.getState().selectedHeroine');
  await cdp.eval(`(() => {
    const el = document.querySelector('.portrait-wrap');
    if (!el) return;
    const mk = (type, x, y) => new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [new Touch({ identifier: 1, target: el, clientX: x, clientY: y })], changedTouches: [new Touch({ identifier: 1, target: el, clientX: x, clientY: y })] });
    el.dispatchEvent(mk('touchstart', 260, 220));
    el.dispatchEvent(mk('touchmove', 130, 220));
    el.dispatchEvent(mk('touchend', 110, 220));
  })()`);
  await sleep(240);
  const afterH = await cdp.eval('window.__V3_DEBUG__.getState().selectedHeroine');
  console.log(`[TOUCH] court swipe heroine: ${beforeH} -> ${afterH}`);
  if (afterH !== beforeH) {
    await cdp.click('[data-act="select-heroine"][data-id="0"]');
  }

  // Court banter cinematic
  await cdp.click('[data-act="talk"]');
  await sleep(350);
  await cdp.shot('10_banter_390', 260);
  await audit(cdp, '10_banter_390');
  await cdp.click('[data-act="banter-choice"][data-pick="a"]').catch(() => cdp.click('[data-act="banter-pick"][data-pick="a"]').catch(() => {}));
  await sleep(200);
  await cdp.click('[data-act="close-banter"]').catch(() => cdp.click('[data-act="close-modal"]').catch(() => {}));

  // Court landscape
  await setVP(cdp, 844, 390, 2);
  await cdp.shot('09_court_land', 260);
  await audit(cdp, '09_court_land');

  // Dynasty & Archive
  await setVP(cdp, 390, 844, 2);
  await cdp.click('[data-act="go-tab"][data-tab="dynasty"]');
  await sleep(260);
  await cdp.shot('12_dynasty_390', 260);
  await audit(cdp, '12_dynasty_390');

  await cdp.click('[data-act="go-tab"][data-tab="archive"]');
  await sleep(260);
  await cdp.shot('13_archive_390', 260);
  await audit(cdp, '13_archive_390');

  await cdp.click('[data-act="archive-sub"][data-sub="museum"]');
  await sleep(240);
  await cdp.shot('13_archive_museum_390', 240);
  await audit(cdp, '13_archive_museum_390');

  await cdp.click('[data-act="archive-sub"][data-sub="system"]');
  await sleep(240);
  await cdp.shot('13_archive_sys_390', 240);
  await audit(cdp, '13_archive_sys_390');

  // Return to map and verify quick mobile play loop (season pass)
  await cdp.click('[data-act="go-tab"][data-tab="map"]');
  await sleep(200);
  await cdp.click('[data-act="next-season"]');
  await sleep(250);
  await audit(cdp, '14_map_season2_390');

  fs.writeFileSync(path.join(OUT_DIR, 'mobile_report.json'), JSON.stringify({ errors: cdp.errors, report }, null, 2));
  console.log('ERRORS_COUNT:', cdp.errors.length);
  if (cdp.errors.length) console.log(cdp.errors.join('\n'));
  cdp.close();
} finally {
  proc.kill();
  server.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
}
