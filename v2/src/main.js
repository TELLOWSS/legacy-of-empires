// 제국의 혈통 V2 — 앱 부트스트랩 · 단일 이벤트 위임 · 5대 핵심 화면 쉘
import { NATIONS } from './data/world.js';
import {
  createInitialState, yearSeason, getOwnedCities, esc,
  autoSave, saveToSlot, loadFromKey, serializeState, validateState,
} from './engine/state.js';
import {
  doRecruit, doFarm, doTrade, doFortify, doEnvoy, doAlliance, doBreakAlliance,
  setTax, pacifyCity, applySeasonEventChoice, nextSeason,
} from './engine/economy.js';
import { startBattle, executeTactic, retreatBattle } from './engine/combat.js';
import {
  resolveCapturePact, talkHeroine, feastHeroine, resolveBanterChoice, bribeHeroine,
  enterNightChamber, chooseNightOutcome, marryHeroine, conceiveHeir, resolveScandal,
} from './engine/relationship.js';
import { educateHeir, sponsorHeir, appointHeir, triggerManualSuccession, executeSuccession } from './engine/dynasty.js';
import { sound } from './engine/audio.js';
import { renderTitleView } from './ui/titleView.js';
import { renderMapView } from './ui/mapView.js';
import { renderBattleView } from './ui/battleView.js';
import { renderCourtView } from './ui/courtView.js';
import { renderDynastyView } from './ui/dynastyView.js';
import { renderArchiveView } from './ui/archiveView.js';
import { renderModal } from './ui/modals.js';

const ASSETS = window.__BLOODLINE_ASSETS__ || {};

const NAV_ITEMS = [
  { id: 'map', label: '대륙 지도', icon: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6zm6-3v15m6-12v15' },
  { id: 'battle', label: '출정 전장', icon: 'M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2' },
  { id: 'court', label: '후궁 · 밀회', icon: 'M12 21s-7-4.5-9.5-9A5.5 5.5 0 0112 6.5 5.5 5.5 0 0121.5 12c-2.5 4.5-9.5 9-9.5 9z', cls: 'nav-court' },
  { id: 'dynasty', label: '왕좌 · 계승', icon: 'M3 18h18l-2-10-4.5 4L12 5l-2.5 7L5 8l-2 10z' },
  { id: 'archive', label: '서고 · 설정', icon: 'M4 19.5A2.5 2.5 0 016.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z' },
];

let state = null;
const ui = {
  pickNation: 0,
  pickDiff: 1,
  rulerName: '',
  mapLayer: 'owner',
  shakeBattle: false,
  showVfx: false,
  toastTimer: null,
};

function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => { el.textContent = ''; }, 2600);
}

function syncAudioScene() {
  if (!state) return sound.setScene('title');
  if (state.modal?.type === 'scandal' || state.modal?.type === 'throne') return sound.setScene('drama');
  if (state.battle) return sound.setScene('battle');
  if (state.activeTab === 'court' || state.modal?.type === 'night') return sound.setScene('court');
  sound.setScene('map');
}

function render() {
  const root = document.getElementById('app');
  if (!root) return;
  syncAudioScene();

  if (!state) {
    root.innerHTML = renderTitleView(ui, ASSETS);
    return;
  }

  const pn = NATIONS[state.playerNation];
  const owned = getOwnedCities(state, state.playerNation).length;
  const troops = state.nations[state.playerNation].troops;
  const jealousAlert = state.heroines.some((h) => h.jealousy >= 55 && (h.married || h.lover));
  const heirAlert = state.kids.some((k) => k.age >= 18) && state.ruler.age >= 56;

  let body = '';
  if (state.activeTab === 'map') body = renderMapView(state, ui, ASSETS);
  else if (state.activeTab === 'battle') body = renderBattleView(state, ui, ASSETS);
  else if (state.activeTab === 'court') body = renderCourtView(state, ui, ASSETS);
  else if (state.activeTab === 'dynasty') body = renderDynastyView(state, ui, ASSETS);
  else body = renderArchiveView(state, ui, ASSETS);

  root.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <div class="brand-cluster">
          <div class="nation-orb" style="color:${pn.color};border-color:${pn.color};">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${pn.sealPath}"/></svg>
          </div>
          <div>
            <b>${esc(pn.name)} · 제${state.era}대 ${esc(state.ruler.name)}</b>
            <span>${yearSeason(state.t)} (${Math.floor(state.ruler.age)}세)</span>
          </div>
        </div>

        <div class="hud-stats">
          <div class="hud-stat"><span>국고</span><b>${state.gold.toLocaleString()}</b></div>
          <div class="hud-stat"><span>식량</span><b>${state.food.toLocaleString()}</b></div>
          <div class="hud-stat"><span>병력</span><b>${(state.battle?.a ?? troops).toLocaleString()}</b></div>
          <div class="hud-stat"><span>거점</span><b>${owned}/24</b></div>
          <div class="hud-stat"><span>안정</span><b>${state.stability}</b></div>
          <div class="hud-stat ap-day"><span>낮 AP</span><b>${state.dayAP}/2</b></div>
          <div class="hud-stat ap-night"><span>밤 AP</span><b>${state.nightAP}/1</b></div>
          ${state.scandalHeat > 0 ? `<div class="hud-stat heat"><span>소문</span><b>${state.scandalHeat}</b></div>` : ''}
        </div>

        <div class="hud-actions">
          <button class="btn-ghost" data-action="quick-save" title="슬롯 1 빠른 저장">저장</button>
          <button class="btn-gold" data-action="next-season" ${state.battle || state.ended ? 'disabled' : ''}>다음 계절 →</button>
        </div>
      </header>

      <div class="main-layout">
        <nav class="sidebar" aria-label="주요 메뉴">
          ${NAV_ITEMS.map((item) => {
            const dot = (item.id === 'court' && (jealousAlert || state.nightAP > 0)) || (item.id === 'dynasty' && heirAlert);
            return `<button class="nav-btn ${item.cls || ''} ${state.activeTab === item.id ? 'active' : ''}" data-action="go-tab" data-tab="${item.id}" ${state.battle && item.id !== 'battle' ? 'disabled' : ''}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${item.icon}"/></svg>
              <span>${item.label}</span>
              ${dot ? '<i class="nav-dot" aria-hidden="true"></i>' : ''}
            </button>`;
          }).join('')}
          <div class="sidebar-foot">
            <button class="btn-ghost" data-action="toggle-audio">${sound.enabled ? '🔊 음향 켜짐' : '🔇 음향 꺼짐'}</button>
          </div>
        </nav>

        <main class="stage">
          <div class="rhythm-strip">
            <div class="rhythm-msg">📜 ${esc(state.log[0] || '')}</div>
            <div class="rhythm-pills">
              ${!state.battle && state.dayAP > 0 ? `<span class="badge-clean">☀ 낮: 정복 · 내정 가능</span>` : ''}
              ${!state.battle && state.nightAP > 0 ? `<span class="badge-19">🌙 밤: 밀회 · 침전 가능</span>` : ''}
              ${!state.battle && state.dayAP === 0 && state.nightAP === 0 ? `<button class="btn-gold" style="padding:4px 12px;font-size:12px;" data-action="next-season">행동 완료 · 다음 계절</button>` : ''}
            </div>
          </div>
          ${body}
        </main>
      </div>
    </div>
    ${renderModal(state, ASSETS)}
  `;

  ui.shakeBattle = false;
  ui.showVfx = false;
}

function handleAction(el) {
  const act = el.dataset.action;
  if (!act) return;
  sound.ensure();

  if (act === 'scroll-select') {
    document.getElementById('select-nation')?.scrollIntoView({ behavior: 'smooth' });
    return;
  }
  if (act === 'pick-nation') {
    ui.pickNation = Number(el.dataset.id);
    ui.rulerName = NATIONS[ui.pickNation].defaultRuler;
    sound.sfx('click');
    render();
    return;
  }
  if (act === 'pick-diff') {
    ui.pickDiff = Number(el.dataset.id);
    sound.sfx('click');
    render();
    return;
  }
  if (act === 'start-game') {
    const inp = document.getElementById('ruler-name-input');
    const name = inp ? inp.value.trim() : ui.rulerName;
    state = createInitialState(ui.pickNation, ui.pickDiff, name);
    autoSave(state);
    sound.sfx('bell');
    sound.startLoop();
    render();
    toast(`${NATIONS[state.playerNation].name} 제1대 ${state.ruler.name}, 패업이 시작되었습니다!`);
    return;
  }
  if (act === 'load-slot') {
    try {
      const loaded = loadFromKey(el.dataset.key);
      if (loaded) {
        state = loaded;
        sound.startLoop();
        render();
        toast(`왕조를 불러왔습니다 · ${yearSeason(state.t)}`);
      }
    } catch (e) {
      toast('불러오기 실패: ' + e.message);
    }
    return;
  }
  if (act === 'toggle-audio') {
    sound.setEnabled(!sound.enabled);
    render();
    return;
  }

  if (!state) return;

  let res = null;
  switch (act) {
    case 'go-tab':
      if (!state.battle || el.dataset.tab === 'battle') {
        state.activeTab = el.dataset.tab;
        sound.sfx('click');
      }
      break;
    case 'go-title':
      if (confirm('저장하지 않은 변경분은 사라집니다. 처음 화면으로 돌아갈까요?')) {
        state = null;
        sound.setScene('title');
      }
      break;
    case 'quick-save':
      saveToSlot(state, 0);
      toast('슬롯 1 + 자동 저장 완료');
      return;
    case 'save-slot':
      saveToSlot(state, Number(el.dataset.slot));
      toast(`슬롯 ${Number(el.dataset.slot) + 1} 저장 완료`);
      break;
    case 'export-json': {
      const blob = new Blob([serializeState(state)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `bloodline_v2_${NATIONS[state.playerNation].key}_t${state.t}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast('JSON 백업 파일 내보내기 완료');
      return;
    }
    case 'map-layer': ui.mapLayer = el.dataset.layer; break;
    case 'select-city': state.selectedCity = Number(el.dataset.id); sound.sfx('click'); break;
    case 'open-heroine':
      state.selectedHeroine = Number(el.dataset.id);
      state.activeTab = 'court';
      break;
    case 'select-heroine': state.selectedHeroine = Number(el.dataset.id); sound.sfx('click'); break;
    case 'recruit': res = doRecruit(state); break;
    case 'farm': res = doFarm(state); break;
    case 'trade': res = doTrade(state); break;
    case 'fortify': res = doFortify(state, Number(el.dataset.id)); break;
    case 'pacify-merciful': res = pacifyCity(state, Number(el.dataset.id), 2); break;
    case 'pacify-brutal': res = pacifyCity(state, Number(el.dataset.id), 1); break;
    case 'set-tax': setTax(state, Number(el.dataset.level)); break;
    case 'envoy': res = doEnvoy(state, Number(el.dataset.id)); break;
    case 'alliance': res = doAlliance(state, Number(el.dataset.id)); break;
    case 'break-ally': res = doBreakAlliance(state, Number(el.dataset.id)); break;
    case 'start-battle': res = startBattle(state, Number(el.dataset.id)); break;
    case 'tactic':
      res = executeTactic(state, el.dataset.cmd);
      ui.shakeBattle = true;
      ui.showVfx = true;
      break;
    case 'retreat':
      if (confirm('현재 병력으로 퇴각하시겠습니까?')) retreatBattle(state);
      break;
    case 'pact-choice':
      resolveCapturePact(state, Number(el.dataset.hid), el.dataset.choice);
      break;
    case 'heroine-talk': res = talkHeroine(state, Number(el.dataset.id)); break;
    case 'heroine-feast': res = feastHeroine(state, Number(el.dataset.id)); break;
    case 'banter-choice': resolveBanterChoice(state, Number(el.dataset.hid), el.dataset.kind, el.dataset.pick); break;
    case 'heroine-bribe': res = bribeHeroine(state, Number(el.dataset.id)); break;
    case 'heroine-night': res = enterNightChamber(state, Number(el.dataset.id)); break;
    case 'night-choose': chooseNightOutcome(state, Number(el.dataset.hid), el.dataset.style); break;
    case 'heroine-marry': res = marryHeroine(state, Number(el.dataset.id)); break;
    case 'heroine-child': res = conceiveHeir(state, Number(el.dataset.id)); break;
    case 'resolve-scandal':
      if (state.modal?.data) res = resolveScandal(state, state.modal.data, el.dataset.choice);
      break;
    case 'season-event':
      res = applySeasonEventChoice(state, el.dataset.eid, el.dataset.choice);
      break;
    case 'edu-heir': res = educateHeir(state, Number(el.dataset.id), el.dataset.trait); break;
    case 'sponsor-heir': res = sponsorHeir(state, Number(el.dataset.id)); break;
    case 'appoint-heir': res = appointHeir(state, Number(el.dataset.id)); break;
    case 'manual-succession': res = triggerManualSuccession(state); break;
    case 'exec-succession':
      res = executeSuccession(state, el.dataset.mode, Number(el.dataset.heir) || null, Number(el.dataset.rival) || null);
      break;
    case 'next-season': res = nextSeason(state); break;
    case 'close-modal': state.modal = null; break;
    default: break;
  }

  if (res && res.ok === false && res.msg) toast(res.msg);
  else if (state && state.log[0] && ['recruit', 'farm', 'trade', 'fortify', 'envoy', 'alliance', 'heroine-talk', 'heroine-feast', 'heroine-bribe', 'heroine-marry', 'heroine-child'].includes(act)) {
    toast(state.log[0]);
  }
  render();
}

document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-action]');
  if (target && !target.disabled && target.tagName !== 'INPUT') handleAction(target);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    const city = e.target.closest('.city-node[data-action]');
    if (city) {
      e.preventDefault();
      handleAction(city);
    }
  }
  if (e.key === 'Escape' && state?.modal && ['cine_moment', 'victory'].includes(state.modal.type)) {
    state.modal = null;
    render();
  }
});

// Subtle 3D mouse parallax on court portrait
document.addEventListener('mousemove', (e) => {
  const card = document.querySelector('.parallax-card');
  if (!card) return;
  const r = card.getBoundingClientRect();
  if (e.clientX < r.left - 80 || e.clientX > r.right + 80 || e.clientY < r.top - 80 || e.clientY > r.bottom + 80) {
    card.style.transform = '';
    return;
  }
  const dx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 6;
  const dy = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * -6;
  card.style.transform = `perspective(900px) rotateY(${dx.toFixed(2)}deg) rotateX(${dy.toFixed(2)}deg)`;
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'ruler-name-input') ui.rulerName = e.target.value;
  if (e.target.dataset.action === 'audio-vol') {
    sound.setVolume(Number(e.target.value) / 100);
    const lbl = e.target.previousElementSibling;
    if (lbl) lbl.textContent = `마스터 음량 (${e.target.value}%)`;
  }
});

document.addEventListener('change', (e) => {
  if (e.target.dataset.action === 'import-json' && e.target.files?.[0]) {
    const file = e.target.files[0];
    file.text().then((txt) => {
      const parsed = JSON.parse(txt);
      validateState(parsed);
      state = parsed;
      autoSave(state);
      render();
      toast('JSON 백업 복원 완료!');
    }).catch((err) => toast('복원 오류: ' + err.message));
  }
});

// Expose read-only hook for QA testing
window.__V2_DEBUG__ = {
  getState: () => state,
  setState: (s) => { state = s; render(); },
};

render();
