// 제국의 혈통 V2.5 — 전체 시네마틱 · 전투 VFX · 반응형 Chrome 검증기
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname);
const HTML_PATH = path.resolve(ROOT, '..', '제국의혈통_V2.html');
const OUT_DIR = path.join(ROOT, 'qa_shots_v25');
fs.mkdirSync(OUT_DIR, { recursive: true });

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Users\\user\\AppData\\Local\\ms-playwright\\chromium-1234\\chrome-win64\\chrome.exe',
  'C:\\Users\\user\\AppData\\Local\\ms-playwright\\chromium-1223\\chrome-win64\\chrome.exe',
];
const chromeBin = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!chromeBin) throw new Error('Chrome not found');

const port = 9550 + Math.floor(Math.random() * 350);
const userDataDir = path.join(os.tmpdir(), `bloodline_v25_qa_${port}`);
fs.mkdirSync(userDataDir, { recursive: true });

const proc = spawn(chromeBin, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, '--window-size=1366,768', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitForJson(url) {
  for (let i = 0; i < 40; i++) { try { const r = await fetch(url); if (r.ok) return r.json(); } catch {} await sleep(200); }
  throw new Error('CDP timeout');
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0; this.pending = new Map(); this.errors = [];
    this.ready = new Promise((res, rej) => { this.ws.addEventListener('open', res); this.ws.addEventListener('error', rej); });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { res, rej } = this.pending.get(msg.id); this.pending.delete(msg.id);
        if (msg.error) rej(new Error(JSON.stringify(msg.error))); else res(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        this.errors.push('EXCEPTION: ' + (msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text));
      } else if (msg.method === 'Console.messageAdded' && msg.params.message?.level === 'error') {
        this.errors.push('CONSOLE_ERR: ' + msg.params.message.text);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id; this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => this.pending.set(id, { res, rej }));
  }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error('Eval error: ' + JSON.stringify(r.exceptionDetails));
    return r.result?.value;
  }
  async shot(name, delay = 360) {
    await sleep(delay);
    const { data } = await this.send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    const fp = path.join(OUT_DIR, name + '.jpg');
    fs.writeFileSync(fp, Buffer.from(data, 'base64'));
    console.log('SHOT:', name + '.jpg', Math.round(fs.statSync(fp).size / 1024) + ' KB');
  }
  async click(selector, delay = 220) {
    const ok = await this.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el || el.disabled) return false; el.click(); return true; })()`);
    if (!ok) throw new Error('Selector not clickable: ' + selector);
    await sleep(delay);
  }
  close() { this.ws.close(); }
}

try {
  await waitForJson(`http://127.0.0.1:${port}/json/version`);
  const list = await waitForJson(`http://127.0.0.1:${port}/json/list`);
  const cdp = new CDP((list.find((t) => t.type === 'page') || list[0]).webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Console.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: pathToFileURL(HTML_PATH).href });
  await sleep(650);

  // 1) Nation selection verifying dignified Jin seal (Yeonhwa)
  await cdp.click('[data-action="pick-nation"][data-id="1"]');
  await cdp.eval(`document.getElementById('select-nation').scrollIntoView({behavior:'instant'})`);
  await cdp.shot('01_select_yeonhwa_fixed');

  // 2) Start as Mongol -> open Court -> Talk 2-choice cinematic
  await cdp.click('[data-action="start-game"]');
  await cdp.click('[data-action="go-tab"][data-tab="court"]');
  await cdp.shot('02_court_live_fx');

  await cdp.click('[data-action="heroine-talk"][data-id="1"]');
  await cdp.shot('03_cine_talk_choice');
  await cdp.click('[data-action="banter-choice"][data-pick="a"]');
  await cdp.shot('04_cine_talk_result');
  await cdp.click('[data-action="close-modal"]');

  // 3) Reset night AP & test Bribe stamp cinematic
  await cdp.eval(`(() => { const s = window.__V2_DEBUG__.getState(); s.nightAP = 1; s.gold = 9000; window.__V2_DEBUG__.setState(s); })()`);
  await cdp.click('[data-action="heroine-bribe"][data-id="1"]');
  await cdp.shot('05_cine_bribe_stamp');
  await cdp.click('[data-action="close-modal"]');

  // 4) Reset night AP & test Feast cinematic
  await cdp.eval(`(() => { const s = window.__V2_DEBUG__.getState(); s.nightAP = 1; s.heroines[0].open = true; s.heroines[0].married = true; window.__V2_DEBUG__.setState(s); })()`);
  await cdp.click('[data-action="heroine-feast"][data-id="1"]');
  await cdp.shot('06_cine_feast_jealous');
  await cdp.click('[data-action="banter-choice"][data-pick="a"]');
  await cdp.click('[data-action="close-modal"]');

  // 5) Secret 19+ chamber (wait past blackout curtain wipe 1.2s!)
  await cdp.eval(`(() => { const s = window.__V2_DEBUG__.getState(); s.nightAP = 1; s.heroines[1].desire = 78; s.heroines[1].trust = 74; window.__V2_DEBUG__.setState(s); })()`);
  await cdp.click('[data-action="heroine-night"][data-id="1"]');
  await cdp.shot('07_cine_night_revealed', 1350);
  await cdp.click('[data-action="night-choose"][data-style="wild"]');
  await cdp.shot('08_cine_night_aftermath', 1350);
  await cdp.click('[data-action="close-modal"]');

  // 6) Royal marriage cinematic
  await cdp.eval(`(() => { const s = window.__V2_DEBUG__.getState(); s.nightAP = 1; s.heroines[1].desire = 82; s.heroines[1].trust = 78; window.__V2_DEBUG__.setState(s); })()`);
  await cdp.click('[data-action="heroine-marry"][data-id="1"]');
  await cdp.shot('09_cine_marry_stamp');
  await cdp.click('[data-action="close-modal"]');

  // 7) Battle siege VFX + wall blocks + dmg pop
  await cdp.click('[data-action="go-tab"][data-tab="battle"]');
  await cdp.click('[data-action="start-battle"]');
  await cdp.click('[data-action="tactic"][data-cmd="공성"]', 120);
  await cdp.shot('10_battle_siege_vfx', 140);

  // 8) Battle duel VS banner
  await cdp.click('[data-action="tactic"][data-cmd="일기토"]', 120);
  await cdp.shot('11_battle_duel_vfx', 180);

  // 9) Mobile 390×844 & 1920×1080 overflow check
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  const deskWide = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth`);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  const mobOver = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth`);
  console.log('OVERFLOW_CHECK:', JSON.stringify({ wide1920: deskWide, mobile390: mobOver }));
  await cdp.shot('12_mobile_battle');

  console.log('ERRORS_COUNT:', cdp.errors.length);
  if (cdp.errors.length || deskWide || mobOver) {
    console.error(cdp.errors.join('\n'));
    process.exitCode = 1;
  }
  cdp.close();
} finally {
  proc.kill();
  await sleep(300);
  try { fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 }); } catch {}
}
