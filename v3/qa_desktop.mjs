// Packaged Windows smoke test. Never use the player's profile or a live Steam account.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import assert from 'node:assert/strict';
import { CDP, sleep } from './qa_cdp.mjs';

const exe = path.resolve(import.meta.dirname, process.argv[2] || 'steam/dist/priority-a/Legacy of Empires 3.6.0.exe');
assert.ok(fs.existsSync(exe), exe);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'bloodline-desktop-'));
const sock = net.createServer();
await new Promise(resolve => sock.listen(0,'127.0.0.1',resolve));
const {port} = sock.address();
await new Promise(resolve => sock.close(resolve));
const env = { ...process.env, APPDATA:profile, LOCALAPPDATA:profile, STEAM_APP_ID:'0', SteamAppId:'0' };
delete env.ELECTRON_RUN_AS_NODE;
const proc = spawn(exe,[`--user-data-dir=${profile}`,`--remote-debugging-port=${port}`],
  {env, windowsHide:true, stdio:'ignore'});
let cdp;
try {
  for (let i=0; i<160; i++) {
    await sleep(250);
    if (proc.exitCode !== null) throw Error('Desktop exited early: '+proc.exitCode);
    const targets = await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json()).catch(()=>[]);
    const page = targets.find(t=>t.type==='page' && t.url.endsWith('/game/index.html'));
    if (page) { cdp=new CDP(page.webSocketDebuggerUrl); break; }
  }
  assert.ok(cdp,'packaged game window missing');
  await cdp.ready;
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await sleep(900);
  assert.equal(await cdp.eval('typeof window.STEAM_BRIDGE?.cloudLoad'), 'function');
  assert.equal(await cdp.eval('(async()=> (await window.STEAM_BRIDGE.isSteamAvailable()).available)()'),false);
  await cdp.click('[data-act=confirm-age]');
  const audioPilot = await cdp.eval('!!window.BLOODLINE_AUDIO');
  if (audioPilot) await cdp.checkAudio('title');
  await cdp.click('[data-act=toggle-audio]');
  await cdp.click('[data-act=start-game]');
  await cdp.click('[data-act=recruit]');
  const summary=await cdp.eval('window.__V3_DEBUG__.getSummary()');
  assert.equal(summary.troops,4749);
  await cdp.click('[data-act=go-tab][data-tab=archive]');
  await cdp.click('[data-act=archive-sub][data-sub=system]');
  await cdp.click('[data-act=save-slot][data-slot="0"]');
  const keys=['bloodline_v3_slot_0','bloodline_v3_autosave'];
  for (const key of keys) {
    const raw=await cdp.eval('window.STEAM_BRIDGE.cloudLoad("'+key+'")');
    assert.equal(JSON.parse(raw).nations[0].troops,summary.troops);
    assert.ok(fs.readdirSync(profile,{recursive:true}).some(f=>f.endsWith(key+'.json')));
    await cdp.eval('localStorage.removeItem("'+key+'")');
  }
  await cdp.send('Page.reload');
  await sleep(1200);
  for (const key of keys) assert.equal(await cdp.eval('JSON.parse(localStorage.getItem("'+key+'")).nations[0].troops'),summary.troops);
  assert.equal(await cdp.eval('JSON.parse(localStorage.bloodline_v3_audio).enabled'),false);
  await cdp.click('[data-act=continue-auto]');
  assert.equal(await cdp.eval('window.__V3_DEBUG__.getSummary().troops'),summary.troops);
  if (audioPilot) {
    await cdp.click('[data-act=toggle-audio]');
    await cdp.checkAudio('map');
    await cdp.click('[data-act=go-tab][data-tab=archive]');
    await cdp.click('[data-act=archive-sub][data-sub=system]');
    if (await cdp.eval('!!document.querySelector("[data-act=preview-conquest]")')) {
      await cdp.click('[data-act=preview-conquest]');
      await cdp.checkAudio('court','h2_talk',6000);
      await cdp.click('[data-fall=exit]');
      await cdp.checkAudio('map');
      console.log('DESKTOP CONQUEST PASS');
    }
    await cdp.eval('window.__V3_DEBUG__.forceUnlockHeroineNight(2)');
    await cdp.click('[data-act=talk]');
    await cdp.checkAudio('court', 'h2_talk');
    console.log('DESKTOP AUDIO PASS');
  }
  // Hidden Electron windows can defer image.decode() until the next paint.
  const loaded = await cdp.eval(`Promise.all(Object.values(window.ASSETS).flatMap(bucket => Object.values(bucket)).map(src =>
    new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => createImageBitmap(image).then(bitmap => {
        resolve(bitmap.width > 0 && bitmap.height > 0);
        bitmap.close();
      }, reject);
      image.onerror = () => reject(new Error(src));
      image.src = src;
    })))`);
  assert.ok(loaded.length >= 28, `Expected >=28 assets, got ${loaded.length}`);
  assert.ok(loaded.every(Boolean));
  assert.deepEqual(cdp.errors,[]);
  console.log('DESKTOP PASS',path.basename(exe), `${loaded.length} game images, mute, IPC, cold autosave + slot recovery, continue`,summary.troops);
} finally {
  if (cdp) { await cdp.send('Page.close').catch(()=>{}); cdp.close(); }
  for (let i=0;i<40 && proc.exitCode===null;i++) await sleep(200);
  if (proc.exitCode===null) proc.kill();
  fs.rmSync(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200});
}
