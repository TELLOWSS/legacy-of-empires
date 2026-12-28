// 제국의 혈통 V3.0 — 실제 Chrome E2E 검증기 (1920 / 1366 / Steam Deck 1280×800 / 모바일 390×844)
import { CDP, sleep, waitForJson } from './qa_cdp.mjs';
import { verifyOffline } from './qa_offline.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname);
const HTML_PATH = path.resolve(ROOT, '..', '제국의혈통_V3.html');
const OUT_DIR = path.join(ROOT, 'qa_shots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const CHROME_CANDIDATES = [
  process.env.CHROME_BIN,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Users\\user\\AppData\\Local\\ms-playwright\\chromium-1234\\chrome-win64\\chrome.exe',
  'C:\\Users\\user\\AppData\\Local\\ms-playwright\\chromium-1223\\chrome-win64\\chrome.exe',
].filter(Boolean);
const chromeBin = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!chromeBin) throw new Error('Chrome binary not found');

const port = 9600 + Math.floor(Math.random() * 350);
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "bloodline_v3_qa_"));


const proc = spawn(chromeBin, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  ...(process.platform === 'linux' ? ['--no-sandbox', '--disable-dev-shm-usage'] : []),
  `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, '--window-size=1366,768', 'about:blank',
], { stdio: 'ignore', windowsHide: true });

try {
  await waitForJson(`http://127.0.0.1:${port}/json/version`);
  const list = await waitForJson(`http://127.0.0.1:${port}/json/list`);
  const cdp = new CDP((list.find((t) => t.type === 'page') || list[0]).webSocketDebuggerUrl, OUT_DIR);
  await cdp.ready;
  await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Console.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: pathToFileURL(HTML_PATH).href });
  await sleep(650);
  if (cdp.errors.length) throw new Error(cdp.errors.join('\n'));

  // 0. 19+ 성인 확인 게이트 검증
  await cdp.shot('00_age_gate_19plus', 250);
  await cdp.click('[data-act="confirm-age"]');

  // 1. Title East & West
  await cdp.shot('01_title_east');
  await cdp.checkAudio('title');
  await cdp.click('[data-act="title-region"][data-region="west"]');
  await cdp.click('[data-act="pick-nation"][data-id="7"]'); // 비잔티움
  await cdp.shot('02_title_west');

  // 1.5 Quick 30-second Tutorial Guide modal from Title
  await cdp.click('[data-act="open-tut-guide"]');
  await cdp.shot('tut_00_quick_guide', 250);
  assert.equal(await cdp.overflow(), false, 'Quick guide overflow on desktop');
  await cdp.click('[data-act="close-tut-guide"]');

  // Switch back to East (고려) to verify Fog-of-War first
  await cdp.click('[data-act="title-region"][data-region="east"]');
  await cdp.click('[data-act="pick-nation"][data-id="0"]');
  await cdp.click('[data-act="start-game"]');
  assert.equal(await cdp.eval('!!document.querySelector(".tut-strip") && !!document.querySelector(".tut-spot-ring") && !!document.querySelector(".tut-bubble")'), true, 'Tutorial spotlight ring + bubble missing on new game');
  await cdp.shot('03_map_fog');
  await cdp.checkAudio('map');

  // 2. Reveal West Frontier (40 cities!) & inspect Diplomacy Council
  await cdp.click('[data-act="reveal-west"]');
  await cdp.shot('04_map_eurasia_revealed');
  await cdp.click('[data-act="open-diplo"]');
  await cdp.shot('04b_diplomacy_council', 260);
  await cdp.click('[data-act="close-modal"]');
  await cdp.click('[data-act="open-help"]');
  await cdp.shot('04c_help_shortcuts', 240);
  await cdp.click('[data-act="close-modal"]');

  // 3. Battle with live formation Canvas + Arrow Volley + Greek Fire + Commander Ultimate!
  await cdp.eval('window.__V3_DEBUG__.forceEquipGreekFire()');
  await cdp.click('[data-act="select-city"][data-id="10"]'); // 요양 (adjacent to 의주)
  await cdp.click('[data-act="start-battle"]');
  await cdp.click('[data-act="tactic"][data-cmd="화살"]', 80);
  await cdp.shot('05_battle_canvas_volley', 100);
  await cdp.checkAudio('battle');
  await cdp.eval('window.__V3_DEBUG__.getState().battle && (window.__V3_DEBUG__.getState().battle.spirit = 100)');
  await cdp.click('[data-act="tactic"][data-cmd="공성"]', 80);
  await cdp.shot('05b_battle_greekfire_fx', 100);
  await cdp.eval('window.__V3_DEBUG__.getState().battle && (window.__V3_DEBUG__.getState().battle.spirit = 100)');
  await cdp.click('[data-act="tactic"][data-cmd="필살기"]', 80);
  await cdp.shot('05c_battle_ult_cutin', 110);

  // Retreat to show other tabs cleanly
  await cdp.click('[data-act="retreat"]');

  // 3.5 Named General Fate capture modal
  await cdp.eval("window.__V3_DEBUG__.forceGeneralFate('완안진', 2)");
  await cdp.shot('05d_general_fate_modal', 300);
  await cdp.click('[data-act="general-fate"][data-choice="recruit"]');

  // 3.6 V3.6 Capital Fall Cutscene, Incoming Siege, Heir Youth, Royal Decree Autopilot
  await cdp.eval('window.__V3_DEBUG__.forceCapitalFall(8)');
  await cdp.shot('05e_capital_fall_cutscene', 320);
  await cdp.click('[data-act="capital-fall-next"]');
  await cdp.eval('window.__V3_DEBUG__.forceIncomingSiege(0, 2)');
  await cdp.shot('05f_incoming_siege', 260);
  await cdp.eval('window.__V3_DEBUG__.forceHeirYouth()');
  await cdp.shot('05g_heir_youth', 260);
  await cdp.eval('window.__V3_DEBUG__.forceDecreeModal()');
  await cdp.shot('05h_royal_decree_autopilot', 260);
  await cdp.click('[data-act="close-modal"]');

  // 4. Court 4-axis SVG diamond + Full-bleed Arrival Cinematic!
  await cdp.eval('window.__V3_DEBUG__.forceUnlockHeroineNight(0)');
  await cdp.shot('06_court_diamond', 350);
  await cdp.click('[data-act="talk"]', 450);
  await cdp.shot('06b_court_banter_cinematic', 380);
  await cdp.checkAudio('court');
  await cdp.click('[data-act="banter-pick"][data-pick="a"]', 100);
  await cdp.checkAudio('court', 'h0_talk_a');
  await cdp.shot('06c_court_banter_reaction', 320);
  await cdp.click('[data-act="close-modal"]');

  // 5. Loot Unboxing cinematic
  await cdp.eval("window.__V3_DEBUG__.forceLootUnbox('wp_greekfire', 0)");
  await cdp.shot('07_unbox_loot', 450);
  await cdp.click('[data-act="close-unbox"]');

  // 6. Night 19+ blackout CG
  await cdp.eval('window.__V3_DEBUG__.forceUnlockHeroineNight(0)');
  await cdp.click('[data-act="night"]');
  await cdp.shot('08_night_cg', 750);
  await cdp.click('[data-act="night-pick"][data-style="tender"]', 650);
  await cdp.click('[data-act="close-modal"]');

  // 7. Dynasty Bloodline SVG Tree + Relic Vault
  await cdp.click('[data-act="go-tab"][data-tab="dynasty"]');
  await cdp.shot('09_dynasty_tree_vault', 350);

  // 8. Archive 3-channel audio mixer & rollback
  await cdp.click('[data-act="go-tab"][data-tab="archive"]');
  await cdp.click('[data-act="archive-sub"][data-sub="system"]');
  await cdp.shot('10_archive_audio_mixer', 300);
  const beforePreview = await cdp.eval('JSON.stringify(window.__V3_DEBUG__.getState())');
  await cdp.click('[data-act=preview-conquest]', 50);
  await cdp.shot('fall_breach', 470);
  await cdp.shot('fall_title', 1040);
  await cdp.checkAudio('court', 'h2_talk', 5000);
  await cdp.shot('fall_preview', 550);
  await cdp.click('[data-fall=exit]');
  assert.equal(await cdp.eval('JSON.stringify(window.__V3_DEBUG__.getState())'), beforePreview);
  for (const key of ['h1_talk', 'h2_talk', 'h0_talk_a']) {
    await cdp.click('[data-clip="' + key + '"]');
    await cdp.checkAudio('map', key);
  }
  await cdp.checkAudio('map', undefined, 5500);
  await cdp.click('[data-clip=h1_talk]');
  await cdp.click('[data-act=toggle-audio]');
  await cdp.checkAudio(undefined);
  await cdp.click('[data-act=toggle-audio]');
  await cdp.checkAudio('map');
  console.log('AUDIO: four loops, text-only skip, dialogue, preview, duck, restore and mute passed');

  // 9. Overflow checks across 4 viewports!
  await cdp.click('[data-act="go-tab"][data-tab="map"]');
  const over1366 = await cdp.overflow();

  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await sleep(250);
  const over1920 = await cdp.overflow();

  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(250);
  const over1280 = await cdp.overflow();
  await cdp.shot('11_steamdeck_map', 250);

  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(260);
  const over390 = await cdp.overflow();
  // Test mobile region jump button too!
  await cdp.click('[data-act="jump-region"][data-region="east"]');
  await cdp.shot('12_mobile_map_compact', 260);
  await cdp.click('[data-act="toggle-ins"]');
  await cdp.shot('13_mobile_map_expanded', 240);
  await cdp.click('[data-act="toggle-ins"]');

  // Mobile Tutorial restart & layout check
  await cdp.click('[data-act="open-help"]');
  await cdp.click('[data-act="restart-tut"]');
  await cdp.shot('tut_01_mobile_strip', 260);
  assert.equal(await cdp.overflow(), false, 'Tutorial strip overflow on mobile 390px');
  await cdp.click('[data-act="open-tut-guide"]');
  await cdp.shot('tut_02_mobile_guide', 240);
  assert.equal(await cdp.overflow(), false, 'Quick guide overflow on mobile 390px');
  await cdp.click('[data-act="close-tut-guide"]');
  await cdp.click('[data-act="skip-tut"]');
  console.log('TUTORIAL: V7.3 guide modal, live spotlight, mobile strip, restart and skip passed');

  // Mobile Court & Royal Decree modal
  await cdp.click('[data-act="go-tab"][data-tab="court"]');
  const over390Court = await cdp.overflow();
  await cdp.shot('14_mobile_court', 280);
  await cdp.click('[data-act="open-decree"]');
  const over390Decree = await cdp.overflow();
  await cdp.shot('14b_mobile_decree', 260);
  await cdp.click('[data-act="close-modal"]');

  // Mobile Battle
  await cdp.eval('window.__V3_DEBUG__.getState().dayAP = 2; window.__V3_DEBUG__.getState().food = 9000; window.__V3_DEBUG__.getState().nations[0].troops = 4500;');
  await cdp.click('[data-act="go-tab"][data-tab="map"]');
  await cdp.click('[data-act="select-city"][data-id="10"]');
  await cdp.click('[data-act="start-battle"]');
  await cdp.click('[data-act="tactic"][data-cmd="화살"]', 80);
  const over390Battle = await cdp.overflow();
  await cdp.shot('15_mobile_battle', 120);

  // Return to title & test Persistent Meta-Gallery across sessions!
  await cdp.click('[data-act="retreat"]');
  await cdp.eval(`document.querySelector('[data-act="close-report"]')?.click()`);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await cdp.click('[data-act="go-tab"][data-tab="archive"]');
  await cdp.click('[data-act="archive-sub"][data-sub="system"]');
  await cdp.click('[data-act="to-title"]');
  await cdp.click('[data-act="open-meta-gallery"]');
  await cdp.shot('16_title_meta_gallery', 300);
  await cdp.click('[data-act="close-meta-gallery"]');
  await cdp.click('[data-act="toggle-lang"]');
  await cdp.shot('17_en_title_i18n', 250);
  await cdp.click('[data-act="toggle-lang"]');

  // Play out the final siege turn through the real UI, then resolve exactly one pact.
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await cdp.click('[data-act=start-game]');
  await cdp.eval('window.__V3_DEBUG__.getState().warFirst = false');
  await cdp.click('[data-act=select-city][data-id="10"]');
  await cdp.click('[data-act=start-battle]');
  await cdp.checkAudio('battle');
  await cdp.eval('Object.assign(window.__V3_DEBUG__.getState().battle,{wall:5,b:301,em:1})');
  await cdp.click('[data-act=tactic][data-cmd="공성"]');
  assert.equal(await cdp.eval("document.querySelector('.conquest')?.dataset.entry"), 'breach');
  const breachAudio = await cdp.eval('window.__V3_DEBUG__.getAudio()');
  assert.ok(!breachAudio.voice && !breachAudio.scene && !breachAudio.synth, 'Expected breach silence, got: ' + JSON.stringify(breachAudio));
  await cdp.checkAudio('court','h2_talk',6000);
  await cdp.shot('fall_choice',600);
  await cdp.send('Emulation.setDeviceMetricsOverride', {width:390,height:844,deviceScaleFactor:1,mobile:true});
  await cdp.shot('fall_mobile',420);
  assert.equal(await cdp.overflow(),false);
  const gold = await cdp.eval('window.__V3_DEBUG__.getState().gold');
  await cdp.click('[data-act=capture-pact][data-choice=bargain]');
  assert.equal(await cdp.eval('window.__V3_DEBUG__.getState().gold'),gold+250);
  assert.equal(await cdp.eval('window.__V3_DEBUG__.getState().heroines[2].pactStep'),3);
  assert.equal(await cdp.eval('window.__V3_DEBUG__.getAudio().voice'),undefined);
  await cdp.send('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
  console.log('CONQUEST: archive preview unchanged, live siege, silence, voice, pact and cleanup passed');
  await verifyOffline(cdp);
  console.log('OVERFLOW:', JSON.stringify({ over1920, over1366, over1280, over390, over390Court, over390Decree, over390Battle }));
  console.log('ERRORS_COUNT:', cdp.errors.length);
  if (cdp.errors.length || over1920 || over1366 || over1280 || over390 || over390Court || over390Decree || over390Battle) {
    if (cdp.errors.length) console.error(cdp.errors.join('\n'));
    process.exitCode = 1;
  }
  cdp.close();
} finally {
  proc.kill();
  await sleep(300);
  try { fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 }); } catch {}
}

