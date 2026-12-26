import fs from 'node:fs';
import path from 'node:path';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function waitForJson(url) {
  for (let i = 0; i < 45; i++) {
    try { const r = await fetch(url); if (r.ok) return r.json(); } catch {}
    await sleep(200);
  }
  throw new Error('CDP timeout');
}

export class CDP {
  constructor(wsUrl, outDir) { this.outDir = outDir;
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
  async eval(expr, userGesture = false) {
    const r = await this.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true, userGesture });
    if (r.exceptionDetails) throw new Error('Eval error: ' + JSON.stringify(r.exceptionDetails));
    return r.result?.value;
  }
  async shot(name, delay = 350) {
    await sleep(delay);
    const { data } = await this.send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
    const fp = path.join(this.outDir, name + '.jpg');
    fs.writeFileSync(fp, Buffer.from(data, 'base64'));
    console.log('SHOT:', name + '.jpg', Math.round(fs.statSync(fp).size / 1024) + ' KB');
  }
  async click(selector, delay = 220) {
    const ok = await this.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el || el.disabled) return false; if (typeof el.click === 'function') el.click(); else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return true; })()`, true);
    if (!ok) throw new Error('Selector not clickable: ' + selector);
    await sleep(delay);
  }
  async checkAudio(scene, voice, timeout = 2400) {
    const end = Date.now() + timeout;
    let a;
    do {
      a = await this.eval('window.__V3_DEBUG__.getAudio()');
      const gain = !scene ? 0 : voice ? 0.19 : 0.38;
      if (a.scene === scene && a.voice === voice && !a.synth && a.state === 'running' &&
          a.time > 0 && Math.abs(a.gain - gain) < 0.01) return;
      await sleep(80);
    } while (Date.now() < end);
    throw Error('Audio expected ' + [scene, voice] + ', got ' + JSON.stringify(a));
  }
  async overflow() {
    return this.eval('document.documentElement.scrollWidth > window.innerWidth + 1');
  }
  close() { this.ws.close(); }
}


