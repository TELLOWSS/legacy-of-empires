// 제국의 혈통 V2 — 순수 Node.js CDP 기반 실제 Chrome E2E + 스크린샷 검증기 (무의존성)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname);
const HTML_PATH = path.resolve(ROOT, '..', '제국의혈통_V2.html');
const OUT_DIR = path.join(ROOT, 'qa_shots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Users\\user\\AppData\\Local\\ms-playwright\\chromium-1234\\chrome-win64\\chrome.exe',
  'C:\\Users\\user\\AppData\\Local\\ms-playwright\\chromium-1223\\chrome-win64\\chrome.exe',
];
const chromeBin = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!chromeBin) throw new Error('Chrome not found');

const port = 9444 + Math.floor(Math.random() * 400);
const userDataDir = path.join(os.tmpdir(), `bloodline_v2_qa_${port}`);
fs.rmSync(userDataDir, { recursive: true, force: true });
fs.mkdirSync(userDataDir, { recursive: true });

const proc = spawn(chromeBin, [
  '--headless=new',
  '--disable-gpu',
  '--no-first-run',
  '--no-default-browser-check',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${userDataDir}`,
  '--window-size=1366,768',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForJson(url) {
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch(url); if (r.ok) return r.json(); } catch {}
    await sleep(200);
  }
  throw new Error('CDP endpoint timeout');
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    this.ready = new Promise((res, rej) => {
      this.ws.addEventListener('open', res);
      this.ws.addEventListener('error', rej);
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { res, rej } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) rej(new Error(JSON.stringify(msg.error)));
        else res(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        this.errors.push('EXCEPTION: ' + (msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text));
      } else if (msg.method === 'Console.messageAdded' && msg.params.message?.level === 'error') {
        this.errors.push('CONSOLE_ERR: ' + msg.params.message.text);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => this.pending.set(id, { res, rej }));
  }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error('Eval error: ' + JSON.stringify(r.exceptionDetails));
    return r.result?.value;
  }
  async shot(name) {
    await sleep(260);
    const { data } = await this.send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    const fp = path.join(OUT_DIR, name + '.jpg');
    fs.writeFileSync(fp, Buffer.from(data, 'base64'));
    console.log('SHOT:', name + '.jpg', Math.round(fs.statSync(fp).size / 1024) + ' KB');
  }
  async click(selector) {
    const ok = await this.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; el.click(); return true; })()`);
    if (!ok) throw new Error('Selector not found: ' + selector);
    await sleep(180);
  }
  async close() { this.ws.close(); }
}

try {
  const version = await waitForJson(`http://127.0.0.1:${port}/json/version`);
  const list = await waitForJson(`http://127.0.0.1:${port}/json/list`);
  const pageTarget = list.find((t) => t.type === 'page') || list[0];
  const cdp = new CDP(pageTarget.webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Console.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });

  await cdp.send('Page.navigate', { url: pathToFileURL(HTML_PATH).href });
  await sleep(700);

  // 1) Title screen (check all 6 nation images loaded!)
  const imgCheck = await cdp.eval(`({
    titleBg: getComputedStyle(document.querySelector('.title-hero')).backgroundImage.startsWith('url("data:image'),
    nations: document.querySelectorAll('.nation-card').length,
    overflowX: document.documentElement.scrollWidth > window.innerWidth
  })`);
  console.log('TITLE_CHECK:', JSON.stringify(imgCheck));
  await cdp.shot('01_title');

  // Scroll to nation selection (pick Mongol to verify non-Goryeo protagonist!)
  await cdp.click('[data-action="pick-nation"][data-id="1"]');
  await cdp.eval(`document.getElementById('select-nation').scrollIntoView({behavior:'instant'})`);
  await cdp.shot('02_select_mongol');

  // Start game as Mongol!
  await cdp.click('[data-action="pick-diff"][data-id="0"]');
  await cdp.click('[data-action="start-game"]');
  const mapCheck = await cdp.eval(`({
    cities: document.querySelectorAll('.city-node').length,
    roads: document.querySelectorAll('.map-svg line').length,
    overflowX: document.documentElement.scrollWidth > window.innerWidth
  })`);
  console.log('MAP_CHECK:', JSON.stringify(mapCheck));
  await cdp.shot('03_map');

  // Open Court (Arna!)
  await cdp.click('[data-action="go-tab"][data-tab="court"]');
  const courtCheck = await cdp.eval(`(() => {
    const img = document.querySelector('.court-portrait');
    return { complete: img?.complete, w: img?.naturalWidth, h: img?.naturalHeight, name: document.querySelector('.court-portrait-caption b')?.textContent };
  })()`);
  console.log('COURT_CHECK:', JSON.stringify(courtCheck));
  await cdp.shot('04_court_arna');

  // Boost desire & trigger 19+ Secret Chamber CG (Arna)
  await cdp.eval(`(() => { const s = window.__V2_DEBUG__.getState(); s.heroines[1].desire = 64; s.heroines[1].trust = 55; s.gold = 5000; window.__V2_DEBUG__.setState(s); })()`);
  await cdp.click('[data-action="heroine-night"][data-id="1"]');
  await cdp.shot('05_night_cg_arna');
  await cdp.click('[data-action="night-choose"][data-style="wild"]');
  await cdp.click('[data-action="close-modal"]');

  // Trigger Battle (Mongol attacking Jin!)
  await cdp.click('[data-action="go-tab"][data-tab="battle"]');
  await cdp.click('[data-action="start-battle"]');
  await cdp.click('[data-action="tactic"][data-cmd="공성"]');
  await cdp.shot('06_battle');

  // Win battle → verify Capture Pact modal!
  await cdp.eval(`(() => { const s = window.__V2_DEBUG__.getState(); s.battle.b = 350; s.battle.wall = 0; window.__V2_DEBUG__.setState(s); })()`);
  await cdp.click('[data-action="tactic"][data-cmd="우회"]');
  await cdp.shot('07_capture_pact');
  await cdp.click('[data-action="pact-choice"][data-choice="respect"]');

  // Dynasty screen
  await cdp.click('[data-action="go-tab"][data-tab="dynasty"]');
  await cdp.shot('08_dynasty');

  // Archive / Gallery screen
  await cdp.click('[data-action="go-tab"][data-tab="archive"]');
  await cdp.shot('09_archive');

  // Mobile viewport check (390×844)
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await cdp.click('[data-action="go-tab"][data-tab="map"]');
  const mobCheck = await cdp.eval(`({ overflowX: document.documentElement.scrollWidth > window.innerWidth })`);
  console.log('MOBILE_MAP_CHECK:', JSON.stringify(mobCheck));
  await cdp.shot('10_mobile_map');

  await cdp.click('[data-action="go-tab"][data-tab="court"]');
  await cdp.shot('11_mobile_court');

  // Check Seoyeon 19+ CG too!
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await cdp.eval(`(() => { const s = window.__V2_DEBUG__.getState(); s.heroines[0].open = true; s.heroines[0].desire = 70; s.heroines[0].trust = 65; s.nightAP = 1; s.selectedHeroine = 0; window.__V2_DEBUG__.setState(s); })()`);
  await cdp.click('[data-action="heroine-night"][data-id="0"]');
  await cdp.shot('12_night_cg_seoyeon');

  console.log('ERRORS_COUNT:', cdp.errors.length);
  if (cdp.errors.length) {
    console.error(cdp.errors.join('\n'));
    process.exitCode = 1;
  }
  await cdp.close();
} finally {
  proc.kill();
  await sleep(300);
  try { fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 }); } catch {}
}
