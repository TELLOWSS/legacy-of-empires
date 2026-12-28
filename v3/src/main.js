// 제국의 혈통 V3.0 — 메인 컨트롤러 (이벤트 위임 · 타이프라이터 · 줌/팬 · 핫키 · 5턴 되감기 · 90초 코치마크)
import { NATIONS } from './data/world.js';
import { getBanterScene } from './data/heroines.js';
import {
  createInitialState, yearSeason, pushLog, loadFromKey, saveToSlot, deleteSlotKey,
  autoSave, backupAutoSave, validateState, migrateState, serializeState, rollbackTurn, getOwnedCities, getAttackableTargets,
  loadMeta, syncMetaFromState, setFavoriteTitleCg, restoreCloudSaves, APP_VERSION,
} from './engine/state.js';
import { sound } from './engine/audio.js';
import { doRecruit, doRecruitUnit, moveGarrison, doFarm, doTrade, doFortify, doEnvoy, doAlliance, doBreakAlliance, doSowDiscord, doTruce, doGrandBanquet, doHireMercenaries, doUpgradeWonder, resolveRaidDefense, resolveIncomingSiege, revealWestFrontier, setTax, pacifyCity, applySeasonEventChoice, nextSeason } from './engine/economy.js';
import { startBattle, executeTactic, executeGambit, executeCustomLanes, executeAutoRound, autoResolveBattle, applyFormation, setLaneOrder, unifyLanes, retreatBattle, resolveGateChoice, resolveGeneralFate, proceedAfterCapitalFall, openHeroineFromReport } from './engine/combat.js';
import { ensureV6State, setCitySpec, unlockDoctrine, assignCommander, assignGovernor, getOwnedGeneralRoster, rallyToFrontline } from './engine/v6.js';
import { resolveCapturePact, talkHeroine, feastHeroine, resolveBanterChoice, bribeHeroine, enterNightChamber, chooseNightOutcome, marryHeroine, conceiveHeir, resolveScandal, startHeroineArc, resolveHeroineArc } from './engine/relationship.js';
import { resolveYeonhwaPromise, resolveHeroinePromise, getActivePromiseSummary } from './engine/promises.js';
import { getLang, setLang, t } from './data/i18n.js';
import { equipWeapon, useTool, giftHeroine } from './engine/relics.js';
import { educateHeir, sponsorHeir, appointHeir, triggerManualSuccession, executeSuccession, fastForwardToEvent, resolveHeirYouthEvent } from './engine/dynasty.js';
import { ensureAutopilot, stepAutopilot } from './engine/autoPilot.js';
import { haptic, startGamepadLoop, getOrientMode, applyOrientLock, toggleFullscreen, bindOrientAutoSync } from './engine/platform.js';
import { ico } from './ui/icons.js';
import { renderTitleView } from './ui/titleView.js';
import { renderMapView } from './ui/mapView.js';
import { renderBattleView } from './ui/battleView.js';
import { triggerBattleFx, stopBattleFx, syncBattlefieldState } from './ui/battleFx.js';
import { syncCineFx, stopCineFx } from './ui/cineFx.js';
import { renderCourtView } from './ui/courtView.js';
import { renderDynastyView } from './ui/dynastyView.js';
import { renderArchiveView } from './ui/archiveView.js';
import { renderModalOverlay } from './ui/modals.js';
import { renderTutorialStrip, applyTutorialSpotlight, clearTutorialOverlay, locateTutorialTarget, onTutAction, resetTutorial } from './ui/tutorial.js';
import { showConquest } from './ui/conquest.js';

let S = null;
let conquest = null;
const UI = {
  pickNation: 0,
  pickDiff: 1,
  rulerInput: '',
  titleRegion: 'east',
  showTitleOpts: false,
  favoriteTitleCg: loadMeta().favoriteTitleCg ?? null,
  showMetaGallery: false,
  showQuickGuide: false,
  metaReplay: null, // { heroineId, step, style }
  helpReturnModal: null, // P0-2 모달 보호 스택
  ageConfirmed: (typeof localStorage !== 'undefined' && localStorage.getItem('bloodline_v3_age_ok') === '1'),
  mobileInsOpen: false,
  moveFromCity: null,
  mapVT: { zoom: 1, panX: 0, panY: 0 },
};

let toastTimer = null;
let typeTimer = null;
let apTimer = null;
let apPaused = false;
let lastWatchCaption = '';
let lastRenderedTab = null;
let lastModalSig = '';
let activeTypeText = '';
let activeTypeEl = null;

function stopApTimer() {
  if (apTimer) { clearTimeout(apTimer); apTimer = null; }
}

function getAutopilotDelayMs(ap) {
  const isWatch = ap.mode === 'watch';
  const hasStoryModal = !!(S?.modal && ['cine_banter', 'cine_arc', 'night', 'capture', 'capture_reunion', 'capital_fall', 'scandal', 'general_fate', 'unbox', 'event', 'heir_youth', 'throne', 'gate_choice', 'victory', 'coronation', 'incoming_siege'].includes(S.modal.type));
  const inBattle = !!(S?.battle && S.activeTab === 'battle');
  if (isWatch) {
    // Cinematic drama pacing: generous reading time for dialogue/modals, full animation time for battles
    const base = hasStoryModal ? 3800 : inBattle ? 2200 : 1450;
    const mult = ap.speed === 4 ? 0.34 : ap.speed === 2 ? 0.58 : 1;
    const typingExtra = activeTypeEl && activeTypeText ? Math.min(2200, Math.round(activeTypeText.length * 14 * mult)) : 0;
    return Math.round(base * mult) + typingExtra;
  }
  // Decree semi-auto pacing: brisk yet readable
  if (hasStoryModal) return ap.speed === 4 ? 650 : ap.speed === 2 ? 1200 : 2100;
  if (inBattle) return ap.speed === 4 ? 560 : ap.speed === 2 ? 940 : 1550;
  return ap.speed === 4 ? 520 : ap.speed === 2 ? 860 : 1320;
}

function scheduleAutopilot() {
  stopApTimer();
  if (conquest && !conquest.ready) return;
  if (!S || apPaused || S.ended) return;
  const ap = ensureAutopilot(S);
  if (ap.mode === 'manual') return;
  if (S.modal?.type === 'decree' || S.modal?.type === 'help' || S.modal?.type === 'diplomacy' || S.modal?.type === 'meta_gallery') return;
  const ms = getAutopilotDelayMs(ap);
  apTimer = setTimeout(() => {
    if (!S || apPaused) return;
    const res = stepAutopilot(S);
    if (res.paused || !res.acted) {
      apPaused = true;
      if (res.vibrate) haptic([40, 30, 60]);
      lastWatchCaption = res.reason || '일시 정지';
      renderApp();
      toast(`⏸ 정지 · ${res.reason}`);
      return;
    }
    if (res.reason) lastWatchCaption = res.reason;
    renderApp();
    if (res.fxCmd && S.battle && S.activeTab === 'battle') triggerBattleFx(res.fxCmd, res.fxInfo || {});
    scheduleAutopilot();
  }, ms);
}

function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.textContent = ''; }, 2800);
}

function stopTypewriter() {
  if (typeTimer) { clearInterval(typeTimer); typeTimer = null; }
  if (activeTypeEl && activeTypeText) {
    activeTypeEl.textContent = activeTypeText;
    activeTypeEl.classList.remove('typing');
  }
  activeTypeEl = null; activeTypeText = '';
}

function startTypewriter() {
  stopTypewriter();
  const el = document.querySelector('[data-typewriter]');
  if (!el) return;
  const full = el.getAttribute('data-typewriter') || '';
  activeTypeEl = el; activeTypeText = full;
  el.textContent = '';
  if (!full) return;
  el.classList.add('typing');
  let i = 0;
  typeTimer = setInterval(() => {
    i += 2;
    if (i >= full.length) {
      el.textContent = full;
      el.classList.remove('typing');
      clearInterval(typeTimer); typeTimer = null; activeTypeEl = null;
    } else {
      el.textContent = full.slice(0, i);
    }
  }, 24);
}

function coachText() {
  if (!S) return '';
  if (S.activeTab === 'battle' && S.battle) {
    if (S.battle.mode === 'field') {
      return `야전 팁 · 좌·중앙·우익 레인을 탭해 명령을 바꾸고, 적 예고 [${S.battle.nextIntent?.cmd || '방어'}]에 [유리 ▲] 전술로 대응하십시오.`;
    }
    return S.battle.wall > 40
      ? `공성 팁 · 성벽이 ${S.battle.wall}입니다! [R 공성]으로 40 이하로 허문 뒤 [유리 ▲] 전술을 쓰십시오.`
      : `공성 팁 · 성벽 돌파 임박! 적 예고 [${S.battle.nextIntent?.cmd || '방어'}]에 [유리 ▲] 전술과 [V 필살기]를 노리십시오.`;
  }
  const prom = getActivePromiseSummary(S);
  if (S.activeTab === 'court' && prom) return prom;
  if (S.coachStep >= 3) return '';
  if (S.coachStep === 0) return '가이드 1/3 · 전선 칩·붉은 거점 탭 → [출정]!';
  if (S.coachStep === 1) return '가이드 2/3 · 인접 거점 확보 → 협공(+20%)·보급 차단!';
  return '가이드 3/3 · 징병·이동 후 [다음 계절] 진행!';
}

function toggleHelpModal() {
  if (!S) return;
  if (S.modal?.type === 'help') {
    S.modal = UI.helpReturnModal;
    UI.helpReturnModal = null;
  } else {
    UI.helpReturnModal = S.modal || null;
    S.modal = { type: 'help' };
  }
}

function saveWarn(res) {
  if (res && res.ok === false) toast('저장 실패: ' + res.error);
}

// One scene decision covers buttons, shortcuts, controller, restored saves and automatic turns.
function syncAudio() {
  const m = S?.modal;
  const waiting = m?.type === 'capital_fall' || m?.type === 'gate_choice';
  const court = m?.type === 'cine_banter' || m?.type === 'night' || S?.activeTab === 'court';
  const scene = !S ? 'title' : waiting ? 'silence' : court ? 'court' : S.battle && S.activeTab === 'battle' ? 'battle' : 'map';
  sound.setScene(scene, S?.playerNation ?? 0);
  let key = '';
  if (m?.type === 'cine_banter' && m.kind === 'talk') {
    const sc = getBanterScene(m.heroineId).talk;
    const pick = ['a','b'].find(p => m.reply?.startsWith(sc[p].reply));
    if (!m.step || pick) key = 'h' + m.heroineId + '_talk' + (m.step ? '_' + pick : '');
  } else if (!m && court) {
    const h = S.heroines[S.selectedHeroine];
    if (h?.open && !h.sceneNote && !h.capturedFrom) key = 'h' + h.id + '_home';
  }
  sound.syncCue(key);
}

function enterConquest(modal, preview = false) {
  stopApTimer();
  stopBattleFx();
  stopCineFx();
  stopTypewriter();
  clearTutorialOverlay();
  toast('');
  conquest = showConquest(document.getElementById('app'), S, modal, preview, () => {
    if (preview) return;
    conquest.ready = true;
    scheduleAutopilot();
  }, exitPreview);
}

function exitPreview() {
  if (!conquest?.preview) return;
  renderApp();
  scheduleAutopilot();
}

function renderApp() {
  document.documentElement.lang = getLang();
  const root = document.getElementById('app');
  if (!root) return;
  if (conquest && conquest.modal === S?.modal) return;
  conquest?.dispose();
  conquest = null;
  document.body.style.overflow = S?.modal ? 'hidden' : '';
  document.documentElement.style.overflow = S?.modal ? 'hidden' : '';
  if (S?.modal?.type === 'capture') {
    enterConquest(S.modal);
    return;
  }
  syncAudio();
  if (!S) {
    clearTutorialOverlay();
    const titleModal = UI.metaReplay
      ? renderModalOverlay({ modal: { type: 'night', heroineId: UI.metaReplay.heroineId, step: UI.metaReplay.step, style: UI.metaReplay.style, replay: true }, heroines: Array.from({ length: 10 }, (_, i) => ({ id: i })), cities: [] })
      : (UI.showQuickGuide ? renderModalOverlay({ modal: { type: 'quick_guide', isTitle: true }, heroines: [], cities: [] })
      : (UI.showMetaGallery ? renderModalOverlay({ modal: { type: 'meta_gallery', meta: loadMeta() }, heroines: [], cities: [] }) : ''));
    document.body.style.overflow = titleModal ? 'hidden' : '';
    document.documentElement.style.overflow = titleModal ? 'hidden' : '';
    document.body.classList.toggle('has-modal', Boolean(titleModal));
    document.body.classList.add('in-title');
    root.innerHTML = renderTitleView(UI) + titleModal;
    startTypewriter();
    return;
  }

  document.body.classList.remove('in-title');
  document.body.classList.toggle('has-modal', Boolean(S.modal));
  const pn = NATIONS[S.playerNation];
  const pnState = S.nations[S.playerNation];
  const nightMode = S.activeTab === 'court' || S.modal?.type === 'night';
  const coach = coachText();
  const courtReady = S.nightAP > 0 && S.heroines.some((h) => h.open && !h.estranged && (h.desire >= 52 || h.jealousy >= 55));
  const hasUnequippedWp = !S.equippedWeapon && S.relics.some((id) => id.startsWith('wp_'));
  if (S.modal) { const tEl = document.getElementById('toast'); if (tEl && (S.modal.type === 'diplomacy' || S.modal.type === 'help' || S.modal.type === 'night' || S.modal.type === 'battle_report' || S.modal.type === 'doctrine' || S.modal.type === 'quick_guide')) tEl.textContent = ''; }

  const body = S.activeTab === 'map' ? renderMapView(S, UI.mapVT, UI.mobileInsOpen, UI.moveFromCity)
    : S.activeTab === 'battle' ? renderBattleView(S)
    : S.activeTab === 'court' ? renderCourtView(S)
    : S.activeTab === 'dynasty' ? renderDynastyView(S)
    : renderArchiveView(S);
  const courtUnread = S.courtUnread || 0;
  const tabChanged = lastRenderedTab !== S.activeTab;
  const curModalSig = S.modal ? `${S.modal.type}:${S.modal.heroineId ?? ''}:${S.modal.eventId ?? ''}:${S.modal.cityId ?? ''}` : '';
  const modalChanged = curModalSig !== lastModalSig;
  const prevScrolls = {
    ins: document.querySelector('#map-inspector')?.scrollTop || 0,
    diplo: document.querySelector('.diplo-list')?.scrollTop || 0,
    doc: document.querySelector('.doctrine-modal')?.scrollTop || 0,
    roster: document.querySelector('.court-roster')?.scrollLeft || 0,
  };
  let modalHtml = renderModalOverlay(S);
  if (modalHtml && modalChanged) modalHtml = modalHtml.replace('class="modal-backdrop', 'class="modal-backdrop modal-enter');

  root.innerHTML = `
  <div class="app-shell tab-${S.activeTab} ${nightMode ? 'mode-night' : ''}" style="--faction-accent:${pn.color}">
    <header class="topbar">
      <div class="tb-brand" title="제국의 혈통 ${APP_VERSION}">
        <span class="faction-dot" style="background:${pn.color};color:${pn.color}"></span>
        <div>
          <strong>${pn.name} · ${S.ruler.name}</strong>
          <span>${yearSeason(S.t)} · 제${S.era}대</span>
        </div>
      </div>

      <nav class="top-nav" aria-label="주 메뉴">
        <button class="nav-btn ${S.activeTab === 'map' ? 'on' : ''}" data-act="go-tab" data-tab="map">${ico('map', 14)} ${esc(t('navMap'))} <kbd>1</kbd></button>
        <button class="nav-btn ${S.activeTab === 'battle' ? 'on' : ''}" data-act="go-tab" data-tab="battle">${ico('battle', 14)} ${esc(t('navBattle'))} <kbd>2</kbd>${S.battle ? '<i class="nav-dot war" title="전투 진행 중"></i>' : ''}</button>
        <button class="nav-btn ${S.activeTab === 'court' ? 'on' : ''}" data-act="go-tab" data-tab="court">${ico('court', 14)} ${esc(t('navCourt'))} <kbd>3</kbd>${courtUnread ? `<i class="tab-unread-dot">${courtUnread}</i>` : (courtReady ? '<i class="nav-dot rose" title="밀회·위기 이벤트 가능"></i>' : '')}</button>
        <button class="nav-btn ${S.activeTab === 'dynasty' ? 'on' : ''}" data-act="go-tab" data-tab="dynasty">${ico('dynasty', 14)} ${esc(t('navDynasty'))} <kbd>4</kbd>${hasUnequippedWp ? '<i class="nav-dot gold" title="미장착 병기 있음"></i>' : ''}</button>
        <button class="nav-btn ${S.activeTab === 'archive' ? 'on' : ''}" data-act="go-tab" data-tab="archive">${ico('archive', 14)} ${esc(t('navArchive'))} <kbd>5</kbd></button>
      </nav>

      <div class="hud-stats">
        <span class="hstat gold" title="금: 징병 · 성곽 보수 · 여인 선물에 사용">${ico('gold', 13)} ${S.gold.toLocaleString()}</span>
        <span class="hstat" title="식량(군량): 출정 및 병력 유지에 사용">${ico('food', 13)} ${S.food.toLocaleString()}</span>
        <span class="hstat" title="주둔 병력: 공성 · 수성 전투 전력">${ico('troops', 13)} ${pnState.troops.toLocaleString()}</span>
        <span class="hstat ap" title="행동력: 낮(전쟁·내정) · 밤(궁정 접견·밀회)">${ico('day', 12)} ${S.dayAP} · ${ico('night', 12)} ${S.nightAP}</span>
        ${(() => {
          const ap = ensureAutopilot(S);
          const lbl = ap.mode === 'manual' ? t('apManual') : ap.mode === 'decree' ? `${t('apDecree')}${apPaused ? ' ⏸' : ' ▶'}` : `${t('apWatch')}${apPaused ? ' ⏸' : ' ▶'}`;
          return `<button class="ap-pill ${ap.mode !== 'manual' ? (apPaused ? 'paused' : 'live') : ''}" data-act="open-decree" title="군주 칙령 반자동/감상 오토 (P)">${lbl}</button>`;
        })()}
        <button class="icon-btn" data-act="open-help" title="단축키·가이드 (?)">?</button>
        <button class="icon-btn" data-act="toggle-audio" title="음소거 (M)">${ico(sound.enabled ? 'volume' : 'mute', 14)}</button>
      </div>
    </header>

    ${renderTutorialStrip(S) || (coach ? `<div class="coach-bar"><span>${coach}</span><button class="mini-pill" data-act="skip-coach">${esc(t('skipCoach'))}</button></div>` : '')}
    ${(() => {
      const ap = ensureAutopilot(S);
      if (ap.mode !== 'watch' && ap.mode !== 'decree') return '';
      const modeTxt = apPaused ? '일시 정지' : (ap.mode === 'watch' ? '감상 중' : '칙령 자동');
      return `<div class="drama-bar glass-3 mode-${ap.mode} ${apPaused ? 'paused' : ''}">
        <span class="db-dot"></span>
        <span class="db-txt"><b>${modeTxt}</b>${lastWatchCaption ? ` · ${esc(lastWatchCaption)}` : ''}</span>
        <div class="db-btns">
          <button class="mini-pill" data-act="ap-cycle-speed">${ap.speed}×</button>
          <button class="mini-pill" data-act="ap-toggle-pause">${apPaused ? '▶ 재개' : '⏸ 정지'}</button>
          <button class="mini-pill" data-act="ap-manual">직접 조작</button>
        </div>
      </div>`;
    })()}

    <main class="workspace ${tabChanged ? 'tab-enter' : ''}">${body}</main>

    <nav class="mobile-nav" aria-label="모바일 하단 메뉴">
      <button class="mnav-btn ${S.activeTab === 'map' ? 'on' : ''}" data-act="go-tab" data-tab="map">${ico('map', 18)}<span>${esc(t('navMap'))}</span></button>
      <button class="mnav-btn ${S.activeTab === 'battle' ? 'on' : ''}" data-act="go-tab" data-tab="battle">${ico('battle', 18)}<span>${esc(t('navBattle'))}</span></button>
      <button class="mnav-btn ${S.activeTab === 'court' ? 'on' : ''}" data-act="go-tab" data-tab="court">${ico('court', 18)}<span>${esc(t('navCourt'))}${courtUnread ? `<i class="tab-unread-dot sm">${courtUnread}</i>` : ''}</span></button>
      <button class="mnav-btn ${S.activeTab === 'dynasty' ? 'on' : ''}" data-act="go-tab" data-tab="dynasty">${ico('dynasty', 18)}<span>${esc(t('navDynastyShort'))}</span></button>
      <button class="mnav-btn ${S.activeTab === 'archive' ? 'on' : ''}" data-act="go-tab" data-tab="archive">${ico('archive', 18)}<span>${esc(t('navArchive'))}</span></button>
    </nav>

    ${modalHtml}
  </div>`;

  lastRenderedTab = S.activeTab;
  lastModalSig = curModalSig;
  if (!tabChanged && prevScrolls.ins) { const el = document.querySelector('#map-inspector'); if (el) el.scrollTop = prevScrolls.ins; }
  if (!modalChanged && prevScrolls.diplo) { const el = document.querySelector('.diplo-list'); if (el) el.scrollTop = prevScrolls.diplo; }
  if (!modalChanged && prevScrolls.doc) { const el = document.querySelector('.doctrine-modal'); if (el) el.scrollTop = prevScrolls.doc; }
  if (!tabChanged && prevScrolls.roster) { const el = document.querySelector('.court-roster'); if (el) el.scrollLeft = prevScrolls.roster; }

  startTypewriter();
  if (S.activeTab === 'battle' && S.battle) {
    const b = S.battle;
    sound.setBattleIntensity(b.mode !== 'field' && b.wall <= 35 || (b.spirit || 0) >= 100);
    syncBattlefieldState({
      battleKey: `${S.t}_${b.cityId}_${b.isDefense ? 'd' : 'a'}`,
      allyNationId: S.playerNation,
      foeNationId: b.enemyNationId,
      allyColor: NATIONS[S.playerNation].color,
      foeColor: NATIONS[b.enemyNationId].color,
      allyRatio: b.a / Math.max(1, b.startA),
      foeRatio: b.b / Math.max(1, b.startB),
      allyMorale: b.m,
      foeMorale: b.em,
      wallRatio: b.mode === 'field' ? 0 : b.wall / Math.max(1, b.maxWall),
      equippedWeapon: S.equippedWeapon || null,
      terrain: b.terrain,
      combo: b.combo || 0,
      mode: b.mode || 'siege',
      lanes: b.lanes || null,
    });
  }
  const cineHost = document.querySelector('[data-cine-fx]');
  if (cineHost) syncCineFx(cineHost.getAttribute('data-cine-fx') || 'embers');
  else stopCineFx();
  applyTutorialSpotlight(S);
}

function triggerCurrentBattleFx(cmd) {
  if (!S?.battle || S.activeTab !== 'battle') return;
  const b = S.battle;
  const fxInfo = b.last ? {
    greekFire: !!b.last.greekFire, duelWon: !!b.last.duelWon, speed: S.battleSpeed,
    equippedWeapon: S.equippedWeapon || null, terrain: b.terrain, combo: b.combo || 0,
    allyNationId: S.playerNation, foeNationId: b.enemyNationId,
    mode: b.mode || 'siege', lanes: b.lanes || null,
  } : { mode: b.mode || 'siege', lanes: b.lanes || null };
  triggerBattleFx(cmd, fxInfo);
}

function clampPan() {
  if (UI.mapVT.zoom <= 1.005) {
    UI.mapVT.panX = 0;
    UI.mapVT.panY = 0;
    return;
  }
  const stage = document.getElementById('map-stage');
  const box = stage?.querySelector('.map-canvas-box');
  if (stage && box) {
    const sr = stage.getBoundingClientRect();
    const br = box.getBoundingClientRect();
    if (sr.width > 0 && br.width > 0) {
      const sidePad = window.innerWidth > 820 && window.innerHeight <= 520 ? 110 : 20;
      const maxPanX = Math.max(0, (br.width - sr.width) / 2 + sidePad);
      const maxPanY = Math.max(0, (br.height - sr.height) / 2 + 24);
      UI.mapVT.panX = Math.max(-maxPanX, Math.min(maxPanX, UI.mapVT.panX));
      UI.mapVT.panY = Math.max(-maxPanY, Math.min(maxPanY, UI.mapVT.panY));
      return;
    }
  }
  const maxPanX = Math.max(0, (UI.mapVT.zoom - 1) * 560);
  const maxPanY = Math.max(0, (UI.mapVT.zoom - 1) * 260);
  UI.mapVT.panX = Math.max(-maxPanX, Math.min(maxPanX, UI.mapVT.panX));
  UI.mapVT.panY = Math.max(-maxPanY, Math.min(maxPanY, UI.mapVT.panY));
}

function computeRegionVT(reg) {
  if (reg === 'all') return { zoom: 1, panX: 0, panY: 0 };
  const stage = document.getElementById('map-stage');
  const box = stage?.querySelector('.map-canvas-box');
  const isMob = window.innerWidth <= 820;
  const zoom = isMob ? 2.55 : 1.95;
  const dxFrac = reg === 'east' ? 0.315 : reg === 'west' ? -0.325 : -0.015;
  let baseW = Math.min(window.innerWidth, 1280);
  if (box) {
    const br = box.getBoundingClientRect();
    if (br.width > 0) baseW = br.width / Math.max(1, UI.mapVT.zoom);
  }
  return { zoom, panX: -dxFrac * baseW * zoom, panY: 0 };
}

function updateMapTransformDom() {
  const layer = document.getElementById('map-pan-layer');
  if (layer) layer.style.transform = `translate3d(${UI.mapVT.panX.toFixed(1)}px,${UI.mapVT.panY.toFixed(1)}px,0) scale(${UI.mapVT.zoom.toFixed(3)})`;
  const lbl = document.querySelector('.zoom-lbl');
  if (lbl) lbl.textContent = `${Math.round(UI.mapVT.zoom * 100)}%`;
}

function handleAction(el) {
  const act = el.dataset.act;
  if (!act) return;
  if (act === 'preview-conquest' && S && !S.modal) {
    sound.ensure();
    enterConquest({cityId:10, heroineId:2, entry:'breach'}, true);
    return;
  }
  if (act === 'preview-voice') {
    if (!sound.enabled || !sound.voiceVol) return toast('음소거와 인물 음량을 확인하세요.');
    sound.visibleCue = el.dataset.clip;
    sound.playClip(el.dataset.clip);
    return;
  }
  if (UI.ageConfirmed && act !== 'toggle-audio') {
    sound.ensure();
    sound.startLoop();
  }

  if (act === 'toggle-lang') {
    const next = setLang(getLang() === 'en' ? 'ko' : 'en');
    toast(next === 'en' ? 'Language: English (UI Preview)' : '언어: 한국어');
    renderApp(); return;
  }
  if (act === 'cycle-orient' || act === 'set-orient') {
    const cur = getOrientMode();
    const next = act === 'set-orient'
      ? (el.dataset.mode || 'auto')
      : (cur === 'auto' ? 'portrait' : cur === 'portrait' ? 'landscape' : 'auto');
    applyOrientLock(next, { requestFs: next !== 'auto' }).then((res) => {
      if (next === 'auto') toast('화면 방향: 자동 회전');
      else if (res.locked) toast(next === 'portrait' ? '세로 고정 완료 (폰을 눕혀도 회전되지 않습니다)' : '가로 고정 완료 (폰을 세워도 회전되지 않습니다)');
      else toast(`${next === 'portrait' ? '세로' : '가로'} 모드 저장됨 · 회전 잠금은 전체화면/홈화면 앱 또는 기기 회전 잠금에서 작동합니다`);
      syncMapViewportForResize();
      renderApp();
    });
    return;
  }
  if (act === 'toggle-fullscreen') {
    toggleFullscreen().then((res) => {
      if (!res.ok) toast('이 브라우저에서는 전체화면을 지원하지 않습니다.');
      else toast(res.active ? '전체화면 전환 완료' : '전체화면 종료');
      syncMapViewportForResize();
      renderApp();
    });
    return;
  }

  // 19+ 성인 확인 게이트
  if (act === 'confirm-age') {
    UI.ageConfirmed = true;
    sound.ensure();
    sound.startLoop();
    try { localStorage.setItem('bloodline_v3_age_ok', '1'); } catch {}
    sound.sfx('click'); renderApp(); return;
  }
  if (act === 'leave-age') {
    toast('만 19세 미만은 이용할 수 없습니다.');
    return;
  }

  // 타이틀 액션
  if (act === 'title-region') { UI.titleRegion = el.dataset.region; UI.pickNation = el.dataset.region === 'west' ? 6 : 0; sound.sfx('click'); renderApp(); return; }
  if (act === 'pick-nation') { UI.pickNation = Number(el.dataset.id); sound.sfx('click'); renderApp(); return; }
  if (act === 'pick-diff') { UI.pickDiff = Number(el.dataset.id); sound.sfx('click'); renderApp(); return; }
  if (act === 'toggle-title-opts') { UI.showTitleOpts = !UI.showTitleOpts; renderApp(); return; }
  if (act === 'toggle-audio' && !S) { sound.setEnabled(!sound.enabled); renderApp(); return; }
  if (act === 'open-meta-gallery') { UI.showMetaGallery = true; UI.showQuickGuide = false; renderApp(); return; }
  if (act === 'close-meta-gallery') { UI.showMetaGallery = false; UI.metaReplay = null; renderApp(); return; }
  if (act === 'open-tut-guide' && !S) { UI.showQuickGuide = true; UI.showMetaGallery = false; sound.sfx('click'); renderApp(); return; }
  if (act === 'close-tut-guide' && !S) { UI.showQuickGuide = false; renderApp(); return; }
  if (act === 'start-tut-walk' && !S) {
    backupAutoSave();
    const inp = document.getElementById('inp-ruler');
    const name = inp ? inp.value.trim() : UI.rulerInput;
    S = ensureV6State(createInitialState(UI.pickNation, UI.pickDiff, name));
    resetTutorial(S, true);
    UI.showQuickGuide = false; UI.showMetaGallery = false; UI.metaReplay = null; UI.helpReturnModal = null; UI.mobileInsOpen = false; UI.moveFromCity = null;
    UI.mapVT = { zoom: 1, panX: 0, panY: 0 };
    sound.sfx('bell');
    toast('입문 가이드 시작! 황금 테두리 버튼을 따라 누르시면 금+400·군량+400 보상!');
    saveWarn(autoSave(S)); renderApp(); return;
  }
  if (act === 'replay-cg' && !S) { UI.metaReplay = { heroineId: Number(el.dataset.id), step: 0, style: 'tender' }; sound.sfx('night'); renderApp(); return; }
  if (act === 'night-pick' && !S && UI.metaReplay) { UI.metaReplay = { ...UI.metaReplay, step: 1, style: el.dataset.style }; sound.sfx('silk'); renderApp(); return; }
  if (act === 'close-modal' && !S) { UI.metaReplay = null; renderApp(); return; }
  if (act === 'start-game') {
    backupAutoSave(); // 새 게임 전 직전 자동 저장 1회 백업!
    const inp = document.getElementById('inp-ruler');
    const name = inp ? inp.value.trim() : UI.rulerInput;
    S = ensureV6State(createInitialState(UI.pickNation, UI.pickDiff, name));
    UI.showMetaGallery = false; UI.metaReplay = null; UI.helpReturnModal = null; UI.mobileInsOpen = false; UI.moveFromCity = null;
    UI.mapVT = { zoom: 1, panX: 0, panY: 0 };
    sound.sfx('bell');
    saveWarn(autoSave(S)); renderApp(); return;
  }
  if (act === 'continue-auto' || act === 'load-key') {
    try {
      const loaded = loadFromKey(el.dataset.key);
      if (loaded) {
        S = ensureV6State(loaded); syncMetaFromState(S); UI.showMetaGallery = false; UI.metaReplay = null; UI.helpReturnModal = null; UI.moveFromCity = null;
        UI.mapVT = { zoom: 1, panX: 0, panY: 0 };
        renderApp();
        const resume = getActivePromiseSummary(S);
        toast(resume ? `복귀 완료 · ${resume}` : '저장 기록을 불러왔습니다.');
      }
    } catch (e) { toast('불러오기 실패: ' + e.message); }
    return;
  }

  if (!S) return;
  if (act === 'to-title') { stopApTimer(); apPaused = false; S = null; UI.helpReturnModal = null; renderApp(); return; }
  if (act === 'toggle-audio') { sound.setEnabled(!sound.enabled); renderApp(); return; }
  if (act === 'open-help') { toggleHelpModal(); renderApp(); return; }
  if (act === 'open-decree') {
    stopApTimer();
    if (S.modal?.type === 'decree') { S.modal = null; apPaused = false; renderApp(); scheduleAutopilot(); }
    else { S.modal = { type: 'decree' }; renderApp(); }
    return;
  }
  if (act === 'ap-mode') {
    const ap = ensureAutopilot(S);
    ap.mode = el.dataset.v;
    apPaused = false;
    lastWatchCaption = ap.mode === 'watch' ? '드라마 감상 시작' : ap.mode === 'decree' ? '칙령 자동 가동 준비' : '';
    saveWarn(autoSave(S));
    toast(ap.mode === 'manual' ? '수동 지휘 모드' : ap.mode === 'decree' ? '칙령 반자동 선택됨 · 창을 닫으면 즉시 진행됩니다' : '감상 모드 선택됨 · 창을 닫으면 즉시 진행됩니다');
    renderApp(); return;
  }
  if (act === 'ap-speed') {
    ensureAutopilot(S).speed = Number(el.dataset.v);
    saveWarn(autoSave(S)); renderApp(); return;
  }
  if (act === 'ap-cycle-speed') {
    const ap = ensureAutopilot(S);
    ap.speed = ap.speed === 1 ? 2 : ap.speed === 2 ? 4 : 1;
    saveWarn(autoSave(S)); renderApp(); scheduleAutopilot(); return;
  }
  if (act === 'ap-toggle-pause') {
    apPaused = !apPaused;
    if (apPaused) stopApTimer();
    renderApp();
    if (!apPaused) scheduleAutopilot();
    return;
  }
  if (act === 'ap-manual') {
    stopApTimer();
    apPaused = false;
    lastWatchCaption = '';
    ensureAutopilot(S).mode = 'manual';
    saveWarn(autoSave(S));
    toast('직접 조작 모드로 전환했습니다.');
    renderApp(); return;
  }
  if (act === 'ap-set') {
    ensureAutopilot(S)[el.dataset.k] = el.dataset.v;
    saveWarn(autoSave(S)); renderApp(); return;
  }
  if (act === 'ap-pause-toggle') {
    const ap = ensureAutopilot(S);
    const k = el.dataset.k;
    ap.pauses[k] = !ap.pauses[k];
    saveWarn(autoSave(S)); renderApp(); return;
  }
  if (act === 'grand-banquet') { const r = doGrandBanquet(S); toast(r.ok ? '황실 대연회 거행! 궁정이 평온해졌습니다.' : r.msg); renderApp(); return; }
  if (act === 'hire-merc') { const r = doHireMercenaries(S); toast(r.ok ? `외인 용병단 +${r.add.toLocaleString()}명 합류!` : r.msg); renderApp(); return; }
  if (act === 'upgrade-wonder') { const r = doUpgradeWonder(S, Number(el.dataset.id)); toast(r.ok ? `불가사의 Lv.${r.level} 증축 완료!` : r.msg); renderApp(); return; }
  if (act === 'capital-fall-next') { proceedAfterCapitalFall(S); renderApp(); scheduleAutopilot(); return; }
  if (act === 'siege-pick') { const r = resolveIncomingSiege(S, el.dataset.choice); if (!r.ok && r.msg) toast(r.msg); renderApp(); scheduleAutopilot(); return; }
  if (act === 'youth-pick') { resolveHeirYouthEvent(S, Number(el.dataset.kid), Number(el.dataset.age), el.dataset.pick); renderApp(); scheduleAutopilot(); return; }
  if (act === 'skip-coach') { S.coachStep = 3; if (S.tut) { S.tut.active = false; S.tut.done = true; } saveWarn(autoSave(S)); renderApp(); return; }
  if (act === 'skip-tut') { resetTutorial(S, false); toast('튜토리얼을 건너뛰었습니다. 상단 [?]에서 언제든 다시 볼 수 있습니다.'); saveWarn(autoSave(S)); renderApp(); return; }
  if (act === 'restart-tut') { resetTutorial(S, true); S.modal = null; UI.helpReturnModal = null; S.activeTab = 'map'; toast('단계별 튜토리얼을 처음부터 시작합니다!'); saveWarn(autoSave(S)); renderApp(); return; }
  if (act === 'open-tut-guide') { UI.helpReturnModal = null; S.modal = { type: 'quick_guide', isTitle: false }; sound.sfx('click'); renderApp(); return; }
  if (act === 'close-tut-guide') { S.modal = null; renderApp(); return; }
  if (act === 'tut-locate') { if (!locateTutorialTarget(S)) toast('현재 화면의 안내 버튼이 보이지 않습니다.'); return; }
  if (act === 'go-tab') {
    if (S.activeTab === 'battle' && el.dataset.tab !== 'battle') stopBattleFx();
    if (el.dataset.tab !== 'map') UI.moveFromCity = null;
    S.activeTab = el.dataset.tab;
    if (el.dataset.tab === 'court') S.courtUnread = 0;
    onTutAction(S, 'go-tab', { tab: S.activeTab });
    sound.sfx('click'); renderApp(); return;
  }
  if (act === 'toggle-ins') { UI.mobileInsOpen = !UI.mobileInsOpen; renderApp(); return; }
  if (act === 'jump-region') {
    UI.mapVT = computeRegionVT(el.dataset.region || 'all');
    clampPan(); updateMapTransformDom(); sound.sfx('click'); return;
  }
  if (act === 'archive-sub') { S.archiveSub = el.dataset.sub; renderApp(); return; }
  if (act === 'select-city') { UI.moveFromCity = null; S.selectedCity = Number(el.dataset.id); onTutAction(S, 'select-city'); sound.sfx('click'); renderApp(); return; }
  if (act === 'start-move') { UI.moveFromCity = Number(el.dataset.id); sound.sfx('click'); renderApp(); return; }
  if (act === 'cancel-move') { UI.moveFromCity = null; renderApp(); return; }
  if (act === 'move-to') {
    const fromId = UI.moveFromCity;
    const toId = Number(el.dataset.id);
    UI.moveFromCity = null;
    if (fromId != null) {
      const r = moveGarrison(S, fromId, toId, 0.65);
      if (r.ok) { S.selectedCity = toId; sound.sfx('horn'); toast(`병력 ${r.moved.toLocaleString()}명 이동 완료`); }
      else toast(r.msg || '이동할 수 없습니다.');
    }
    renderApp(); return;
  }
  if (act === 'reveal-west') { revealWestFrontier(S); renderApp(); toast('러시아 · 비잔티움 · 유럽 대륙이 해방되었습니다!'); return; }
  if (act === 'map-zoom') {
    const dir = el.dataset.dir;
    if (dir === 'fit') { UI.mapVT = { zoom: 1, panX: 0, panY: 0 }; }
    else UI.mapVT.zoom = Math.max(1, Math.min(3.6, UI.mapVT.zoom + (dir === 'in' ? 0.35 : -0.35)));
    clampPan(); updateMapTransformDom(); return;
  }
  if (act === 'recruit') { const r = doRecruit(S, S.selectedCity); if (r.ok) onTutAction(S, 'recruit'); toast(r.ok ? `징병 완료 +${r.add}명` : r.msg); renderApp(); return; }
  if (act === 'recruit-unit') {
    const r = doRecruitUnit(S, Number(el.dataset.id), el.dataset.unit);
    if (r.ok) onTutAction(S, 'recruit-unit');
    toast(r.ok ? `${r.label} +${r.add} 징병 완료` : r.msg);
    renderApp(); return;
  }
  if (act === 'farm') { const r = doFarm(S); toast(r.ok ? '둔전 개간 완료' : r.msg); renderApp(); return; }
  if (act === 'trade') { const r = doTrade(S); toast(r.ok ? '유라시아 교역 완료' : r.msg); renderApp(); return; }
  if (act === 'fortify') { const r = doFortify(S, Number(el.dataset.id)); if (!r.ok) toast(r.msg); renderApp(); return; }
  if (act === 'pacify') { const r = pacifyCity(S, Number(el.dataset.id), Number(el.dataset.mode)); if (!r.ok) toast(r.msg); renderApp(); return; }
  if (act === 'tax') { setTax(S, Number(el.dataset.v)); renderApp(); return; }
  if (act === 'envoy') { const r = doEnvoy(S, Number(el.dataset.id)); toast(r.ok ? '사절 파견 완료' : r.msg); renderApp(); return; }
  if (act === 'ally') { const r = doAlliance(S, Number(el.dataset.id)); toast(r.ok ? '동맹 체결!' : r.msg); renderApp(); return; }
  if (act === 'break-ally') { doBreakAlliance(S, Number(el.dataset.id)); renderApp(); return; }
  if (act === 'open-diplo') { S.modal = { type: 'diplomacy' }; sound.sfx('click'); renderApp(); return; }
  if (act === 'open-doctrine') { ensureV6State(S); S.modal = { type: 'doctrine' }; sound.sfx('click'); renderApp(); return; }
  if (act === 'jump-spec-city') {
    const owned = getOwnedCities(S, S.playerNation);
    const tgt = owned.find((c) => !c.spec) || owned[0];
    if (tgt) { S.selectedCity = tgt.id; UI.mobileInsOpen = true; sound.sfx('click'); toast(`${tgt.name} 선택 — 특화 버튼을 눌러 건설하세요`); }
    renderApp(); return;
  }
  if (act === 'select-city-close') {
    S.modal = null; S.activeTab = 'map'; S.selectedCity = Number(el.dataset.id);
    sound.sfx('click'); renderApp(); return;
  }
  if (act === 'rally-front') {
    const r = rallyToFrontline(S, Number(el.dataset.id));
    if (r.ok) { sound.sfx('horn'); toast(`전선 집결! ${r.count}거점 → +${r.moved.toLocaleString()}명`); saveWarn(autoSave(S)); }
    else toast(r.msg);
    renderApp(); return;
  }
  if (act === 'spec-city') {
    const r = setCitySpec(S, Number(el.dataset.id), el.dataset.spec);
    if (r.ok) { sound.sfx('bell'); toast(`[${r.spec.label}] 특화 완공!`); saveWarn(autoSave(S)); }
    else toast(r.msg);
    renderApp(); return;
  }
  if (act === 'unlock-doc') {
    const r = unlockDoctrine(S, el.dataset.id);
    if (r.ok) { sound.sfx('unbox'); toast(`교리 해금: [${r.doctrine.name}]`); saveWarn(autoSave(S)); }
    else toast(r.msg);
    renderApp(); return;
  }
  if (act === 'set-cmdr') {
    const r = assignCommander(S, el.dataset.name);
    if (r.ok) { sound.sfx('click'); toast(`사령관: ${r.name} (${r.trait.label})`); saveWarn(autoSave(S)); }
    else toast(r.msg);
    renderApp(); return;
  }
  if (act === 'cycle-gov') {
    const cid = Number(el.dataset.id);
    const city = S.cities[cid];
    const roster = getOwnedGeneralRoster(S);
    if (city && roster.length) {
      const names = [...roster.map((g) => g.name), null];
      const idx = names.indexOf(city.governor || null);
      const next = names[(idx + 1) % names.length];
      const r = assignGovernor(S, cid, next);
      if (r.ok) {
        sound.sfx('click');
        toast(r.cleared ? `${city.name} 태수 해제` : `${city.name} 태수: ${r.name} (${r.trait.label})`);
        saveWarn(autoSave(S));
      } else toast(r.msg);
    }
    renderApp(); return;
  }
  if (act === 'diplo-act') {
    const tid = Number(el.dataset.id);
    const k = el.dataset.kind;
    let r = { ok: true };
    if (k === 'envoy') { r = doEnvoy(S, tid); if (r.ok) toast(`${NATIONS[tid].name} 사절 파견 완료`); }
    else if (k === 'discord') { r = doSowDiscord(S, tid); if (r.ok) toast(`이간질 성공 · 적 병력 −${r.cut}`); }
    else if (k === 'truce') { r = doTruce(S, tid); if (r.ok) toast(`${NATIONS[tid].name}와 4계절 정전 체결!`); }
    else if (k === 'ally') { r = doAlliance(S, tid); if (r.ok) toast(`${NATIONS[tid].name}와 동맹 체결!`); }
    else if (k === 'break') { doBreakAlliance(S, tid); toast(`${NATIONS[tid].name} 동맹 파기`); }
    if (!r.ok && r.msg) toast(r.msg);
    renderApp(); return;
  }
  if (act === 'start-battle') { UI.moveFromCity = null; const r = startBattle(S, Number(el.dataset.id)); if (r.ok) { onTutAction(S, 'start-battle'); sound.sfx('horn'); } else toast(r.msg); renderApp(); return; }
  if (act === 'battle-speed') { S.battleSpeed = S.battleSpeed === 2 ? 1 : 2; renderApp(); return; }
  if (act === 'set-formation') {
    const r = applyFormation(S, el.dataset.preset);
    if (r.ok) sound.sfx('click');
    renderApp(); return;
  }
  if (act === 'cycle-lane') {
    const idx = Number(el.dataset.idx);
    const ln = S.battle?.lanes?.[idx];
    if (ln) {
      const cycle = S.battle.mode === 'field'
        ? ['advance', 'flank', 'volley', 'hold']
        : ['advance', 'flank', 'volley', 'siege', 'hold'];
      const next = cycle[(cycle.indexOf(ln.order) + 1) % cycle.length];
      setLaneOrder(S, idx, next);
      sound.sfx('click');
      renderApp();
    }
    return;
  }
  if (act === 'exec-lanes') {
    const r = executeCustomLanes(S);
    if (!r.ok && r.msg) toast(r.msg);
    const cmd = S.battle?.last?.cmd || '돌격';
    renderApp();
    triggerCurrentBattleFx(cmd);
    return;
  }
  if (act === 'unify-lanes') {
    unifyLanes(S);
    renderApp(); return;
  }
  if (act === 'auto-round') {
    const r = executeAutoRound(S);
    if (!r.ok && r.msg) toast(r.msg);
    const cmd = S.battle?.last?.cmd || '돌격';
    renderApp();
    triggerCurrentBattleFx(cmd);
    return;
  }
  if (act === 'auto-resolve') {
    autoResolveBattle(S);
    stopBattleFx(); sound.setBattleIntensity(false);
    renderApp(); return;
  }
  if (act === 'tactic') {
    const cmd = el.dataset.cmd;
    if (window.innerWidth <= 820 && typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(cmd === '필살기' ? [25, 20, 40] : 10); } catch {}
    }
    const r = executeTactic(S, cmd);
    if (!r.ok && r.msg) toast(r.msg);
    else if (S.battle) onTutAction(S, 'tactic', { cmd });
    else onTutAction(S, 'battle-end');
    renderApp();
    triggerCurrentBattleFx(cmd);
    return;
  }
  if (act === 'use-gambit') {
    const r = executeGambit(S, el.dataset.id);
    if (!r.ok && r.msg) toast(r.msg);
    const cmd = S.battle?.last?.cmd || '화공';
    renderApp();
    if (r.ok) {
      if (window.innerWidth <= 820 && typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate([20, 15, 35]); } catch {}
      }
      triggerCurrentBattleFx(cmd);
    }
    return;
  }
  if (act === 'retreat') { stopBattleFx(); sound.setBattleIntensity(false); retreatBattle(S); onTutAction(S, 'retreat'); renderApp(); return; }
  if (act === 'report-gen') { resolveGeneralFate(S, el.dataset.choice, { stayOnReport: true }); renderApp(); return; }
  if (act === 'report-heroine') { openHeroineFromReport(S); onTutAction(S, 'report-heroine'); renderApp(); return; }
  if (act === 'report-next-front') {
    S.modal = null;
    S.activeTab = 'map';
    onTutAction(S, 'close-report');
    const next = getAttackableTargets(S, S.playerNation)[0];
    if (next) { S.selectedCity = next.city.id; toast(`다음 전선: ${next.city.name}`); }
    saveWarn(autoSave(S)); renderApp(); return;
  }
  if (act === 'close-report') { S.modal = null; S.activeTab = 'map'; onTutAction(S, 'close-report'); saveWarn(autoSave(S)); renderApp(); scheduleAutopilot(); return; }
  if (act === 'next-season') {
    UI.moveFromCity = null;
    const ns = nextSeason(S);
    const tt = onTutAction(S, 'next-season');
    const L = S.lastLedger;
    const mDone = ns?.missionsDone?.length ? ` · ★ 임무 완료(${ns.missionsDone.map((m) => m.title).join(', ')})` : '';
    if (tt) toast(tt);
    else if (L) toast(`결산 · 세수 +${L.revenue.toLocaleString()} / 수확 +${L.harvest.toLocaleString()} / 유지 −${L.upkeep.toLocaleString()} / 충원 +${L.recruits}${L.techGain ? ` / 군략 +${L.techGain}` : ''}${L.winterPenalty ? ` / 혹한 −${L.winterPenalty}` : ''}${mDone}`);
    renderApp(); return;
  }

  // 궁정 액션
  if (act === 'select-heroine') { S.selectedHeroine = Number(el.dataset.id); sound.sfx('click'); renderApp(); return; }
  if (act === 'talk') { const r = talkHeroine(S, Number(el.dataset.id)); if (!r.ok) toast(r.msg); else { const tt = onTutAction(S, 'talk'); if (tt) toast(tt); } renderApp(); return; }
  if (act === 'feast') { const r = feastHeroine(S, Number(el.dataset.id)); if (!r.ok) toast(r.msg); else { const tt = onTutAction(S, 'feast'); if (tt) toast(tt); } renderApp(); return; }
  if (act === 'bribe') { const r = bribeHeroine(S, Number(el.dataset.id)); if (!r.ok) toast(r.msg); else { const tt = onTutAction(S, 'bribe'); if (tt) toast(tt); } renderApp(); return; }
  if (act === 'night') { const r = enterNightChamber(S, Number(el.dataset.id)); if (!r.ok) toast(r.msg); renderApp(); return; }
  if (act === 'marry') { const r = marryHeroine(S, Number(el.dataset.id)); if (!r.ok) toast(r.msg); renderApp(); return; }
  if (act === 'conceive') { const r = conceiveHeir(S, Number(el.dataset.id)); if (!r.ok) toast(r.msg); renderApp(); return; }
  if (act === 'start-arc') { const r = startHeroineArc(S, Number(el.dataset.id)); if (!r.ok) toast(r.msg); renderApp(); return; }
  if (act === 'arc-pick') { resolveHeroineArc(S, Number(el.dataset.hid), el.dataset.pick); renderApp(); return; }
  if (act === 'general-fate') { resolveGeneralFate(S, el.dataset.choice); renderApp(); return; }
  if (act === 'gift') { const r = giftHeroine(S, Number(el.dataset.hid), el.dataset.rid); if (!r.ok) toast(r.msg); else { const tt = onTutAction(S, 'gift'); if (tt) toast(tt); } renderApp(); return; }

  // 보물창고 / 혈통
  if (act === 'equip-weapon') { const r = equipWeapon(S, el.dataset.id); toast(r.ok ? '병기 장착 완료!' : r.msg); renderApp(); return; }
  if (act === 'use-tool') { const r = useTool(S, el.dataset.id); toast(r.ok ? '비기 도구 발동!' : r.msg); renderApp(); return; }
  if (act === 'educate') { const r = educateHeir(S, Number(el.dataset.kid), el.dataset.trait); if (!r.ok) toast(r.msg); renderApp(); return; }
  if (act === 'sponsor') { const r = sponsorHeir(S, Number(el.dataset.kid)); if (!r.ok) toast(r.msg); renderApp(); return; }
  if (act === 'appoint') { const r = appointHeir(S, Number(el.dataset.kid)); if (!r.ok) toast(r.msg); renderApp(); return; }
  if (act === 'manual-throne') { const r = triggerManualSuccession(S); if (!r.ok) toast(r.msg); renderApp(); return; }

  // 모달 액션
  if (act === 'capture-pact' && S.modal?.type === 'capture' && Number(el.dataset.hid) === S.modal.heroineId) {
    stopApTimer();
    resolveCapturePact(S, S.modal.heroineId, el.dataset.choice);
    onTutAction(S, 'capture-pact');
    renderApp(); scheduleAutopilot(); return;
  }
  if (act === 'gate-pick') { resolveGateChoice(S, el.dataset.choice); renderApp(); return; }
  if (act === 'reunion-next') {
    if (S.pendingGeneral) S.modal = { type: 'general_fate', general: S.pendingGeneral, heroineId: S.selectedHeroine };
    else if (S.pendingLoot) { const l = S.pendingLoot; S.pendingLoot = null; S.modal = { type: 'unbox', relicId: l.id, heroineId: S.selectedHeroine }; sound.sfx('unbox'); }
    else { S.modal = null; }
    saveWarn(autoSave(S)); renderApp(); return;
  }
  if (act === 'prom-act') { const r = resolveYeonhwaPromise(S, el.dataset.path); toast(r.ok ? '약속 선택이 전선과 궁정에 반영됐습니다!' : r.msg); renderApp(); return; }
  if (act === 'prom-h-act') { const r = resolveHeroinePromise(S, Number(el.dataset.hid), el.dataset.path); toast(r.ok ? '서약 결단이 전선과 궁정에 반영됐습니다!' : r.msg); renderApp(); return; }
  if (act === 'raid-def') { const r = resolveRaidDefense(S, el.dataset.mode); toast(r.ok ? '반격 경보 대응 완료!' : r.msg); renderApp(); return; }
  if (act === 'fast-forward') { const r = fastForwardToEvent(S); toast(`도약 ${r.stepped}계절 · ${r.reason}`); renderApp(); return; }
  if (act === 'coronation-ff') { S.modal = null; const r = fastForwardToEvent(S); toast(`왕조 도약 ${r.stepped}계절 · ${r.reason}`); renderApp(); return; }
  if (act === 'night-skip') {
    const hid = Number(el.dataset.hid);
    chooseNightOutcome(S, hid, 'tender');
    if (S.modal) { S.modal = null; toast('연출 생략 · 정치 및 관계 결과가 반영되었습니다.'); }
    saveWarn(autoSave(S)); renderApp(); return;
  }
  if (act === 'delete-slot') { deleteSlotKey(el.dataset.key); toast('손상된 슬롯을 삭제했습니다.'); renderApp(); return; }
  if (act === 'unbox-gift') { giftHeroine(S, Number(el.dataset.hid), el.dataset.rid); renderApp(); return; }
  if (act === 'close-unbox') { S.modal = null; S.activeTab = 'court'; saveWarn(autoSave(S)); renderApp(); return; }
  if (act === 'banter-pick') { resolveBanterChoice(S, Number(el.dataset.hid), el.dataset.kind, el.dataset.pick); renderApp(); return; }
  if (act === 'night-pick') {
    const hid = Number(el.dataset.hid);
    const style = el.dataset.style;
    if (el.dataset.replay === '1') {
      S.modal = { type: 'night', heroineId: hid, step: 1, style, replay: true };
      sound.sfx('silk');
    } else {
      chooseNightOutcome(S, hid, style);
    }
    renderApp(); return;
  }
  if (act === 'scandal-pick') { const r = resolveScandal(S, S.modal.data, el.dataset.key); if (r && !r.ok) toast(r.msg); renderApp(); return; }
  if (act === 'event-pick') { const r = applySeasonEventChoice(S, el.dataset.eid, el.dataset.key); if (r && !r.ok) toast(r.msg); renderApp(); return; }
  if (act === 'throne-pick') { const r = executeSuccession(S, el.dataset.mode, Number(el.dataset.hid), el.dataset.rid ? Number(el.dataset.rid) : null); if (r && !r.ok) toast(r.msg); renderApp(); return; }
  if (act === 'close-modal') {
    if (S.modal?.type === 'help' && UI.helpReturnModal) { S.modal = UI.helpReturnModal; UI.helpReturnModal = null; }
    else { S.modal = null; }
    renderApp(); scheduleAutopilot(); return;
  }

  // 갤러리 & 시스템
  if (act === 'replay-cg') { S.modal = { type: 'night', heroineId: Number(el.dataset.id), step: 0, replay: true }; sound.sfx('night'); renderApp(); return; }
  if (act === 'set-title-cg') { UI.favoriteTitleCg = Number(el.dataset.id); setFavoriteTitleCg(UI.favoriteTitleCg); toast('타이틀 배경으로 지정했습니다!'); renderApp(); return; }
  if (act === 'reset-title-cg') { UI.favoriteTitleCg = null; setFavoriteTitleCg(null); toast('기본 타이틀 배경으로 복원했습니다.'); renderApp(); return; }
  if (act === 'rollback-turn') {
    const prev = rollbackTurn(S);
    if (prev) { S = prev; autoSave(S); renderApp(); toast('직전 계절로 되감았습니다!'); }
    else toast('되감을 기록이 없습니다.');
    return;
  }
  if (act === 'save-slot') { saveWarn(saveToSlot(S, Number(el.dataset.slot))); toast(`슬롯 ${Number(el.dataset.slot) + 1} 저장 완료`); renderApp(); return; }
  if (act === 'export-json') {
    const blob = new Blob([serializeState(S)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `bloodline_v3_${S.era}_${S.t}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('JSON 백업 파일을 내보냈습니다.'); return;
  }
}

document.addEventListener('click', (e) => {
  // 타이프라이터 중 텍스트 영역 클릭 시 즉시 완성
  if (typeTimer && e.target.closest('.cm-text')) { stopTypewriter(); return; }
  const btn = e.target.closest('[data-act]');
  if (btn && !btn.disabled) handleAction(btn);
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'inp-ruler') { UI.rulerInput = e.target.value; return; }
  const ch = e.target.dataset?.vol;
  if (ch) {
    sound.setVolume(ch, Number(e.target.value) / 100);
    const span = e.target.previousElementSibling?.querySelector('span');
    if (span) span.textContent = `${e.target.value}%`;
  }
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'ap-fav-select' && S) {
    ensureAutopilot(S).favHeroineId = Number(e.target.value);
    saveWarn(autoSave(S));
    toast('순애 총애 대상을 변경했습니다.');
    return;
  }
  if (e.target.id === 'inp-import-json' && e.target.files?.[0]) {
    const reader = new FileReader();
    reader.onload = () => {
      try { const v = JSON.parse(reader.result); validateState(v); S = ensureV6State(migrateState(v)); syncMetaFromState(S); autoSave(S); renderApp(); toast('JSON 저장을 복원했습니다!'); }
      catch (err) { toast('불러오기 오류: ' + err.message); }
    };
    reader.readAsText(e.target.files[0]);
  }
});

// PC 키보드 핫키
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (conquest) {
    if (k === 'm') conquest.toggleMute();
    if (e.key === 'Escape' && conquest.preview) exitPreview();
    else if (e.key === 'Escape' || (e.key === ' ' && e.target.tagName !== 'BUTTON')) {
      e.preventDefault();
      conquest.skipIntro();
    }
    if (k === 'p' && !conquest?.preview && ensureAutopilot(S).mode !== 'manual') {
      apPaused = !apPaused;
      scheduleAutopilot();
      toast(apPaused ? '반자동 일시정지' : '반자동 재개');
    }
    return;
  }
  if (k === 'm' && UI.ageConfirmed) { sound.setEnabled(!sound.enabled); renderApp(); return; }
  if (e.key === 'Escape') {
    if (typeTimer) { stopTypewriter(); return; }
    if (UI.showMetaGallery && !S) { UI.showMetaGallery = false; UI.metaReplay = null; renderApp(); return; }
    if (S?.modal?.type === 'help') { toggleHelpModal(); renderApp(); return; }
    // P0-2 모달 보호: 정보/도움말/외교/즉위/승리/칙령/군략만 Esc로 닫힘
    const escapable = ['diplomacy', 'doctrine', 'meta_gallery', 'victory', 'coronation', 'decree'];
    if (S?.modal && escapable.includes(S.modal.type)) { S.modal = null; renderApp(); scheduleAutopilot(); }
    return;
  }
  if ((e.key === ' ' || e.key === 'Enter') && typeTimer) { e.preventDefault(); stopTypewriter(); return; }
  if (!S) return;
  if (k === 'p') {
    const ap = ensureAutopilot(S);
    if (ap.mode === 'manual') { S.modal = { type: 'decree' }; renderApp(); }
    else {
      apPaused = !apPaused;
      if (apPaused) stopApTimer(); else scheduleAutopilot();
      toast(apPaused ? '⏸ 반자동 일시정지' : '▶ 반자동 재개');
      renderApp();
    }
    return;
  }
  if ((e.ctrlKey || e.metaKey) && k === 'k') { e.preventDefault(); toggleHelpModal(); renderApp(); return; }
  if (e.key === '?') { toggleHelpModal(); renderApp(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 's') { e.preventDefault(); saveWarn(saveToSlot(S, 0)); toast('슬롯 1 빠른 저장 완료'); return; }
  if (!S.modal) {
    if (k === '1') { S.activeTab = 'map'; renderApp(); }
    else if (k === '2') { UI.moveFromCity = null; S.activeTab = 'battle'; renderApp(); }
    else if (k === '3') { UI.moveFromCity = null; S.activeTab = 'court'; S.courtUnread = 0; renderApp(); }
    else if (k === '4') { UI.moveFromCity = null; S.activeTab = 'dynasty'; renderApp(); }
    else if (k === '5') { UI.moveFromCity = null; S.activeTab = 'archive'; renderApp(); }
    else if (S.activeTab === 'battle' && S.battle) {
      const map = { q: '돌격', w: '우회', e: '화살', r: '공성', d: '방어', f: '보급', x: '일기토', v: '필살기' };
      if (map[k]) {
        const cmd = map[k];
        const r = executeTactic(S, cmd);
        if (!r.ok && r.msg) toast(r.msg);
        renderApp();
        triggerCurrentBattleFx(cmd);
      }
    }
  }
});

// 지도 휠 줌 & 드래그 팬 & 도시 호버 미니 툴팁
let dragging = false, dragSX = 0, dragSY = 0, startPX = 0, startPY = 0;
document.addEventListener('wheel', (e) => {
  const stage = e.target.closest?.('#map-stage');
  if (!stage) return;
  e.preventDefault();
  UI.mapVT.zoom = Math.max(1, Math.min(3.6, UI.mapVT.zoom + (e.deltaY < 0 ? 0.2 : -0.2)));
  clampPan(); updateMapTransformDom();
}, { passive: false });

document.addEventListener('mousedown', (e) => {
  const stage = e.target.closest?.('#map-stage');
  if (!stage || e.target.closest('.map-inspector,.map-bottom-dock,.map-top-left,.map-zoom-controls,.map-node')) return;
  dragging = true; dragSX = e.clientX; dragSY = e.clientY; startPX = UI.mapVT.panX; startPY = UI.mapVT.panY;
  stage.classList.add('dragging');
});
document.addEventListener('mousemove', (e) => {
  // 지도 드래그
  if (dragging) {
    UI.mapVT.panX = startPX + (e.clientX - dragSX);
    UI.mapVT.panY = startPY + (e.clientY - dragSY);
    clampPan(); updateMapTransformDom();
  }
  // 도시 미니 툴팁
  const tipEl = document.getElementById('map-tooltip');
  const node = e.target.closest?.('.map-node[data-tip]');
  if (tipEl) {
    if (node) {
      const [name, owner, terrain, wall, extra] = node.dataset.tip.split('|');
      tipEl.innerHTML = `<div class="tip-top"><strong>${name}</strong><span>${owner}</span></div><div class="tip-sub">${terrain}</div><div class="tip-meta">${wall} · ${extra}</div>`;
      tipEl.style.left = `${Math.min(window.innerWidth - 236, e.clientX + 14)}px`;
      tipEl.style.top = `${Math.max(60, e.clientY - 58)}px`;
      tipEl.hidden = false;
    } else tipEl.hidden = true;
  }
  // 궁정 3D 초상화 패럴랙스
  const port = document.getElementById('court-portrait');
  if (port && S?.activeTab === 'court') {
    const r = port.getBoundingClientRect();
    const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 360));
    const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 360));
    port.style.transform = `perspective(900px) rotateY(${(dx * 4).toFixed(2)}deg) rotateX(${(-dy * 3).toFixed(2)}deg)`;
  }
});
document.addEventListener('mouseup', () => {
  dragging = false;
  document.getElementById('map-stage')?.classList.remove('dragging');
});

// 화면 회전(세로 ↔ 가로) 및 리사이즈 시 지도 좌표 자동 보정
let lastMobPort = typeof window !== 'undefined' ? window.innerWidth <= 820 : false;
function syncMapViewportForResize() {
  if (!S) return;
  const isMobPort = window.innerWidth <= 820;
  if (isMobPort !== lastMobPort) {
    lastMobPort = isMobPort;
    UI.mapVT = { zoom: 1, panX: 0, panY: 0 };
  } else {
    clampPan();
  }
  updateMapTransformDom();
}
window.addEventListener('orientationchange', () => setTimeout(syncMapViewportForResize, 160));
let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(syncMapViewportForResize, 80);
});

// 모바일 터치 제스처 (지도 1손가락 팬 + 2손가락 핀치 줌 + 더블탭 줌 + touchcancel + rAF 배칭)
let tDragging = false, tMoved = false, tStartX = 0, tStartY = 0, tPanX = 0, tPanY = 0, pinchDist0 = 0, pinchZoom0 = 1;
let swipeStartX = null, lastMapTapTs = 0, mapRaf = null;
const touchDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
const setMapInteracting = (on) => document.getElementById('map-pan-layer')?.classList.toggle('interacting', !!on);
const scheduleMapTransform = () => {
  if (mapRaf) return;
  mapRaf = requestAnimationFrame(() => { mapRaf = null; updateMapTransformDom(); });
};

document.addEventListener('touchstart', (e) => {
  const port = e.target.closest?.('#court-portrait');
  if (port && e.touches.length === 1) { swipeStartX = e.touches[0].clientX; return; }
  const stage = e.target.closest?.('#map-stage');
  if (!stage || e.target.closest('.map-inspector,.map-bottom-dock,.map-top-left,.map-zoom-controls,.map-zoom-controls-mob,.mobile-region-jump,.target-strip,.raid-alert-bar,.promise-top-pill')) return;
  if (e.touches.length === 1) {
    tDragging = true; tMoved = false;
    tStartX = e.touches[0].clientX; tStartY = e.touches[0].clientY;
    tPanX = UI.mapVT.panX; tPanY = UI.mapVT.panY;
  } else if (e.touches.length === 2) {
    tDragging = false; tMoved = true;
    pinchDist0 = touchDist(e.touches); pinchZoom0 = UI.mapVT.zoom;
    setMapInteracting(true);
  }
}, { passive: true });

document.addEventListener('touchmove', (e) => {
  if (!e.target.closest?.('#map-stage')) return;
  if (e.touches.length === 2 && pinchDist0 > 0) {
    e.preventDefault();
    const scale = touchDist(e.touches) / pinchDist0;
    UI.mapVT.zoom = Math.max(1, Math.min(3.6, pinchZoom0 * scale));
    clampPan(); scheduleMapTransform();
  } else if (tDragging && e.touches.length === 1) {
    const dx = e.touches[0].clientX - tStartX;
    const dy = e.touches[0].clientY - tStartY;
    if (!tMoved && Math.hypot(dx, dy) > 9) { tMoved = true; setMapInteracting(true); }
    if (tMoved) {
      e.preventDefault();
      UI.mapVT.panX = tPanX + dx;
      UI.mapVT.panY = tPanY + dy;
      clampPan(); scheduleMapTransform();
    }
  }
}, { passive: false });

const endTouchGesture = (e) => {
  // Seamless handoff when lifting one finger out of a pinch gesture
  if (e.type === 'touchend' && e.touches && e.touches.length === 1 && pinchDist0 > 0) {
    pinchDist0 = 0; tDragging = true; tMoved = true;
    tStartX = e.touches[0].clientX; tStartY = e.touches[0].clientY;
    tPanX = UI.mapVT.panX; tPanY = UI.mapVT.panY;
    return;
  }
  const wasStageTap = e.type === 'touchend' && !tMoved && e.target.closest?.('#map-stage') &&
    !e.target.closest('.map-inspector,.map-bottom-dock,.map-top-left,.map-zoom-controls,.map-zoom-controls-mob,.mobile-region-jump,.target-strip,.map-node');
  if (wasStageTap) {
    const now = performance.now();
    if (now - lastMapTapTs < 300) {
      UI.mapVT.zoom = UI.mapVT.zoom > 1.25 ? 1 : 2.2;
      clampPan(); updateMapTransformDom();
      lastMapTapTs = 0;
    } else lastMapTapTs = now;
  }
  tDragging = false; tMoved = false; pinchDist0 = 0;
  setMapInteracting(false);
  if (e.type === 'touchend' && swipeStartX !== null && S?.activeTab === 'court' && e.changedTouches?.length) {
    const dx = e.changedTouches[0].clientX - swipeStartX;
    if (Math.abs(dx) > 48) {
      S.selectedHeroine = (S.selectedHeroine + (dx < 0 ? 1 : 9)) % 10;
      sound.sfx('click'); renderApp();
    }
  }
  swipeStartX = null;
};
document.addEventListener('touchend', endTouchGesture, { passive: true });
document.addEventListener('touchcancel', endTouchGesture, { passive: true });

// 읽기 전용 디버그 훅 (QA/테스트 검증용)
document.addEventListener('visibilitychange', () => {
  if (!sound.ctx) return;
  if (document.hidden) sound.ctx.suspend().catch(() => {});
  else if (sound.enabled) sound.ensure();
});

window.__V3_DEBUG__ = {
  getAudio: () => ({
    scene: sound.bgmAudio?.key, voice: sound.voiceAudio?.key, gain: sound.bgmGain?.gain.value,
    state: sound.ctx?.state, time: sound.ctx?.currentTime, synth: !!sound.timer,
  }),
  getState: () => S,
  getSummary: () => S ? {
    nation: S.playerNation, era: S.era, t: S.t, gold: S.gold, food: S.food,
    troops: S.nations[S.playerNation].troops,
    ownedCities: getOwnedCities(S, S.playerNation).length,
    relics: S.relics.length, westOpen: S.revealedRegions.includes('west'),
    tab: S.activeTab, modal: S.modal?.type || null,
  } : null,
  forceOpenWest: () => { if (S) { revealWestFrontier(S); renderApp(); } },
  forceEquipGreekFire: () => { if (S) { if (!S.relics.includes('wp_greekfire')) S.relics.push('wp_greekfire'); S.equippedWeapon = 'wp_greekfire'; renderApp(); } },
  forceUnlockHeroineNight: (id = 0) => {
    if (!S) return;
    const h = S.heroines[id]; h.open = true; h.desire = 82; h.trust = 76; h.guard = 18; S.selectedHeroine = id;
    S.nightAP = Math.max(1, S.nightAP || 0);
    if (!S.relics.includes('gift_jade')) S.relics.push('gift_jade');
    S.activeTab = 'court'; renderApp();
  },
  forceLootUnbox: (rid = 'wp_greekfire', hid = 0) => {
    if (!S) return;
    if (!S.relics.includes(rid)) S.relics.push(rid);
    if (!S.collectedRelics.includes(rid)) S.collectedRelics.push(rid);
    S.modal = { type: 'unbox', relicId: rid, heroineId: hid }; renderApp();
  },
  forceGeneralFate: (name = '완안진', nationId = 2) => {
    if (!S) return;
    S.pendingGeneral = { name, nationId, cityName: '요양' };
    S.modal = { type: 'general_fate', general: S.pendingGeneral, heroineId: nationId }; renderApp();
  },
  forceCapitalFall: (cityId = 8) => {
    if (!S) return;
    const c = S.cities[cityId] || S.cities[8];
    S.modal = { type: 'capital_fall', cityId: c.id, nationId: c.origin, heroineId: c.origin, foeDestroyed: true, lootGold: 1100 }; renderApp();
  },
  forceIncomingSiege: (cityId = 0, attackerId = 2) => {
    if (!S) return;
    const c = S.cities[cityId] || S.cities[0];
    S.modal = { type: 'incoming_siege', data: { cityId: c.id, cityName: c.name, attackerId, enemyTroops: 3200 } }; renderApp();
  },
  forceHeirYouth: () => {
    if (!S) return;
    S.modal = { type: 'heir_youth', data: { kidId: 1, ageMark: 12, kidName: '왕린', motherName: S.heroines[0].name } }; renderApp();
  },
  forceDecreeModal: () => {
    if (!S) return;
    S.modal = { type: 'decree' }; renderApp();
  },
  forceDoctrineModal: () => {
    if (!S) return;
    ensureV6State(S);
    S.modal = { type: 'doctrine' }; renderApp();
  },
  stepAutopilot: () => { if (!S) return null; const r = stepAutopilot(S); renderApp(); return r; },
};

// Steam Deck / XInput 게임패드 지원 (LB/RB 탭 · B 닫기 · Y 도움말 · Start 반자동 칙령)
startGamepadLoop((action) => {
  if (!S) return;
  if (conquest) {
    if (action === 'back') conquest.preview ? exitPreview() : conquest.skipIntro();
    return;
  }
  const tabs = ['map', 'battle', 'court', 'dynasty', 'archive'];
  if (action === 'prev_tab' || action === 'next_tab') {
    const i = Math.max(0, tabs.indexOf(S.activeTab));
    const next = tabs[(i + (action === 'next_tab' ? 1 : 4)) % 5];
    if (next !== 'map') UI.moveFromCity = null;
    if (next === 'court') S.courtUnread = 0;
    S.activeTab = next;
    renderApp();
  } else if (action === 'back') {
    if (S.modal && ['diplomacy', 'doctrine', 'meta_gallery', 'victory', 'coronation', 'decree', 'help'].includes(S.modal.type)) {
      S.modal = null; renderApp();
    }
  } else if (action === 'help') {
    toggleHelpModal(); renderApp();
  } else if (action === 'autopilot') {
    const ap = ensureAutopilot(S);
    if (ap.mode === 'manual') S.modal = { type: 'decree' };
    else { apPaused = !apPaused; if (apPaused) stopApTimer(); else scheduleAutopilot(); }
    renderApp();
  }
});

bindOrientAutoSync(() => { syncMapViewportForResize(); renderApp(); });

if (window.STEAM_BRIDGE?.cloudLoad) {
  document.getElementById('app').textContent = '저장 기록을 확인하고 있습니다…';
  restoreCloudSaves(window.STEAM_BRIDGE).catch(() => []).finally(renderApp);
} else {
  renderApp();
}
