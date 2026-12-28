// 제국의 혈통 V3.5 — 상태 스키마 · 저장/손상격리 · 마이그레이션 · 5턴 롤백 · 영구 메타 갤러리
import { NATIONS, CITIES, ADJ } from '../data/world.js';
import { HEROINES, HEIR_TRAITS } from '../data/heroines.js';
import { DIFFICULTIES } from '../data/events.js';
import { unlockPlatformAchievement, cloudMirrorSave } from './platform.js';

export const APP_VERSION = 'V7.3';
export const SAVE_VERSION = 3;
export const AUTOSAVE_KEY = 'bloodline_v3_autosave';
export const PREV_AUTO_KEY = 'bloodline_v3_prev_auto';
export const SLOT_KEYS = ['bloodline_v3_slot_0', 'bloodline_v3_slot_1', 'bloodline_v3_slot_2'];
export const META_KEY = 'bloodline_v3_meta';

export const clamp = (v, min = 0, max = 100) => Math.max(min, Math.min(max, v));
export const esc = (str) => String(str ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export function loadMeta() {
  const empty = { heroinesMet: [], nightCgs: [], collectedRelics: [], achievements: [], favoriteTitleCg: null, hallOfFame: [] };
  if (typeof localStorage === 'undefined') return empty;
  try {
    const raw = JSON.parse(localStorage.getItem(META_KEY) || '{}');
    return {
      heroinesMet: Array.isArray(raw.heroinesMet) ? raw.heroinesMet : [],
      nightCgs: Array.isArray(raw.nightCgs) ? raw.nightCgs : [],
      collectedRelics: Array.isArray(raw.collectedRelics) ? raw.collectedRelics : [],
      achievements: Array.isArray(raw.achievements) ? raw.achievements : [],
      favoriteTitleCg: Number.isInteger(raw.favoriteTitleCg) ? raw.favoriteTitleCg : null,
      hallOfFame: Array.isArray(raw.hallOfFame) ? raw.hallOfFame : [],
    };
  } catch { return empty; }
}

export function saveMeta(meta) {
  if (typeof localStorage === 'undefined') return;
  try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch {}
}

export function setFavoriteTitleCg(id) {
  const meta = loadMeta();
  meta.favoriteTitleCg = Number.isInteger(id) ? id : null;
  saveMeta(meta);
}

export function recordMeta(bucket, id) {
  const meta = loadMeta();
  if (Array.isArray(meta[bucket]) && !meta[bucket].includes(id)) {
    meta[bucket].push(id);
    saveMeta(meta);
  }
}

export function syncMetaFromState(s) {
  if (!s) return;
  const meta = loadMeta();
  let dirty = false;
  for (const id of (s.gallery?.heroinesMet || [])) if (!meta.heroinesMet.includes(id)) { meta.heroinesMet.push(id); dirty = true; }
  for (const id of (s.gallery?.nightCgs || [])) if (!meta.nightCgs.includes(id)) { meta.nightCgs.push(id); dirty = true; }
  for (const id of (s.collectedRelics || [])) if (!meta.collectedRelics.includes(id)) { meta.collectedRelics.push(id); dirty = true; }
  for (const id of (s.achievements || [])) if (!meta.achievements.includes(id)) { meta.achievements.push(id); dirty = true; }
  if (dirty) saveMeta(meta);
}

export function defaultAutopilot(favId = 0) {
  return {
    mode: 'manual',
    speed: 1,
    war: 'expand',
    tactic: 'siege',
    court: 'harem',
    crisis: 'ask',
    favHeroineId: favId,
    pauses: {
      capital: true,
      night: true,
      drama: true,
      general: true,
      promise: true,
      dynasty: true,
      siege: true,
    },
  };
}

// 하위 호환 V3.0~V3.6 저장 상태 마이그레이션
export function migrateState(v) {
  if (!v || typeof v !== 'object') return v;
  if (!Array.isArray(v.promises)) v.promises = [];
  if (!Array.isArray(v.pastEraRecords)) v.pastEraRecords = [];
  if (!Array.isArray(v.recruitedGenerals)) v.recruitedGenerals = [];
  if (!Array.isArray(v.executedGenerals)) v.executedGenerals = [];
  if (!v.usedGenerals || typeof v.usedGenerals !== 'object') v.usedGenerals = {};
  if (!v.generalEncounters || typeof v.generalEncounters !== 'object') v.generalEncounters = {};
  if (!v.citySiegeBonus || typeof v.citySiegeBonus !== 'object') v.citySiegeBonus = {};
  if (!v.wonderLevels || typeof v.wonderLevels !== 'object') v.wonderLevels = {};
  if (typeof v.permanentTaxBonus !== 'number') v.permanentTaxBonus = 0;
  if (typeof v.raidAlert === 'undefined') v.raidAlert = null;
  if (typeof v.nextRaidAllowed !== 'number') v.nextRaidAllowed = 0;
  if (typeof v.nextInvasionAllowed !== 'number') v.nextInvasionAllowed = 6;
  if (typeof v.coalitionStage !== 'number') v.coalitionStage = 0;
  if (typeof v.lastJealousySeason !== 'number') v.lastJealousySeason = -10;
  if (typeof v.lastRumorSeason !== 'number') v.lastRumorSeason = -10;
  if (typeof v.lastAmbushSeason !== 'number') v.lastAmbushSeason = -10;
  if (typeof v.coronationShown !== 'boolean') v.coronationShown = false;
  if (!v.autopilot || typeof v.autopilot !== 'object') v.autopilot = defaultAutopilot(v.playerNation || 0);
  if (!v.autopilot.pauses || typeof v.autopilot.pauses !== 'object') v.autopilot.pauses = defaultAutopilot(v.playerNation || 0).pauses;
  if (!v.gallery) v.gallery = { heroinesMet: [v.playerNation || 0], nightCgs: [] };
  if (!Array.isArray(v.rollbackStack)) v.rollbackStack = [];
  if (Array.isArray(v.heroines)) {
    v.heroines.forEach((h, i) => {
      if (!h.uid) h.uid = `g${v.era || 1}_h${i}`;
      if (typeof h.act !== 'number') h.act = 1;
      if (typeof h.arcDone !== 'boolean') h.arcDone = false;
      if (typeof h.ambushSeen !== 'boolean') h.ambushSeen = false;
      if (!Array.isArray(h.pickedBanter)) h.pickedBanter = [];
    });
  }
  if (Array.isArray(v.kids)) {
    v.kids.forEach((k) => { if (!Array.isArray(k.youthEvents)) k.youthEvents = []; });
  }
  if (typeof v.warFirst !== 'boolean') v.warFirst = true;
  if (!Array.isArray(v.lastSeasonBattles)) v.lastSeasonBattles = [];
  if (typeof v.courtUnread !== 'number') v.courtUnread = 0;
  if (typeof v.techPts !== 'number') v.techPts = 6;
  if (!Array.isArray(v.doctrines)) v.doctrines = [];
  if (!Array.isArray(v.missions)) v.missions = [];
  if (typeof v.battlesWon !== 'number') v.battlesWon = 0;
  if (typeof v.missionsDone !== 'number') v.missionsDone = 0;
  if (typeof v.missionSeq !== 'number') v.missionSeq = 1;
  if (!v.generalXP || typeof v.generalXP !== 'object') v.generalXP = {};
  if (!Array.isArray(v.completedRegions)) v.completedRegions = [];
  if (typeof v.winStreak !== 'number') v.winStreak = 0;
  if (!v.tut || typeof v.tut !== 'object') v.tut = { active: false, step: 0, done: true, rewarded: false, recruited: false, talked: false, wallBroken: false };
  if (typeof v.activeCommander !== 'string' || !v.activeCommander) {
    v.activeCommander = NATIONS[v.playerNation || 0]?.generals?.[0] || '';
  }
  if (Array.isArray(v.cities) && Array.isArray(v.nations)) {
    const missingArmy = v.cities.some((c) => !c.army || typeof c.army.inf !== 'number');
    if (missingArmy) {
      for (const n of v.nations) {
        distributeTotalToCities(v, n.id, Math.max(0, n.troops || 0));
      }
    }
    for (const c of v.cities) {
      if (typeof c.spec === 'undefined') c.spec = null;
      if (typeof c.governor === 'undefined') c.governor = null;
    }
  }
  return v;
}

export function armyTotal(a) {
  if (!a) return 0;
  return Math.max(0, (a.inf || 0) + (a.cav || 0) + (a.arc || 0) + (a.siege || 0));
}

export function splitArmyByMix(total, mix = [0.35, 0.25, 0.28, 0.12]) {
  const t = Math.max(0, Math.round(total || 0));
  const inf = Math.floor(t * mix[0]);
  const cav = Math.floor(t * mix[1]);
  const arc = Math.floor(t * mix[2]);
  const siege = Math.max(0, t - inf - cav - arc);
  return { inf, cav, arc, siege };
}

export function addArmy(dst, delta) {
  dst.inf = Math.max(0, Math.round((dst.inf || 0) + (delta.inf || 0)));
  dst.cav = Math.max(0, Math.round((dst.cav || 0) + (delta.cav || 0)));
  dst.arc = Math.max(0, Math.round((dst.arc || 0) + (delta.arc || 0)));
  dst.siege = Math.max(0, Math.round((dst.siege || 0) + (delta.siege || 0)));
  return dst;
}

export function scaleArmy(a, ratio) {
  const r = Math.max(0, ratio);
  return {
    inf: Math.max(0, Math.round((a.inf || 0) * r)),
    cav: Math.max(0, Math.round((a.cav || 0) * r)),
    arc: Math.max(0, Math.round((a.arc || 0) * r)),
    siege: Math.max(0, Math.round((a.siege || 0) * r)),
  };
}

export function syncNationTroopsFromCities(s, nationId) {
  const n = s.nations[nationId];
  if (!n) return 0;
  let sum = 0;
  for (const c of s.cities) if (c.owner === nationId) sum += armyTotal(c.army);
  n.troops = sum;
  return sum;
}

export function distributeTotalToCities(s, nationId, total) {
  const owned = s.cities.filter((c) => c.owner === nationId);
  if (!owned.length) return;
  const prof = NATIONS[nationId] || NATIONS[0];
  const weights = owned.map((c) => {
    const isCap = c.capital ? 1.65 : 1.0;
    const isFront = (ADJ[c.id] || []).some((e) => s.cities[e.to] && s.cities[e.to].owner !== nationId) ? 1.3 : 0.85;
    return isCap * isFront;
  });
  const wSum = weights.reduce((a, b) => a + b, 0) || 1;
  let rem = Math.max(0, Math.round(total));
  owned.forEach((c, i) => {
    const share = i === owned.length - 1 ? rem : Math.round((total * weights[i]) / wSum);
    const take = Math.max(0, Math.min(rem, share));
    rem -= take;
    c.army = splitArmyByMix(take, prof.mix);
  });
  if (s.nations[nationId]) s.nations[nationId].troops = owned.reduce((acc, c) => acc + armyTotal(c.army), 0);
}

// Legacy compatibility: if tests/scripts mutate s.nations[i].troops directly, sync delta into city garrisons
export function reconcileNationArmy(s, nationId) {
  const n = s.nations[nationId];
  if (!n) return;
  const owned = s.cities.filter((c) => c.owner === nationId);
  if (!owned.length) { n.troops = 0; return; }
  const cur = owned.reduce((acc, c) => acc + armyTotal(c.army), 0);
  const diff = Math.round((n.troops || 0) - cur);
  if (diff === 0) return;
  if (cur <= 0 || diff < -cur * 0.65 || diff > cur * 0.65) {
    distributeTotalToCities(s, nationId, Math.max(0, n.troops || 0));
    return;
  }
  const ratio = Math.max(0, (cur + diff) / cur);
  for (const c of owned) c.army = scaleArmy(c.army, ratio);
  syncNationTroopsFromCities(s, nationId);
}

export function isCitySupplied(s, cityId) {
  const c = s.cities[cityId];
  if (!c) return false;
  const owned = s.cities.filter((x) => x.owner === c.owner);
  if (!owned.length) return false;
  const hub = owned.find((x) => x.capital) || [...owned].sort((a, b) => b.econ - a.econ)[0];
  if (!hub) return false;
  if (hub.id === c.id) return true;
  const visited = new Set([hub.id]);
  const q = [hub.id];
  while (q.length) {
    const cur = q.shift();
    for (const e of (ADJ[cur] || [])) {
      const nb = s.cities[e.to];
      if (!nb || nb.owner !== c.owner || visited.has(nb.id)) continue;
      if (nb.id === c.id) return true;
      visited.add(nb.id);
      q.push(nb.id);
    }
  }
  return false;
}

export function getCityPincerInfo(s, targetCityId, nationId = s.playerNation) {
  const edges = (ADJ[targetCityId] || [])
    .map((e) => s.cities[e.to])
    .filter((c) => c && c.owner === nationId);
  const active = edges.filter((c) => armyTotal(c.army) >= 250).sort((a, b) => armyTotal(b.army) - armyTotal(a.army));
  const count = active.length;
  const extra = (nationId === s.playerNation && count >= 2)
    ? ((s.doctrines?.includes('mob_2') ? 10 : 0) + (nationId === 9 ? 10 : 0))
    : 0;
  return {
    count,
    fromIds: active.map((c) => c.id),
    primaryId: active[0]?.id ?? edges[0]?.id ?? null,
    bonusPct: (count >= 3 ? 28 : count === 2 ? 20 : 0) + extra,
    moraleHit: count >= 3 ? 20 : count === 2 ? 15 : 0,
  };
}

export function createInitialState(nationId = 0, diffId = 1, rulerName = '') {
  const nation = NATIONS[nationId] || NATIONS[0];
  const diff = DIFFICULTIES[diffId] || DIFFICULTIES[1];

  const cities = CITIES.map((c) => ({
    id: c.id, name: c.name, origin: c.origin, region: c.region, owner: c.origin,
    capital: c.capital, terrain: c.terrain, wall: c.baseWall, maxWall: c.baseWall,
    econ: c.econ, farm: c.farm, pop: c.pop,
    army: { inf: 0, cav: 0, arc: 0, siege: 0 },
    spec: null, governor: null,
    loyal: c.origin === nationId ? 82 : 76, revolt: 0, revoltDue: null, occupied: false, rule: 0, taxHalted: false,
  }));

  const nations = NATIONS.map((n) => ({
    id: n.id, alive: true,
    troops: Math.round(n.startTroops * (n.id === nationId ? 1.0 : (0.92 + diff.def * 0.14))),
    gold: n.startGold, food: n.startFood,
    relation: n.id === nationId ? 100 : 38, ally: false, truceUntil: -1,
  }));

  // Distribute real starting armies across each nation's 4 cities (capitals + frontiers weighted)
  const tmpState = { cities, nations };
  for (const n of nations) distributeTotalToCities(tmpState, n.id, n.troops);

  const heroines = HEROINES.map((h) => ({
    id: h.id, uid: `g1_h${h.id}`, era: 1, name: h.name, title: h.title, age: h.age, origin: h.nation,
    open: h.nation === nationId, capturedFrom: false, pactCity: null, pactStep: 0,
    desire: h.nation === nationId ? 38 : 22, trust: h.nation === nationId ? 44 : 26,
    guard: h.nation === nationId ? 24 : 58, jealousy: 0,
    married: false, lover: false, estranged: false, hasChildWithEra: false,
    intimacyCount: 0, lastNightSeason: -1, sceneNote: '',
    act: 1, arcDone: false, ambushSeen: false, pickedBanter: [],
    memories: h.nation === nationId ? [`1184년 봄 · ${nation.name} 궁정에서 마주했다.`] : [],
  }));

  const revealedRegions = nation.region === 'west'
    ? ['west', 'silk', 'east']
    : (nation.region === 'silk' ? ['east', 'silk', 'west'] : ['east', 'silk']);

  const startRelics = [];
  if (nationId === 0) startRelics.push('hl_sillok');
  else if (nationId === 1) startRelics.push('hl_paiza');
  else if (nationId === 7) startRelics.push('hl_crown');
  else if (nationId === 9) startRelics.push('hl_orb');
  startRelics.push('tl_antidote');

  // 초기 영구 도감 갱신 (오직 새 게임 생성 시에만!)
  const initialMeta = loadMeta();
  if (!initialMeta.heroinesMet.includes(nationId)) initialMeta.heroinesMet.push(nationId);
  for (const rid of startRelics) if (!initialMeta.collectedRelics.includes(rid)) initialMeta.collectedRelics.push(rid);
  saveMeta(initialMeta);

  return {
    version: SAVE_VERSION,
    appVersion: APP_VERSION,
    playerNation: nationId,
    diffId,
    t: 0,
    dayAP: 3,
    nightAP: 1,
    warFirst: true,
    courtUnread: 0,
    lastSeasonBattles: [],
    techPts: 6,
    doctrines: [],
    missions: [],
    battlesWon: 0,
    missionsDone: 0,
    missionSeq: 1,
    generalXP: {},
    completedRegions: [],
    winStreak: 0,
    activeCommander: nation.generals?.[0] || '',
    era: 1,
    ruler: {
      name: (rulerName || nation.defaultRuler).slice(0, 14),
      age: nation.rulerAge,
      trait: HEIR_TRAITS[nationId % HEIR_TRAITS.length].key,
      scarred: false,
      generation: 1,
    },
    gold: Math.round(nation.startGold * (0.9 + diff.econ * 0.1)),
    food: nation.startFood,
    prestige: 50,
    stability: 84,
    scandalHeat: 0,
    permanentTaxBonus: 0,
    tax: 1,
    revealedRegions,
    cities, nations, heroines,
    kids: [],
    heirId: null,
    relics: startRelics,
    collectedRelics: [...new Set(startRelics)],
    equippedWeapon: null,
    recruitedGenerals: [],
    executedGenerals: [],
    usedGenerals: {},
    generalEncounters: {},
    promises: [],
    pastEraRecords: [],
    citySiegeBonus: {},
    raidAlert: null,
    nextRaidAllowed: 0,
    nextInvasionAllowed: 6,
    coalitionStage: 0,
    lastJealousySeason: -10,
    lastRumorSeason: -10,
    lastAmbushSeason: -10,
    wonderLevels: {},
    autopilot: defaultAutopilot(nationId),
    coronationShown: false,
    selectedCity: cities.find((c) => c.owner === nationId && c.capital)?.id ?? 0,
    selectedHeroine: nationId,
    battle: null,
    battleSpeed: 1,
    lastBattleReport: null,
    modal: null,
    awards: [],
    achievements: [],
    goldenStreak: 0,
    lastLedger: null,
    coachStep: 0,
    tut: { active: true, step: 0, done: false, rewarded: false, recruited: false, talked: false, wallBroken: false },
    favoriteTitleCg: null,
    chronicle: [{ t: 0, kind: 'era', text: `제1대 ${nation.rulerTitle} ${rulerName || nation.defaultRuler}, ${nation.name}의 유라시아 패업을 열다.` }],
    gallery: { heroinesMet: [nationId], nightCgs: [] },
    bloodlineHistory: [{ era: 1, name: (rulerName || nation.defaultRuler).slice(0, 14), spouse: '—', trait: HEIR_TRAITS[nationId % HEIR_TRAITS.length].key }],
    rollbackStack: [],
    log: [`${nation.name} 패업 개시 · 전선 거점을 클릭해 군단을 이동하거나 출정하십시오.`],
    ended: false,
    endReason: '',
    nextKidId: 1,
    activeTab: 'map',
  };
}

export function yearSeason(t) {
  return `${1184 + Math.floor(t / 4)}년 ${['봄', '여름', '가을', '겨울'][t % 4]}`;
}
export function pushLog(s, text) {
  s.log.unshift(text);
  if (s.log.length > 24) s.log.length = 24;
}
export function pushChronicle(s, kind, text) {
  s.chronicle.unshift({ t: s.t, kind, text });
  if (s.chronicle.length > 100) s.chronicle.length = 100;
}
export function unlockGallery(s, bucket, id) {
  if (!s.gallery[bucket].includes(id)) s.gallery[bucket].push(id);
  recordMeta(bucket, id);
}
export function grantAchievement(s, achId) {
  if (!s.achievements.includes(achId)) s.achievements.push(achId);
  recordMeta('achievements', achId);
  unlockPlatformAchievement(achId);
}
export function getOwnedCities(s, nationId) {
  return s.cities.filter((c) => c.owner === nationId);
}
export function getAttackableTargets(s, nationId) {
  const ownedIds = s.cities.filter((c) => c.owner === nationId).map((c) => c.id);
  const ownedSet = new Set(ownedIds);
  const out = new Map();
  // Sort candidate launching cities so strongest staging garrison becomes default fromId!
  const sortedFrom = [...ownedIds].sort((a, b) => armyTotal(s.cities[b].army) - armyTotal(s.cities[a].army));
  for (const cid of sortedFrom) {
    for (const edge of ADJ[cid]) {
      if (!ownedSet.has(edge.to)) {
        const tc = s.cities[edge.to];
        const tn = s.nations[tc.owner];
        if (!tn.ally && tn.truceUntil <= s.t && !out.has(edge.to)) {
          out.set(edge.to, { city: tc, fromId: cid, kind: edge.kind });
        }
      }
    }
  }
  return [...out.values()];
}
export function getRulerBonus(s) {
  const t = HEIR_TRAITS.find((x) => x.key === s.ruler.trait) || HEIR_TRAITS[0];
  return t.bonus;
}
export function pushRollbackSnapshot(s) {
  try {
    const clone = { ...s, rollbackStack: [] };
    const snap = JSON.stringify(clone);
    s.rollbackStack = [snap, ...(s.rollbackStack || [])].slice(0, 5);
  } catch {}
}
export function rollbackTurn(s) {
  if (!s.rollbackStack?.length) return null;
  const [snap, ...rest] = s.rollbackStack;
  const restored = migrateState(JSON.parse(snap));
  restored.rollbackStack = rest;
  return restored;
}

export function validateState(v) {
  if (!v || typeof v !== 'object' || v.version !== SAVE_VERSION) throw new Error('지원하지 않는 V3 저장 형식입니다.');
  if (!Array.isArray(v.cities) || v.cities.length !== CITIES.length) throw new Error('도시 데이터 오류');
  if (!Array.isArray(v.nations) || v.nations.length !== NATIONS.length) throw new Error('세력 데이터 오류');
  if (!Array.isArray(v.heroines) || v.heroines.length !== HEROINES.length) throw new Error('인물 데이터 오류');
  return true;
}
export function serializeState(s) { return JSON.stringify(s); }

function parseMirror(raw) {
  if (typeof raw !== 'string') return null;
  try {
    const v = JSON.parse(raw);
    validateState(v);
    if (!NATIONS[v.playerNation] || typeof v.ruler?.name !== 'string' || !Number.isInteger(v.t) || v.t < 0 ||
        ![v.gold, v.food, v.dayAP, v.nightAP].every(Number.isFinite) ||
        ![v.kids, v.relics, v.chronicle, v.log].every(Array.isArray) ||
        !v.cities.every((c,i) => c?.id === i && NATIONS[c.owner]) ||
        !v.nations.every((n,i) => n?.id === i && Number.isFinite(n.troops)) ||
        !v.heroines.every((h,i) => h?.id === i)) return null;
    return migrateState(v);
  } catch { return null; }
}

// No wall-clock guesses for legacy files. A changed local slot always wins a startup race.
export async function restoreCloudSaves(bridge, timeoutMs = 2500) {
  if (!bridge?.cloudLoad || typeof localStorage === 'undefined') return [];
  const restored = [];
  await Promise.all([AUTOSAVE_KEY, ...SLOT_KEYS].map(async key => {
    let timer;
    try {
      const before = localStorage.getItem(key);
      const raw = await Promise.race([
        bridge.cloudLoad(key),
        new Promise(resolve => { timer = setTimeout(() => resolve(null), timeoutMs); }),
      ]);
      if (!raw || before === raw || before !== localStorage.getItem(key)) return;
      const incoming = parseMirror(raw);
      if (!incoming) return;
      if (before !== null) {
        const local = parseMirror(before);
        // Preserve incompatible versions and ambiguous conflicts, including manual imports.
        if (!local || !Number.isSafeInteger(local.savedAt) || !Number.isSafeInteger(incoming.savedAt)
            || incoming.savedAt <= local.savedAt) return;
        localStorage.setItem(key + '_before_cloud', before);
      }
      localStorage.setItem(key, serializeState(incoming));
      syncMetaFromState(incoming);
      restored.push(key);
    } catch { /* A failed IPC call or full store must not block the other slots. */ }
    finally { clearTimeout(timer); }
  }));
  return restored;
}

export function backupAutoSave() {
  if (typeof localStorage === 'undefined') return;
  try {
    const cur = localStorage.getItem(AUTOSAVE_KEY);
    if (cur) localStorage.setItem(PREV_AUTO_KEY, cur);
  } catch {}
}

export function autoSave(s) {
  if (typeof localStorage === 'undefined') return { ok: true };
  try {
    const raw = serializeState({ ...s, savedAt: Date.now() });
    localStorage.setItem(AUTOSAVE_KEY, raw);
    cloudMirrorSave(AUTOSAVE_KEY, raw);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || '저장 공간 부족' };
  }
}

export function saveToSlot(s, idx = 0) {
  if (typeof localStorage === 'undefined') return { ok: true };
  try {
    const key = SLOT_KEYS[idx] || SLOT_KEYS[0];
    const raw = serializeState({ ...s, savedAt: Date.now() });
    localStorage.setItem(key, raw);
    cloudMirrorSave(key, raw);
    autoSave(s);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || '슬롯 저장 실패' };
  }
}

export function deleteSlotKey(key) {
  if (typeof localStorage === 'undefined') return;
  try { localStorage.removeItem(key); } catch {}
}

export function loadFromKey(key) {
  if (typeof localStorage === 'undefined') return null;
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  const parsed = JSON.parse(raw);
  validateState(parsed);
  return migrateState(parsed);
}

// P0-1 복구 완료: readMeta에서 초기 도감 갱신 코드 제거 + empty/ok/corrupt 3상태 정밀 구분!
export function listSaves() {
  if (typeof localStorage === 'undefined') return [];
  const readMeta = (key, label) => {
    let raw = null;
    try { raw = localStorage.getItem(key); } catch { return { key, label, empty: true, corrupt: false }; }
    if (!raw) return { key, label, empty: true, corrupt: false };
    try {
      const v = JSON.parse(raw);
      validateState(v);
      const n = NATIONS[v.playerNation];
      if (!n || !v.ruler) throw new Error('세력·군주 정보 손상');
      return {
        key, label, empty: false, corrupt: false,
        nation: n.name, ruler: v.ruler.name, era: v.era || 1,
        when: yearSeason(v.t || 0),
        cities: v.cities.filter((c) => c.owner === v.playerNation).length,
        inBattle: Boolean(v.battle),
      };
    } catch (err) {
      return { key, label, empty: false, corrupt: true, error: err?.message || '손상된 JSON' };
    }
  };
  return [
    readMeta(AUTOSAVE_KEY, '자동 저장'),
    ...SLOT_KEYS.map((k, i) => readMeta(k, `슬롯 ${i + 1}`)),
  ];
}
