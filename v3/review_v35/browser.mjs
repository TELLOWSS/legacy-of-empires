// 제국의 혈통 V3.0 — 실제 Chrome E2E 검증기 (1920 / 1366 / Steam Deck 1280×800 / 모바일 390×844)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const HTML_PATH = path.resolve(ROOT, '..', '제국의혈통_V3.html');
const OUT_DIR = path.join(ROOT, 'review','evidence');
fs.mkdirSync(OUT_DIR, { recursive: true });

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Users\\user\\AppData\\Local\\ms-playwright\\chromium-1234\\chrome-win64\\chrome.exe',
  'C:\\Users\\user\\AppData\\Local\\ms-playwright\\chromium-1223\\chrome-win64\\chrome.exe',
];
const chromeBin = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!chromeBin) throw new Error('Chrome binary not found');

const port = 9600 + Math.floor(Math.random() * 350);
const userDataDir = path.join(os.tmpdir(), `bloodline_v3_qa_${port}`);
fs.mkdirSync(userDataDir, { recursive: true });

const proc = spawn(chromeBin, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, '--window-size=1366,768', 'about:blank',
], { stdio: 'ignore', windowsHide: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitForJson(url) {
  for (let i = 0; i < 45; i++) {
    try { const r = await fetch(url); if (r.ok) return r.json(); } catch {}
    await sleep(200);
  }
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
  async shot(name, delay = 350) {
    await sleep(delay);
    const { data } = await this.send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
    const fp = path.join(OUT_DIR, name + '.jpg');
    fs.writeFileSync(fp, Buffer.from(data, 'base64'));
    console.log('SHOT:', name + '.jpg', Math.round(fs.statSync(fp).size / 1024) + ' KB');
  }
  async click(selector, delay = 220) {
    const ok = await this.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el || el.disabled) return false; if (typeof el.click === 'function') el.click(); else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return true; })()`);
    if (!ok) throw new Error('Selector not clickable: ' + selector);
    await sleep(delay);
  }
  async overflow() {
    return this.eval('document.documentElement.scrollWidth > window.innerWidth + 1');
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


  const trace = [];
  const log = async (step,extra={}) => {
    const row={step,...await cdp.eval('window.__V3_DEBUG__.getSummary()'),...extra};
    trace.push(row);console.log(row);
    fs.writeFileSync(path.join(OUT_DIR,'browser.json'),JSON.stringify(trace,null,2));
  };
  const hit = async (sel) => await cdp.eval(`Array.from(document.querySelectorAll('${sel}')).map(el=>{
    const r=(el.querySelector('circle')||el).getBoundingClientRect();
    const x=r.x+r.width/2,y=r.y+r.height/2,top=document.elementFromPoint(x,y);
    return {id:el.dataset.id,x,y,ok:!!top&&el.contains(top)&&!el.disabled,cover:top?.getAttribute('class')||top?.nodeName};
  })`);
  async function click(sel){
    let pt=(await hit(sel)).find(z=>z.ok);
    if(!pt){
      await cdp.eval(`document.querySelector('${sel}')?.scrollIntoView({block:'center'})`);await sleep(300);
      pt=(await hit(sel)).find(z=>z.ok);
    }
    if(!pt)throw Error(sel+' blocked: '+JSON.stringify(await hit(sel)));
    const {x,y}=pt;
    for (const type of ['mouseMoved','mousePressed','mouseReleased']) await cdp.send('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1});
    await sleep(320);
  }
  const act=(a,extra='')=>click('[data-act="'+a+'"]'+extra);
  await act('start-game');await sleep(450);
  await log('시작',{targets:await hit('.map-node.atk')});await cdp.shot('01_map');
  for(const [width,height] of [[390,844],[1920,1080],[1280,800],[1366,768]]){
    await cdp.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});
    await cdp.send('Page.reload');await sleep(550);await act('start-game');await sleep(380);
    await log('초기 지도 '+width,{targets:await hit('.map-node.atk')});
    if(width===390)await cdp.shot('02_mobile');
  }
  await act('recruit');await log('징병',{savedTroops:await cdp.eval("JSON.parse(localStorage.bloodline_v3_autosave).nations[0].troops")});
  await act('go-tab','[data-tab=archive]');await act('archive-sub','[data-sub=system]');
  await act('save-slot','[data-slot="0"]');
  await log('슬롯1 저장',{loadButtons:await hit('[data-act=load-key]'),slotTroops:await cdp.eval("JSON.parse(localStorage.bloodline_v3_slot_0).nations[0].troops")});
  await cdp.shot('03_save');
  await cdp.send('Page.reload');await sleep(850);await log('새로고침',{continue:await hit('[data-act=continue-auto]'),slotExists:await cdp.eval("!!localStorage.bloodline_v3_slot_0")});await cdp.shot('04_title');
  await act('start-game');await act('recruit');
  const pts=await hit('.map-node.atk');
  const target=pts.find(x=>x.id==='10'&&x.ok)||pts.find(x=>x.ok);
  if(!target){await log('지도 좌표 클릭 불가, 이후 DOM 클릭');await cdp.click('[data-act=select-city][data-id="10"]');}
  else await act('select-city','[data-id="'+target.id+'"]');
  await act('start-battle');await log('출정');await cdp.shot('05_battle');
  for(let i=0;i<25;i++){
    const b=await cdp.eval('window.__V3_DEBUG__.getState().battle');
    if(!b)break;
    const cmd=b.spirit>=100&&!b.ultUsed?'필살기':b.wall>40?'공성':b.prevCmd==='화살'?'우회':'화살';
    await act('tactic','[data-cmd="'+cmd+'"]');await log(cmd);
  }
  if(await cdp.eval('window.__V3_DEBUG__.getState().modal?.type==="capture"')){
    await cdp.shot('06_treaty');await act('capture-pact','[data-choice=honor]');await act('general-fate','[data-choice=recruit]');await act('close-unbox');
    await log('위무·등용·상자 후');await cdp.shot('07_court');
    await act('talk');await act('banter-pick','[data-pick=a]');await sleep(400);await act('close-modal');
    await log('접견 후',{heroine:await cdp.eval("window.__V3_DEBUG__.getState().heroines[window.__V3_DEBUG__.getState().selectedHeroine]")});
    await act('go-tab','[data-tab=map]');await act('next-season');await log('다음 계절');
  }
  await log('종료',{errors:cdp.errors});cdp.close();
} finally {
  proc.kill();
  await sleep(350);
  if(path.dirname(userDataDir)===os.tmpdir() && path.basename(userDataDir)==='bloodline_v3_qa_'+port) {
    try{fs.rmSync(userDataDir,{recursive:true,force:true,maxRetries:3});}catch{}
  }
}

