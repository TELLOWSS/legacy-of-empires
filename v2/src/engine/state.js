// 제국의 혈통 V2 — 단일 진실 소스(Single Source of Truth) 상태 모델 · 저장/복원 · 마이그레이션
import { NATIONS, CITIES, ADJ } from '../data/world.js';
import { HEROINES, HEIR_TRAITS } from '../data/heroines.js';
import { DIFFICULTIES } from '../data/events.js';

export const SAVE_VERSION = 2;
export const AUTOSAVE_KEY = 'bloodline_v2_autosave';
export const SLOT_KEYS = ['bloodline_v2_slot_0', 'bloodline_v2_slot_1', 'bloodline_v2_slot_2'];

export const clamp = (v, min = 0, max = 100) => Math.max(min, Math.min(max, v));
export const esc = (str) => String(str ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export function createInitialState(nationId = 0, diffId = 1, rulerName = '') {
  const nation = NATIONS[nationId] || NATIONS[0];
  const diff = DIFFICULTIES[diffId] || DIFFICULTIES[1];

  const cities = CITIES.map((c) => ({
    id: c.id,
    name: c.name,
    origin: c.origin,
    owner: c.origin,
    capital: c.capital,
    terrain: c.terrain,
    wall: c.baseWall,
    maxWall: c.baseWall,
    econ: c.econ,
    farm: c.farm,
    pop: c.pop,
    loyal: c.origin === nationId ? 82 : 76,
    revolt: 0,
    occupied: false,
    rule: 0, // 0=기본, 1=군정, 2=자치약조, 3=민심위무
  }));

  const nations = NATIONS.map((n) => ({
    id: n.id,
    alive: true,
    troops: Math.round(n.startTroops * (n.id === nationId ? 1.0 : (0.92 + diff.def * 0.14))),
    gold: Math.round(n.startGold * (n.id === nationId ? 1.0 : 1.0)),
    food: Math.round(n.startFood * (n.id === nationId ? 1.0 : 1.0)),
    relation: n.id === nationId ? 100 : 38,
    ally: false,
    truceUntil: -1,
    tax: 1, // 0=감세, 1=표준, 2=증세
    defense: 1,
    generalXp: [0, 0, 0],
    lastTactic: null,
  }));

  const heroines = HEROINES.map((h) => ({
    id: h.id,
    era: 1,
    name: h.name,
    title: h.title,
    age: h.age,
    origin: h.nation,
    open: h.nation === nationId,
    capturedFrom: false,
    pactCity: null,
    pactStep: 0, // 0=없음, 1=성문앞, 2=협상중, 3=완료
    pactPromise: null, // 'brutal' | 'bargain' | 'respect'
    desire: h.nation === nationId ? 38 : 22,
    trust: h.nation === nationId ? 44 : 26,
    guard: h.nation === nationId ? 24 : 58,
    jealousy: 0,
    married: false,
    lover: false,
    estranged: false,
    hasChildWithEra: false,
    lastTalkSeason: -1,
    lastNightSeason: -1,
    lastFeastSeason: -1,
    lastBribeSeason: -1,
    intimacyCount: 0,
    sceneNote: '',
    memories: h.nation === nationId ? [`1184년 봄 · ${nation.name} 궁정에서 처음 마주했다.`] : [],
  }));

  const state = {
    version: SAVE_VERSION,
    playerNation: nationId,
    diffId,
    t: 0, // 계절 인덱스 (0 = 1184년 봄)
    dayAP: 2, // 낮: 군사/외교/내정 행동
    nightAP: 1, // 밤: 침전/밀회/궁중 행동
    era: 1,
    ruler: {
      name: (rulerName || nation.defaultRuler).slice(0, 14),
      age: nation.rulerAge,
      trait: HEIR_TRAITS[nationId % HEIR_TRAITS.length].key,
      scarred: false,
      wounded: false,
      generation: 1,
    },
    gold: Math.round(nation.startGold * (0.9 + diff.econ * 0.1)),
    food: Math.round(nation.startFood),
    prestige: 50,
    stability: 84,
    scandalHeat: 0, // 궁정 소문 게이지 (0~100)
    tax: 1, // 0=감세, 1=표준, 2=증세
    cities,
    nations,
    heroines,
    kids: [], // { id, name, motherId, motherNation, era, age, claim, support, skill, trait, legitimate, appointed }
    heirId: null,
    selectedCity: cities.find((c) => c.owner === nationId && c.capital)?.id ?? 0,
    selectedHeroine: nationId,
    battle: null,
    lastBattleReport: null,
    modal: null, // Active fullscreen drama modal: 'capture' | 'night' | 'scandal' | 'event' | 'throne' | 'victory' | 'defeat'
    awards: [], // achieved goal IDs
    goldenStreak: 0,
    lastLedger: null,
    chronicle: [
      { t: 0, kind: 'era', text: `제1대 ${nation.rulerTitle} ${rulerName || nation.defaultRuler}, ${nation.name}의 패업을 시작하다.` },
    ],
    gallery: {
      heroinesMet: [nationId],
      nightCgs: [],
      dramaCgs: [],
    },
    log: [nation.prologue],
    ended: false,
    endReason: '',
    nextKidId: 1,
    activeTab: 'map', // 'map' | 'battle' | 'court' | 'dynasty' | 'archive'
    seenPrologue: false,
  };

  return state;
}

export function yearSeason(t) {
  const y = 1184 + Math.floor(t / 4);
  const s = ['봄', '여름', '가을', '겨울'][t % 4];
  return `${y}년 ${s}`;
}

export function pushLog(s, text) {
  s.log.unshift(text);
  if (s.log.length > 24) s.log.length = 24;
}

export function pushChronicle(s, kind, text) {
  s.chronicle.unshift({ t: s.t, kind, text });
  if (s.chronicle.length > 80) s.chronicle.length = 80;
}

export function unlockGallery(s, bucket, id) {
  if (!s.gallery[bucket].includes(id)) s.gallery[bucket].push(id);
}

export function getOwnedCities(s, nationId) {
  return s.cities.filter((c) => c.owner === nationId);
}

export function getAttackableTargets(s, nationId) {
  const ownedSet = new Set(s.cities.filter((c) => c.owner === nationId).map((c) => c.id));
  const targets = new Map();
  for (const cid of ownedSet) {
    for (const edge of ADJ[cid]) {
      if (!ownedSet.has(edge.to)) {
        const targetCity = s.cities[edge.to];
        const targetNation = s.nations[targetCity.owner];
        if (!targetNation.ally && targetNation.truceUntil <= s.t) {
          if (!targets.has(edge.to)) {
            targets.set(edge.to, { city: targetCity, fromId: cid, kind: edge.kind });
          }
        }
      }
    }
  }
  return [...targets.values()];
}

export function getAdjacentEnemyNations(s, nationId) {
  return [...new Set(getAttackableTargets(s, nationId).map((x) => x.city.owner))];
}

export function getRulerBonus(s) {
  const t = HEIR_TRAITS.find((x) => x.key === s.ruler.trait) || HEIR_TRAITS[0];
  return t.bonus;
}

export function validateState(v) {
  if (!v || typeof v !== 'object') throw new Error('저장 형식이 올바르지 않습니다.');
  if (v.version !== SAVE_VERSION) throw new Error('지원하지 않는 V2 저장 버전입니다.');
  if (!Number.isInteger(v.playerNation) || v.playerNation < 0 || v.playerNation > 5) throw new Error('세력 데이터 오류');
  if (!Array.isArray(v.cities) || v.cities.length !== CITIES.length) throw new Error('도시 데이터 오류');
  if (!Array.isArray(v.nations) || v.nations.length !== NATIONS.length) throw new Error('국가 데이터 오류');
  if (!Array.isArray(v.heroines) || v.heroines.length !== HEROINES.length) throw new Error('인물 데이터 오류');
  if (!Number.isFinite(v.gold) || !Number.isFinite(v.food) || !Number.isInteger(v.t) || v.t < 0) throw new Error('자원 데이터 오류');
  return true;
}

export function serializeState(s) {
  return JSON.stringify(s);
}

export function autoSave(s) {
  try {
    localStorage.setItem(AUTOSAVE_KEY, serializeState(s));
  } catch { /* quota or file:// restrictions ignored gracefully */ }
}

export function saveToSlot(s, slotIdx = 0) {
  const key = SLOT_KEYS[slotIdx] || SLOT_KEYS[0];
  localStorage.setItem(key, serializeState(s));
  autoSave(s);
}

export function loadFromKey(key) {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  const parsed = JSON.parse(raw);
  validateState(parsed);
  return parsed;
}

export function listSaves() {
  const readMeta = (key, label) => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return { key, label, empty: true };
      const v = JSON.parse(raw);
      validateState(v);
      return {
        key,
        label,
        empty: false,
        nation: NATIONS[v.playerNation].name,
        ruler: v.ruler.name,
        era: v.era,
        when: yearSeason(v.t),
        cities: v.cities.filter((c) => c.owner === v.playerNation).length,
      };
    } catch {
      return { key, label, empty: true, corrupt: true };
    }
  };
  return [
    readMeta(AUTOSAVE_KEY, '자동 저장'),
    ...SLOT_KEYS.map((k, i) => readMeta(k, `슬롯 ${i + 1}`)),
  ];
}
