import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import { sleep } from './qa_cdp.mjs';

export async function verifyOffline(cdp) {
  const dist = path.join(import.meta.dirname, 'dist');
  const types = { '.js':'text/javascript', '.json':'application/json', '.html':'text/html; charset=utf-8',
    '.woff2':'font/woff2', '.jpg':'image/jpeg', '.webp':'image/webp', '.png':'image/png', '.ogg':'audio/ogg' };
  const files = fs.readdirSync(dist, { recursive:true }).map(f=>f.replaceAll('\\','/'))
    .filter(f => types[path.extname(f)] && f !== 'sw.js');
  const server = http.createServer((req,res) => {
    const file = req.url.split('?')[0].slice('/game/'.length);
    if (req.url === '/favicon.ico') { res.writeHead(204).end(); return; }
    if (!req.url.startsWith('/game/') || !(file === 'sw.js' || files.includes(file))) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type':types[path.extname(file)], 'Cache-Control':'no-store' });
    res.end(fs.readFileSync(path.join(dist,file)));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/game/';
  try {
    await cdp.send('Page.navigate', {url:base + 'index.html'});
    for (let i=0; i<100; i++) {
      await sleep(150);
      if (await cdp.eval('!!navigator.serviceWorker?.controller')) break;
    }
    assert.ok(await cdp.eval('!!navigator.serviceWorker?.controller'), 'service worker did not activate');
    const cached = await cdp.eval(`(async()=>{
      const cache = await caches.open((await caches.keys()).find(k=>k.startsWith('bloodline:'+location.origin+'/game/:')));
      return (await cache.keys()).map(r=>new URL(r.url).pathname.slice(6));
    })()`);
    assert.deepEqual(cached.sort(), files.sort());
  } finally {
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
  // No HTTP server, no previously visited CGs, and no browser HTTP cache.
  await cdp.send('Network.enable');
  await cdp.send('Network.clearBrowserCache');
  await cdp.send('Page.navigate', {url:base + '?offline'});
  await sleep(750);
  assert.ok(await cdp.eval("!!document.querySelector('[data-act=confirm-age]')"), 'offline launch failed');
  const report = await cdp.eval(`(async()=>{
    const bytes={}; let images=0;
    for (const f of ${JSON.stringify(files)}) {
      const response=await fetch(f);
      if(!response.ok) throw Error(f);
      const data=await response.blob();
      bytes[f]=data.size;
      if (data.type.startsWith('image/')) { (await createImageBitmap(data)).close(); images++; }
    }
    const fonts=await Promise.all([...document.fonts].map(f=>f.load()));
    return { bytes, images, loadedFonts:fonts.filter(f=>f.status==='loaded').length };
  })()`);
  for (const file of files) assert.equal(report.bytes[file], fs.statSync(path.join(dist,file)).size, file);
  assert.equal(report.loadedFonts,3);
  assert.ok(report.images >= 29);
  await cdp.click('[data-act=confirm-age]');
  await cdp.checkAudio('title');
  await cdp.click('[data-act=start-game]');
  await cdp.checkAudio('map');
  assert.equal(await cdp.eval('window.__V3_DEBUG__.getSummary().tab'), 'map');
  for (const id of [1, 2, 0]) {
    for (const pick of ['a', 'b']) {
      await cdp.eval('window.__V3_DEBUG__.forceUnlockHeroineNight(' + id + ')');
      if (id === 1 && pick === 'a') await cdp.checkAudio('court', 'h1_home');
      await cdp.click('[data-act=talk]');
      await cdp.checkAudio('court', id === 0 ? undefined : 'h' + id + '_talk');
      await cdp.click('[data-act=banter-pick][data-pick=' + pick + ']');
      await cdp.checkAudio('court', 'h' + id + '_talk_' + pick);
      await cdp.click('[data-act=close-modal]');
    }
  }
  for (const id of [0,1,2,3]) {
    await cdp.eval('window.__V3_DEBUG__.getState().pendingCaptureMeta=' + JSON.stringify({cityId:id*4,heroineId:id,lootGold:1100,entry:'open'}));
    await cdp.eval('window.__V3_DEBUG__.forceCapitalFall(' + (4 * id) + ')');
    const audio = await cdp.eval('window.__V3_DEBUG__.getAudio()');
    assert.ok(!audio.voice && !audio.scene && !audio.synth);
    await cdp.click('[data-act=capital-fall-next]');
    await cdp.click('[data-fall=skip]');
    await cdp.checkAudio('court', ['h0_captured','h1_captured','h2_talk',undefined][id]);
    assert.ok(await cdp.eval('document.querySelector(".fall-meeting blockquote").textContent.length > 12'));
  }
  console.log('OFFLINE AUDIO: 11 recorded lines, both dialogue branches and unvoiced scenes passed');
  console.log('OFFLINE: server stopped, files', files.length, 'decoded images', report.images, 'fonts', report.loadedFonts, 'game started');
}
