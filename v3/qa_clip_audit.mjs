// 제국의 혈통 — 12개 실기기·브라우저바·풀스크린(노치/다이나믹 아일랜드) 화면잘림(Clipping) 전수 감사
import { CDP, sleep, waitForJson } from './qa_cdp.mjs';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'qa_mobile', 'clip_audit');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ogg': 'audio/ogg',
};

const chromeBin = [process.env.CHROME_BIN, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => p && fs.existsSync(p));
if (!chromeBin) throw new Error('Chrome binary not found');

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  const filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404); res.end('Not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const baseUrl = `http://127.0.0.1:${server.address().port}/index.html`;

const port = 9800 + Math.floor(Math.random() * 180);
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bloodline_clip_qa_'));
const proc = spawn(chromeBin, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  ...(process.platform === 'linux' ? ['--no-sandbox', '--disable-dev-shm-usage'] : []),
  `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, 'about:blank',
], { stdio: 'ignore' });

// Real-world profiles: web browsers (shortened height), installed fullscreen PWA (notch/Dynamic Island), tablet, compact laptop
const PROFILES = [
  { id: 'se1_320', w: 320, h: 568, sat: 0, sab: 0, sal: 0, sar: 0, shot: true },
  { id: 'se_port', w: 375, h: 667, sat: 0, sab: 0, sal: 0, sar: 0, shot: true },
  { id: 'and_360x612', w: 360, h: 612, sat: 0, sab: 0, sal: 0, sar: 0, shot: true },
  { id: 'and_360x640', w: 360, h: 640, sat: 0, sab: 0, sal: 0, sar: 0, shot: true },
  { id: 'samsung_port', w: 360, h: 702, sat: 0, sab: 0, sal: 0, sar: 0, shot: true },
  { id: 'ip14_web', w: 390, h: 664, sat: 0, sab: 0, sal: 0, sar: 0, shot: false },
  { id: 'ip15_pwa', w: 390, h: 844, sat: 59, sab: 34, sal: 0, sar: 0, shot: true },
  { id: 'and_412x820', w: 412, h: 820, sat: 0, sab: 0, sal: 0, sar: 0, shot: false },
  { id: 'se_land', w: 667, h: 375, sat: 0, sab: 0, sal: 0, sar: 0, shot: true },
  { id: 'and_740x320', w: 740, h: 320, sat: 0, sab: 0, sal: 0, sar: 0, shot: true },
  { id: 'samsung_land', w: 747, h: 365, sat: 0, sab: 0, sal: 0, sar: 0, shot: true },
  { id: 'ip14_land_web', w: 844, h: 320, sat: 0, sab: 0, sal: 0, sar: 0, shot: true },
  { id: 'ip14_land_pwa', w: 844, h: 390, sat: 0, sab: 21, sal: 47, sar: 47, shot: true },
  { id: 'and_land_pwa', w: 915, h: 412, sat: 0, sab: 0, sal: 36, sar: 36, shot: false },
  { id: 'ipad_port', w: 768, h: 1024, sat: 0, sab: 0, sal: 0, sar: 0, shot: false },
  { id: 'ipad_land', w: 1024, h: 600, sat: 0, sab: 0, sal: 0, sar: 0, shot: true },
];

const results = [];
let totalIssues = 0;

async function applyProfile(cdp, p) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: p.w, height: p.h, deviceScaleFactor: 2, mobile: p.w < 1000 });
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: p.w < 1000, maxTouchPoints: 5 });
  await cdp.eval(`(() => {
    let st = document.getElementById('__qa_safe_area__');
    if (!st) { st = document.createElement('style'); st.id = '__qa_safe_area__'; document.head.appendChild(st); }
    st.textContent = ':root { --sat: ${p.sat}px !important; --sab: ${p.sab}px !important; --sal: ${p.sal}px !important; --sar: ${p.sar}px !important; }';
  })()`);
  await sleep(140);
}

async function checkClips(cdp, p, screen) {
  const res = await cdp.eval(`(() => {
    const W = Math.min(window.innerWidth, ${p.w}), H = Math.min(window.innerHeight, ${p.h});
    const sat = ${p.sat}, sab = ${p.sab}, sal = ${p.sal}, sar = ${p.sar};
    const issues = [];
    const isVis = (el) => {
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    };
    const insideScrollable = (el, dir) => {
      let cur = el.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const s = getComputedStyle(cur);
        const ov = dir === 'y' ? s.overflowY : s.overflowX;
        if (ov === 'auto' || ov === 'scroll') return cur;
        cur = cur.parentElement;
      }
      return null;
    };
    const docScrollableY = ['auto', 'scroll', 'visible'].includes(getComputedStyle(document.documentElement).overflowY) &&
      ['auto', 'scroll', 'visible'].includes(getComputedStyle(document.body).overflowY) &&
      !document.querySelector('.app-shell.tab-map, .app-shell.tab-battle');

    if (document.documentElement.scrollWidth > W + 1) {
      issues.push({ type: 'X_OVERFLOW', detail: document.documentElement.scrollWidth + '>' + W });
    }

    // 1. Safe-area intrusion on topbar / buttons / interactive controls
    const modal = document.querySelector('.modal-card, .cine-modal, .std-modal, .unbox-modal, .night-modal, .capital-fall-modal, .conquest');
    const controls = [...document.querySelectorAll('button, a, select, h1, h2, .topbar .hstat, .battle-topbar > *, .ins-head h3')].filter(isVis);
    for (const el of controls) {
      if (el.closest('.map-svg')) continue;
      if (modal && !el.closest('.modal-backdrop, .cine-stage-backdrop, .conquest')) continue;
      const r = el.getBoundingClientRect();
      const txt = (el.textContent || el.dataset.act || '').trim().replace(/\\s+/g, ' ').slice(0, 20);
      const sy = insideScrollable(el, 'y');
      const sx = insideScrollable(el, 'x');
      if (sat > 0 && r.top < sat - 2 && !sy && r.top >= -1) {
        issues.push({ type: 'SAFE_TOP', txt, top: Math.round(r.top), sat });
      }
      if (sal > 0 && r.left < sal - 2 && !sx && r.left >= -1) {
        issues.push({ type: 'SAFE_LEFT', txt, left: Math.round(r.left), sal });
      }
      if (sar > 0 && r.right > W - sar + 2 && !sx && r.right <= W + 1) {
        issues.push({ type: 'SAFE_RIGHT', txt, right: Math.round(r.right), maxR: W - sar });
      }
      // Check hidden-overflow clipping of non-scrollable ancestors
      if (!sx && (r.left < -2 || r.right > W + 2)) {
        issues.push({ type: 'CLIP_X', txt, left: Math.round(r.left), right: Math.round(r.right), W });
      }
      if (!sy && !docScrollableY && el.tagName === 'BUTTON') {
        if (r.top < -2 || r.bottom > H - sab + 2) {
          issues.push({ type: 'CLIP_Y', txt, top: Math.round(r.top), bottom: Math.round(r.bottom), H, sab });
        }
      }
      // Check clipped by an overflow:hidden non-scrollable parent (stop at first scrollable ancestor)
      let cur = el.parentElement;
      while (cur && cur !== document.body) {
        const cs = getComputedStyle(cur);
        if (cs.overflowY === 'auto' || cs.overflowY === 'scroll') break;
        if ((cs.overflowY === 'hidden' || cs.overflowY === 'clip') && !cur.classList.contains('toast')) {
          const cr = cur.getBoundingClientRect();
          if (r.bottom > cr.bottom + 3 || r.top < cr.top - 3) {
            if (!cur.closest('.map-stage') && !cur.classList.contains('portrait-wrap') && !cur.classList.contains('hero-portrait-frame') && !cur.classList.contains('gp-card') && !cur.classList.contains('gcg-card') && !cur.classList.contains('cm-portrait') && !cur.classList.contains('fall-portrait') && !cur.classList.contains('night-cg-wrap')) {
              issues.push({ type: 'PARENT_CLIP_Y', txt, cls: cur.className.toString().slice(0, 26), elB: Math.round(r.bottom), parB: Math.round(cr.bottom) });
              break;
            }
          }
        }
        cur = cur.parentElement;
      }
    }

    // 2. Check map pan reachability metadata
    let mapReach = null;
    const mapLayer = document.getElementById('map-pan-layer');
    if (mapLayer && isVis(mapLayer)) {
      const box = mapLayer.querySelector('.map-canvas-box')?.getBoundingClientRect();
      const stage = document.getElementById('map-stage')?.getBoundingClientRect();
      if (box && stage) {
        const neededPanX = Math.max(0, (box.width - stage.width) / 2);
        mapReach = { boxW: Math.round(box.width), stageW: Math.round(stage.width), neededPanX: Math.round(neededPanX) };
      }
    }

    // 3. Check tactics bar vs mobile-nav / viewport bottom
    const tb = document.querySelector('.tactics-bar');
    const nav = document.querySelector('.mobile-nav');
    if (tb && isVis(tb) && nav && isVis(nav)) {
      const tr = tb.getBoundingClientRect(), nr = nav.getBoundingClientRect();
      if (tr.bottom > nr.top + 2) issues.push({ type: 'TACTICS_UNDER_NAV', tbB: Math.round(tr.bottom), navT: Math.round(nr.top) });
    }
    if (tb && isVis(tb) && !nav) {
      const tr = tb.getBoundingClientRect();
      if (tr.bottom > H - sab + 2) issues.push({ type: 'TACTICS_CUT_BOTTOM', tbB: Math.round(tr.bottom), limit: H - sab });
    }

    // 3b. Check battle wall-center vs army-col overlap
    const wc = document.querySelector('.wall-center');
    const allyCol = document.querySelector('.army-col.ally');
    const foeCol = document.querySelector('.army-col.foe');
    const rectsOverlap = (a, b) => a && b && a.left < b.right - 2 && a.right > b.left + 2 && a.top < b.bottom - 2 && a.bottom > b.top + 2;
    if (wc && isVis(wc)) {
      const wr = wc.getBoundingClientRect();
      if (allyCol && isVis(allyCol) && rectsOverlap(wr, allyCol.getBoundingClientRect())) {
        issues.push({ type: 'WALL_OVERLAP_ALLY', wrT: Math.round(wr.top), allyB: Math.round(allyCol.getBoundingClientRect().bottom) });
      }
      if (foeCol && isVis(foeCol) && rectsOverlap(wr, foeCol.getBoundingClientRect())) {
        issues.push({ type: 'WALL_OVERLAP_FOE', wrB: Math.round(wr.bottom), foeT: Math.round(foeCol.getBoundingClientRect().top) });
      }
    }

    // 3c. Check toast vs coach-bar / modal overlap
    const toastEl = document.getElementById('toast');
    const coachEl = document.querySelector('.coach-bar');
    if (toastEl && isVis(toastEl) && toastEl.textContent.trim()) {
      const tr = toastEl.getBoundingClientRect();
      if (coachEl && isVis(coachEl) && rectsOverlap(tr, coachEl.getBoundingClientRect())) {
        issues.push({ type: 'TOAST_OVERLAP_COACH', toastT: Math.round(tr.top), coachB: Math.round(coachEl.getBoundingClientRect().bottom) });
      }
      if (modal && isVis(modal) && rectsOverlap(tr, modal.getBoundingClientRect())) {
        issues.push({ type: 'TOAST_OVERLAP_MODAL', toastT: Math.round(tr.top), modalT: Math.round(modal.getBoundingClientRect().top) });
      }
    }

    // 3d. Check coach-bar text truncation
    const coachSpan = document.querySelector('.coach-bar > span');
    if (coachSpan && isVis(coachSpan) && coachSpan.scrollWidth > coachSpan.clientWidth + 3 && W >= 360) {
      issues.push({ type: 'COACH_TRUNC', sw: coachSpan.scrollWidth, cw: coachSpan.clientWidth, txt: coachSpan.textContent.slice(0, 26) });
    }

    // 3e. Check landscape map-top-left wrapping
    const mtl = document.querySelector('.map-top-left');
    if (mtl && isVis(mtl) && H <= 520) {
      const mr = mtl.getBoundingClientRect();
      if (mr.height > 44) issues.push({ type: 'MAP_TOP_WRAP', h: Math.round(mr.height) });
    }

    // 4. Check modal button visibility
    if (modal && isVis(modal)) {
      const mr = modal.getBoundingClientRect();
      const ms = getComputedStyle(modal);
      const bds = getComputedStyle(modal.parentElement);
      const fallScroll = modal.classList.contains('conquest') &&
        (() => {
          const fm = modal.querySelector('.fall-meeting');
          if (!fm) return false;
          const fs = getComputedStyle(fm);
          return fs.overflowY === 'auto' || fs.overflowY === 'scroll';
        })();
      if (!fallScroll && ms.overflowY === 'hidden' && bds.overflowY !== 'auto' && bds.overflowY !== 'scroll' && (mr.height > H - sat - sab + 2)) {
        issues.push({ type: 'MODAL_UNSCROLL_CLIP', cls: modal.className.toString().slice(0, 26), h: Math.round(mr.height), avail: H - sat - sab });
      }
    }

    // 5. Title screen must fit cleanly on one viewport without slicing faction deck
    const th = document.querySelector('.title-hero');
    const deck = document.querySelector('.title-deck');
    if (th && isVis(th) && !modal) {
      if (th.scrollHeight > H + 3 && H >= 600) {
        issues.push({ type: 'TITLE_SCROLL_Y', sh: Math.round(th.scrollHeight), H });
      }
      if (deck && isVis(deck) && H >= 600) {
        const dr = deck.getBoundingClientRect();
        if (dr.bottom > H - sab + 2) {
          issues.push({ type: 'TITLE_DECK_CUT', db: Math.round(dr.bottom), limit: H - sab });
        }
      }
    }

    // Deduplicate same type+txt
    const seen = new Set();
    const uniq = issues.filter((it) => {
      const k = it.type + ':' + (it.txt || it.cls || it.detail || '');
      if (seen.has(k)) return false;
      seen.add(k); return true;
    });
    return { issues: uniq.slice(0, 10), count: uniq.length, mapReach };
  })()`);
  totalIssues += res.count;
  results.push({ profile: p.id, size: `${p.w}x${p.h}`, screen, count: res.count, issues: res.issues, mapReach: res.mapReach });
  if (res.count > 0) {
    console.log(`[CLIP] ${p.id} (${p.w}x${p.h}) ${screen}: ${res.count} -> ${JSON.stringify(res.issues.slice(0, 4))}`);
  } else {
    console.log(`[OK]   ${p.id} (${p.w}x${p.h}) ${screen}${res.mapReach ? ' mapBox=' + res.mapReach.boxW + ' stage=' + res.mapReach.stageW + ' needPanX=' + res.mapReach.neededPanX : ''}`);
  }
}

const byId = (id) => PROFILES.find((x) => x.id === id);

try {
  const targets = await waitForJson(`http://127.0.0.1:${port}/json/list`);
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  const cdp = new CDP(pageTarget.webSocketDebuggerUrl, OUT_DIR);
  await cdp.ready;
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Console.enable');
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

  await cdp.send('Page.navigate', { url: baseUrl });
  await sleep(800);
  await cdp.click('[data-act="confirm-age"]');

  for (const p of PROFILES) {
    await applyProfile(cdp, p);
    await checkClips(cdp, p, 'title');
    if (['se_port', 'samsung_port', 'ip15_pwa', 'samsung_land', 'ip14_land_web', 'ip14_land_pwa', 'ipad_land'].includes(p.id)) {
      await cdp.shot(`title_${p.id}`, 160);
    }
  }

  // Start game -> creates real autosave for returning-player title check!
  await applyProfile(cdp, byId('ip15_pwa'));
  await cdp.click('[data-act="start-game"]');
  await cdp.click('[data-act="reveal-west"]');
  for (const p of PROFILES) {
    await applyProfile(cdp, p);
    await checkClips(cdp, p, 'map');
    if (['se1_320', 'and_360x612', 'and_360x640', 'samsung_port', 'ip15_pwa', 'and_740x320', 'samsung_land', 'ip14_land_web', 'ip14_land_pwa', 'se_land', 'ipad_land'].includes(p.id)) {
      await cdp.shot(`map_${p.id}`, 180);
    }
  }

  // Battle
  await applyProfile(cdp, byId('ip15_pwa'));
  await cdp.click('[data-act="select-city"][data-id="10"]');
  await cdp.click('[data-act="start-battle"]');
  for (const p of PROFILES) {
    await applyProfile(cdp, p);
    await checkClips(cdp, p, 'battle');
    if (['se1_320', 'and_360x612', 'and_360x640', 'samsung_port', 'ip15_pwa', 'and_740x320', 'samsung_land', 'ip14_land_web', 'ip14_land_pwa', 'se_land', 'ipad_land'].includes(p.id)) {
      await cdp.shot(`battle_${p.id}`, 180);
    }
  }

  // Close battle report cleanly before Court / Modals!
  await applyProfile(cdp, byId('ip15_pwa'));
  await cdp.click('[data-act="retreat"]');
  await sleep(160);
  await cdp.eval("document.querySelector('[data-act=\"close-report\"], [data-act=\"close-modal\"]')?.click()");
  await sleep(150);
  await cdp.click('[data-act="go-tab"][data-tab="court"]');
  for (const p of [byId('se_port'), byId('and_360x640'), byId('ip15_pwa'), byId('ip14_land_web'), byId('ip14_land_pwa')]) {
    await applyProfile(cdp, p);
    await checkClips(cdp, p, 'court');
    if (p.id === 'ip14_land_web' || p.id === 'ip15_pwa' || p.id === 'ip14_land_pwa') await cdp.shot(`court_${p.id}`, 160);
  }

  // Decree modal across tight viewports
  await applyProfile(cdp, byId('ip15_pwa'));
  await cdp.click('[data-act="open-decree"]');
  for (const p of [byId('and_360x640'), byId('ip15_pwa'), byId('ip14_land_web'), byId('ip14_land_pwa')]) {
    await applyProfile(cdp, p);
    await checkClips(cdp, p, 'decree_modal');
    if (p.id === 'ip14_land_web' || p.id === 'ip15_pwa') await cdp.shot(`decree_${p.id}`, 160);
  }
  await cdp.click('[data-act="close-modal"]');

  // V6.0/V7.0 Doctrine & General Roster modal across tight viewports
  await cdp.eval('window.__V3_DEBUG__.forceDoctrineModal()');
  for (const p of [byId('samsung_port'), byId('ip14_land_web'), byId('ipad_land')]) {
    await applyProfile(cdp, p);
    await checkClips(cdp, p, 'doctrine_modal');
    await cdp.shot(`doctrine_${p.id}`, 160);
  }
  await cdp.click('[data-act="close-modal"]');

  // Archive Gallery & System (3-col segmented tabs + orientation lock controls)
  await applyProfile(cdp, byId('samsung_port'));
  await cdp.click('[data-act="go-tab"][data-tab="archive"]');
  await checkClips(cdp, byId('samsung_port'), 'archive_gallery');
  await cdp.shot('archive_gal_samsung_port', 160);
  await cdp.click('[data-act="archive-sub"][data-sub="system"]');
  await checkClips(cdp, byId('samsung_port'), 'archive_sys');
  await cdp.shot('archive_sys_samsung_port', 160);

  // Returning-player Title Screen WITH autosave ("이어하기" button visible!)
  await cdp.click('[data-act="to-title"]');
  await sleep(180);
  for (const p of [byId('se1_320'), byId('se_port'), byId('and_360x640'), byId('samsung_port'), byId('ip15_pwa'), byId('se_land'), byId('samsung_land'), byId('ip14_land_web'), byId('ip14_land_pwa')]) {
    await applyProfile(cdp, p);
    await checkClips(cdp, p, 'title_with_save');
    if (['se1_320', 'samsung_port', 'samsung_land', 'and_360x640', 'ip14_land_web'].includes(p.id)) {
      await cdp.shot(`title_save_${p.id}`, 160);
    }
  }

  // Conquest preview across tight viewports
  await applyProfile(cdp, byId('ip15_pwa'));
  await cdp.click('[data-act="continue-auto"]');
  await cdp.click('[data-act="go-tab"][data-tab="archive"]');
  await cdp.click('[data-act="archive-sub"][data-sub="system"]');
  await cdp.click('[data-act="preview-conquest"]');
  await sleep(600);
  await cdp.eval("document.querySelector('[data-fall=skip]')?.click()");
  await sleep(250);
  for (const p of [byId('and_360x640'), byId('ip15_pwa'), byId('ip14_land_web'), byId('ip14_land_pwa')]) {
    await applyProfile(cdp, p);
    await checkClips(cdp, p, 'conquest');
    if (p.id === 'ip14_land_web' || p.id === 'ip14_land_pwa') await cdp.shot(`conquest_${p.id}`, 160);
  }

  fs.writeFileSync(path.join(OUT_DIR, 'clip_report.json'), JSON.stringify({ totalIssues, results }, null, 2));
  console.log('TOTAL_CLIP_ISSUES:', totalIssues);
  console.log('ERRORS_COUNT:', cdp.errors.length);
  cdp.close();
} finally {
  proc.kill();
  server.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
}
