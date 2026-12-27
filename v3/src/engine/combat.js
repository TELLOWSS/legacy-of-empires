// 제국의 혈통 V5.0 — 3레인 전술 전투 엔진 (야전/공성 분리 · 진짜 4병종 손실 · 협공/보급 · 자동지휘/즉시결산 · 1장 결산)
import { NATIONS, ADJ, TERRAIN_MOD, WEATHERS } from '../data/world.js';
import { DIFFICULTIES } from '../data/events.js';
import { computeWonderBonuses } from '../data/wonders.js';
import {
  clamp, pushLog, pushChronicle, getAttackableTargets, getOwnedCities, getRulerBonus, grantAchievement, autoSave,
  unlockGallery, armyTotal, splitArmyByMix, addArmy, scaleArmy, syncNationTroopsFromCities, reconcileNationArmy,
  isCitySupplied, getCityPincerInfo,
} from './state.js';
import { getEquippedWeaponBonus, rollBattleLoot } from './relics.js';
import { getFactionGimmick, hasDoctrine, getGeneralTrait, getGeneralVet, recordGeneralWin, getRegionalBonuses, syncCompletedRegions, getHegemonId, getAvailableGambits, checkMissions, ensureV6State } from './v6.js';
import { sound } from './audio.js';

export const FACTION_ULTS = [
  { name: '산성 역습', desc: '적 피해 폭발 · 아군 사기 +18 · 성벽 보존' },
  { name: '천리 기습', desc: '우회 대폭발 · 적 병력 24% 궤멸' },
  { name: '철갑 대돌격', desc: '성문 분쇄 돌격 · 성벽 −32' },
  { name: '만전 화포', desc: '화살·화포 융단 포격 · 성벽 −36' },
  { name: '발도 섬광', desc: '일섬 베기 · 적 사기 −32' },
  { name: '사막 폭풍', desc: '기병 소용돌이 · 보급 +20 · 대피해' },
  { name: '동장군 방진', desc: '설원 역전 · 피해 최소화 · 적 붕괴' },
  { name: '그리스 화염 해일', desc: '초록 화염 해일 · 성벽 −55!' },
  { name: '붉은 창기병 해일', desc: '중장 돌파 · 적 병력 26% 궤멸' },
  { name: '성기사의 심판', desc: '성검 섬광 · 적 사기 −38 · 대피해' },
];

export const TACTICS = [
  { id: '돌격', label: '돌격', sub: '전열 돌파', key: 'Q' },
  { id: '우회', label: '우회', sub: '후열 기습', key: 'W' },
  { id: '화살', label: '사격', sub: '원거리 제압', key: 'E' },
  { id: '공성', label: '공성', sub: '성벽 타격', key: 'R' },
  { id: '방어', label: '방진', sub: '피해 감쇠', key: 'D' },
  { id: '보급', label: '보급', sub: '식−260·사기+', key: 'F' },
  { id: '일기토', label: '일기토', sub: '1회 VS', key: 'X' },
];

export const FORMATIONS = [
  { id: 'balance', label: '균형진', weights: { inf: [0.34, 0.32, 0.34], cav: [0.40, 0.20, 0.40], arc: [0.25, 0.50, 0.25], siege: [0, 1, 0] } },
  { id: 'wedge', label: '돌파진', weights: { inf: [0.20, 0.60, 0.20], cav: [0.20, 0.60, 0.20], arc: [0.25, 0.50, 0.25], siege: [0, 1, 0] } },
  { id: 'wings', label: '학익진', weights: { inf: [0.20, 0.60, 0.20], cav: [0.48, 0.04, 0.48], arc: [0.42, 0.16, 0.42], siege: [0, 1, 0] } },
  { id: 'turtle', label: '방어진', weights: { inf: [0.34, 0.32, 0.34], cav: [0.35, 0.30, 0.35], arc: [0.30, 0.40, 0.30], siege: [0, 1, 0] } },
];

const LANE_KEYS = ['left', 'center', 'right'];
const LANE_LABELS = ['좌익', '중앙', '우익'];
const ORDER_MAP = { 돌격: 'advance', 우회: 'flank', 화살: 'volley', 공성: 'siege', 방어: 'hold' };
const CMD_FOR_ORDER = { advance: '돌격', flank: '우회', volley: '화살', siege: '공성', hold: '방어' };

function splitUnitAcrossLanes(total, weights) {
  const n = Math.max(0, Math.round(total || 0));
  const l = Math.floor(n * weights[0]);
  const c = Math.floor(n * weights[1]);
  const r = Math.max(0, n - l - c);
  return [l, c, r];
}

function laneFeaturesForMode(mode, terrain) {
  if (mode === 'siege') return ['성벽 좌', '성문', '성벽 우'];
  if (terrain === '산악') return ['능선 고지', '협곡', '숲'];
  if (terrain === '사막') return ['모래언덕', '오아시스', '평지'];
  if (terrain === '설원') return ['빙판', '설원 중앙', '침엽림'];
  return ['평지', '중앙 도로', '숲'];
}

function featureMods(feat) {
  if (feat === '능선 고지' || feat === '모래언덕') return { arc: 1.24, cav: 0.92, inf: 1.0, siege: 1.0 };
  if (feat === '숲' || feat === '침엽림') return { arc: 0.92, cav: 0.80, inf: 1.15, siege: 0.85 };
  if (feat === '성문') return { arc: 0.95, cav: 0.72, inf: 1.18, siege: 1.45 };
  if (feat.startsWith('성벽')) return { arc: 1.12, cav: 0.65, inf: 0.95, siege: 1.32 };
  if (feat === '빙판') return { arc: 0.94, cav: 0.76, inf: 1.0, siege: 0.95 };
  return { arc: 1.0, cav: 1.22, inf: 1.0, siege: 1.0 }; // 평지/도로
}

function buildLanes(aArmy, bArmy, mode, terrain, presetId = 'balance') {
  const preset = FORMATIONS.find((f) => f.id === presetId) || FORMATIONS[0];
  const fPreset = FORMATIONS[0];
  const feats = laneFeaturesForMode(mode, terrain);
  const aInf = splitUnitAcrossLanes(aArmy.inf, preset.weights.inf);
  const aCav = splitUnitAcrossLanes(aArmy.cav, preset.weights.cav);
  const aArc = splitUnitAcrossLanes(aArmy.arc, preset.weights.arc);
  const aSie = splitUnitAcrossLanes(aArmy.siege, preset.weights.siege);
  const bInf = splitUnitAcrossLanes(bArmy.inf, fPreset.weights.inf);
  const bCav = splitUnitAcrossLanes(bArmy.cav, fPreset.weights.cav);
  const bArc = splitUnitAcrossLanes(bArmy.arc, fPreset.weights.arc);
  const bSie = splitUnitAcrossLanes(bArmy.siege, fPreset.weights.siege);
  return LANE_KEYS.map((key, i) => {
    const ally = { inf: aInf[i], cav: aCav[i], arc: aArc[i], siege: aSie[i] };
    const foe = { inf: bInf[i], cav: bCav[i], arc: bArc[i], siege: bSie[i] };
    return {
      key, label: LANE_LABELS[i], feature: feats[i],
      ally, foe,
      order: mode === 'siege' && i === 1 && ally.siege > 0 ? 'siege' : (i === 1 ? 'advance' : 'flank'),
      intent: mode === 'siege' ? 'hold' : (i === 1 ? 'advance' : 'flank'),
      broken: null,
      lastAllyLoss: 0,
      lastFoeLoss: 0,
      flanked: false,
    };
  });
}

function syncBattleTotalsFromLanes(b) {
  const aSum = { inf: 0, cav: 0, arc: 0, siege: 0 };
  const bSum = { inf: 0, cav: 0, arc: 0, siege: 0 };
  for (const lane of b.lanes) {
    for (const k of ['inf', 'cav', 'arc', 'siege']) {
      aSum[k] += Math.max(0, Math.round(lane.ally[k] || 0));
      bSum[k] += Math.max(0, Math.round(lane.foe[k] || 0));
    }
    const at = armyTotal(lane.ally);
    const ft = armyTotal(lane.foe);
    if (ft <= 0 && !lane.broken) lane.broken = 'foe';
    if (at <= 0 && !lane.broken) lane.broken = 'ally';
  }
  b.aUnits = [aSum.inf, aSum.cav, aSum.arc, aSum.siege];
  b.bUnits = [bSum.inf, bSum.cav, bSum.arc, bSum.siege];
  b.a = armyTotal(aSum);
  b.b = armyTotal(bSum);
}

function armyDiff(startArmy, endUnits) {
  return {
    inf: Math.max(0, (startArmy?.inf || 0) - (endUnits?.[0] || 0)),
    cav: Math.max(0, (startArmy?.cav || 0) - (endUnits?.[1] || 0)),
    arc: Math.max(0, (startArmy?.arc || 0) - (endUnits?.[2] || 0)),
    siege: Math.max(0, (startArmy?.siege || 0) - (endUnits?.[3] || 0)),
  };
}

function rallyPlayerAttackArmy(s, cityId) {
  reconcileNationArmy(s, s.playerNation);
  const pincer = getCityPincerInfo(s, cityId, s.playerNation);
  const totalNation = s.nations[s.playerNation].troops;
  const pooled = { inf: 0, cav: 0, arc: 0, siege: 0 };
  // Use up to 100% of staging city + up to 50% of second-ring / pincer cities (keeps realism while preventing soft-locks)
  const used = new Set();
  for (const fid of pincer.fromIds) {
    const fc = s.cities[fid];
    if (!fc) continue;
    used.add(fid);
    const ratio = fid === pincer.primaryId ? 0.92 : 0.55;
    addArmy(pooled, scaleArmy(fc.army, ratio));
  }
  // If rear reserve exists in empire, allow reinforcement detachment (up to 45%) so capital rallies reach the front
  if (armyTotal(pooled) < Math.min(totalNation * 0.72, 2200)) {
    for (const c of s.cities) {
      if (c.owner !== s.playerNation || used.has(c.id)) continue;
      addArmy(pooled, scaleArmy(c.army, 0.45));
    }
  }
  if (armyTotal(pooled) < Math.min(totalNation, 600)) {
    return { army: splitArmyByMix(totalNation, NATIONS[s.playerNation].mix), pincer };
  }
  return { army: pooled, pincer };
}

export function predictIntent(b) {
  if (b.spamCount >= 1 && b.prevCmd) {
    const counter = { 돌격: '화살', 우회: '방어', 화살: '우회', 공성: '돌격', 방어: '공성' }[b.prevCmd] || '방어';
    return { cmd: counter, countered: true, hint: `반복 간파 → [${counter}] 역습` };
  }
  const pool = ['돌격', '우회', '화살', '방어'];
  const cmd = b.wall > 45 && b.round % 2 === 0 ? '화살' : pool[(b.round + b.enemyNationId) % pool.length];
  return { cmd, countered: false, hint: `적 예고: [${cmd}]` };
}

export function canStartBattle(s, cityId) {
  if (s.ended || s.battle) return { ok: false, msg: '출정 불가' };
  const valid = getAttackableTargets(s, s.playerNation).find((x) => x.city.id === cityId);
  if (!valid) return { ok: false, msg: '인접 적 거점만 출정 가능' };
  if (s.dayAP <= 0) return { ok: false, msg: '행동력 부족' };
  if (s.food < 850) return { ok: false, msg: '군량 850 부족' };
  if (s.nations[s.playerNation].troops < 600) return { ok: false, msg: '병력 600+ 필요' };
  return { ok: true, edge: valid };
}

export function applyFormation(s, presetId) {
  const b = s.battle;
  if (!b || b.round > 0) return { ok: false, msg: '개전 전 진형만 변경 가능' };
  const preset = FORMATIONS.find((f) => f.id === presetId);
  if (!preset) return { ok: false };
  b.formation = presetId;
  b.lanes = buildLanes(b.startArmy, b.startFoeArmy, b.mode, b.terrain, presetId);
  syncBattleTotalsFromLanes(b);
  sound.sfx('click');
  autoSave(s);
  return { ok: true };
}

export function setLaneOrder(s, laneIdx, order) {
  const b = s.battle;
  if (!b || !b.lanes?.[laneIdx]) return { ok: false };
  if (!['advance', 'flank', 'volley', 'siege', 'hold'].includes(order)) return { ok: false };
  b.lanes[laneIdx].order = order;
  b.customLanes = true;
  sound.sfx('click');
  autoSave(s);
  return { ok: true };
}

export function unifyLanes(s, order = null) {
  const b = s.battle;
  if (!b || !Array.isArray(b.lanes)) return { ok: false };
  b.customLanes = false;
  if (order && ['advance', 'flank', 'volley', 'siege', 'hold'].includes(order)) {
    for (const ln of b.lanes) ln.order = order;
  }
  sound.sfx('click');
  autoSave(s);
  return { ok: true };
}

export function startBattle(s, cityId) {
  const chk = canStartBattle(s, cityId); if (!chk.ok) return chk;
  ensureV6State(s);
  const city = s.cities[cityId];
  const enemy = s.nations[city.owner];
  const pn = NATIONS[s.playerNation], en = NATIONS[city.owner];
  s.dayAP--; s.food -= 850;
  if (s.coachStep === 0) s.coachStep = 1;
  reconcileNationArmy(s, city.owner);

  const weather = city.terrain === '설원' ? WEATHERS[3] : WEATHERS[Math.floor(Math.random() * WEATHERS.length)];
  const siegeBonus = (s.citySiegeBonus?.[city.id] || 0) + (hasDoctrine(s, 'esp_1') ? 18 : 0);
  const startWall = Math.max(10, city.wall - siegeBonus);
  if (s.citySiegeBonus?.[city.id]) delete s.citySiegeBonus[city.id];

  const mode = (city.terrain === '성곽' || city.terrain === '고딕성' || (city.capital && startWall > 25)) ? 'siege' : 'field';
  const { army: aArmy, pincer } = rallyPlayerAttackArmy(s, city.id);
  const foeSupplied = isCitySupplied(s, city.id);
  const cityGar = armyTotal(city.army);
  const bRawTotal = Math.max(700, Math.round(cityGar * 0.95 + enemy.troops * 0.35 + (mode === 'siege' ? startWall * 6 : 0)));
  const bArmy = splitArmyByMix(bRawTotal, en.mix);

  s.usedGenerals = s.usedGenerals || {};
  s.generalEncounters = s.generalEncounters || {};
  const used = new Set(s.usedGenerals[city.owner] || []);
  const availGens = en.generals.filter((g) => !used.has(g));
  const enemyGen = availGens.length ? availGens[(city.id + s.t) % availGens.length] : '무명 수비대장';
  let isRival = false, rivalCount = 0;
  if (enemyGen !== '무명 수비대장') {
    const rec = s.generalEncounters[enemyGen] || { count: 0, nationId: city.owner };
    rec.count++; rec.nationId = city.owner;
    s.generalEncounters[enemyGen] = rec;
    rivalCount = rec.count;
    isRival = rec.count >= 2;
  }

  const aTotal = armyTotal(aArmy);
  const bTotal = armyTotal(bArmy);
  const fromCity = s.cities[chk.edge.fromId];
  const allyGenName = s.activeCommander || pn.generals[s.t % pn.generals.length];
  const allyTrait = getGeneralTrait(allyGenName);
  const allyVet = getGeneralVet(s, allyGenName);
  const foeTrait = getGeneralTrait(enemyGen);
  s.battle = {
    mode, formation: 'balance', customLanes: false,
    gambitUsed: false, rallyBuff: false, stagingFoundry: fromCity?.spec === 'foundry',
    allyTrait: allyTrait.id, foeTrait: foeTrait.id, allyVetLv: allyVet.lv,
    cityId: city.id, cityName: city.name, fromId: chk.edge.fromId, fromName: fromCity?.name || '', originNation: city.origin,
    pincerCount: pincer.count, pincerBonusPct: pincer.bonusPct, foeSupplied,
    enemyNationId: city.owner,
    enemyGeneral: enemyGen,
    isRival, rivalCount,
    allyGeneral: allyGenName,
    terrain: city.terrain, weather,
    wall: mode === 'siege' ? startWall : 0, wallStart: mode === 'siege' ? startWall : 0, maxWall: mode === 'siege' ? city.maxWall : 0,
    watergateApplied: siegeBonus > 0,
    startArmy: { ...aArmy }, startFoeArmy: { ...bArmy },
    a: aTotal, b: bTotal, startA: aTotal, startB: bTotal,
    aUnits: [aArmy.inf, aArmy.cav, aArmy.arc, aArmy.siege],
    bUnits: [bArmy.inf, bArmy.cav, bArmy.arc, bArmy.siege],
    lanes: buildLanes(aArmy, bArmy, mode, city.terrain, 'balance'),
    m: 92, em: Math.max(46, 90 - pincer.moraleHit - (foeSupplied ? 0 : 12) - allyVet.shock),
    supply: 94, spirit: 45, round: 0, duelUsed: false, ultUsed: false, prevCmd: null, spamCount: 0, combo: 0,
    last: null, nextIntent: null,
    feed: [
      `${city.name} ${mode === 'siege' ? '공성전' : '야전'} · ${city.terrain} · ${weather.name}${pincer.count >= 2 ? ` · 협공+${pincer.bonusPct}%` : ''}${hasDoctrine(s, 'esp_1') && mode === 'siege' ? ' · 수문공작−18' : ''}${allyVet.lv >= 2 ? ` · ${allyGenName} Lv.${allyVet.lv}` : ''}`,
    ],
  };
  s.battle.nextIntent = predictIntent(s.battle);
  s.activeTab = 'battle';
  sound.sfx('war'); sound.setScene('battle', s.playerNation);
  autoSave(s);
  return { ok: true };
}

export function startDefenseBattle(s, cityId, attackerId, enemyTroopsOverride = 0) {
  if (s.ended || s.battle) return { ok: false };
  ensureV6State(s);
  const city = s.cities[cityId];
  const enemy = s.nations[attackerId];
  if (!city || !enemy || city.owner !== s.playerNation) return { ok: false };
  const pn = NATIONS[s.playerNation], en = NATIONS[attackerId];
  const g = getFactionGimmick(s.playerNation);
  reconcileNationArmy(s, s.playerNation);
  reconcileNationArmy(s, attackerId);
  const weather = city.terrain === '설원' ? WEATHERS[3] : WEATHERS[Math.floor(Math.random() * WEATHERS.length)];
  const adjDefs = (ADJ[cityId] || []).map((e) => s.cities[e.to]).filter((c) => c && c.owner === s.playerNation);
  const aArmy = { inf: 0, cav: 0, arc: 0, siege: 0 };
  addArmy(aArmy, city.army || {});
  for (const nc of adjDefs) addArmy(aArmy, scaleArmy(nc.army, 0.5));
  if (armyTotal(aArmy) < Math.min(s.nations[s.playerNation].troops, 500)) {
    Object.assign(aArmy, splitArmyByMix(Math.max(400, s.nations[s.playerNation].troops), pn.mix));
  }
  const aTotal = Math.max(300, armyTotal(aArmy));
  const bTotal = Math.max(1200, enemyTroopsOverride || Math.round(enemy.troops * 0.8));
  const bArmy = splitArmyByMix(bTotal, en.mix);
  const mode = (city.terrain === '성곽' || city.terrain === '고딕성' || city.wall > 25) ? 'siege' : 'field';

  s.usedGenerals = s.usedGenerals || {};
  s.generalEncounters = s.generalEncounters || {};
  const used = new Set(s.usedGenerals[attackerId] || []);
  const availGens = en.generals.filter((gName) => !used.has(gName));
  const enemyGen = availGens.length ? availGens[(city.id + s.t) % availGens.length] : '침공군 선봉장';
  let isRival = false, rivalCount = 0;
  if (enemyGen !== '침공군 선봉장') {
    const rec = s.generalEncounters[enemyGen] || { count: 0, nationId: attackerId };
    rec.count++; rec.nationId = attackerId; s.generalEncounters[enemyGen] = rec;
    rivalCount = rec.count; isRival = rec.count >= 2;
  }

  const allyGenName = city.governor || s.activeCommander || pn.generals[s.t % pn.generals.length];
  const allyVet = getGeneralVet(s, allyGenName);
  const defShock = (g.defMoraleHit || 0) + (city.spec === 'fort' ? 10 : 0) + allyVet.shock;
  s.battle = {
    isDefense: true, mode, formation: 'turtle', customLanes: false,
    gambitUsed: false, rallyBuff: false, stagingFoundry: false, defFort: city.spec === 'fort',
    allyTrait: getGeneralTrait(allyGenName).id, foeTrait: getGeneralTrait(enemyGen).id, allyVetLv: allyVet.lv,
    cityId: city.id, cityName: city.name, fromId: city.id, fromName: city.name, originNation: city.origin,
    pincerCount: 1, pincerBonusPct: 0, foeSupplied: true,
    enemyNationId: attackerId, enemyGeneral: enemyGen, isRival, rivalCount, allyGeneral: allyGenName,
    terrain: city.terrain, weather,
    wall: mode === 'siege' ? city.wall : 0, wallStart: mode === 'siege' ? city.wall : 0, maxWall: mode === 'siege' ? city.maxWall : 0,
    watergateApplied: false,
    startArmy: { ...aArmy }, startFoeArmy: { ...bArmy },
    a: aTotal, b: bTotal, startA: aTotal, startB: bTotal,
    aUnits: [aArmy.inf, aArmy.cav, aArmy.arc, aArmy.siege],
    bUnits: [bArmy.inf, bArmy.cav, bArmy.arc, bArmy.siege],
    lanes: buildLanes(aArmy, bArmy, mode, city.terrain, 'turtle'),
    m: 94, em: Math.max(46, 88 - defShock), supply: 96, spirit: 55, round: 0, duelUsed: false, ultUsed: false, prevCmd: null, spamCount: 0, combo: 0,
    last: null, nextIntent: null,
    feed: [`[수성전] ${en.name} → ${city.name} (${mode === 'siege' ? `성벽 ${city.wall}` : '야전'}${defShock ? ` · 적사기−${defShock}` : ''})`],
  };
  s.battle.nextIntent = predictIntent(s.battle);
  s.activeTab = 'battle';
  sound.sfx('horn'); sound.setScene('battle', s.playerNation);
  autoSave(s);
  return { ok: true };
}

function dealCasualtiesToGroup(group, rawLoss, priority) {
  let rem = Math.max(0, Math.round(rawLoss));
  const total = armyTotal(group);
  if (total <= 0 || rem <= 0) return 0;
  rem = Math.min(total, rem);
  let killed = 0;
  for (const k of priority) {
    if (rem <= 0) break;
    const avail = group[k] || 0;
    if (avail <= 0) continue;
    const share = k === priority[priority.length - 1] ? rem : Math.min(avail, Math.round(rem * 0.56));
    const take = Math.min(avail, Math.max(1, share));
    group[k] -= take;
    killed += take;
    rem -= take;
  }
  if (rem > 0) {
    for (const k of ['inf', 'cav', 'arc', 'siege']) {
      if (rem <= 0) break;
      const take = Math.min(group[k] || 0, rem);
      group[k] -= take;
      killed += take;
      rem -= take;
    }
  }
  return killed;
}

function resolveTacticalRound(s, cmd, laneOrders = null) {
  const b = s.battle; if (!b) return { ok: false };
  const diff = DIFFICULTIES[s.diffId] || DIFFICULTIES[1];
  const pn = NATIONS[s.playerNation], en = NATIONS[b.enemyNationId];
  const tm = TERRAIN_MOD[b.terrain] || TERRAIN_MOD.평원;
  const rBonus = getRulerBonus(s);
  const wBonus = getEquippedWeaponBonus(s);
  const wonders = computeWonderBonuses(s);
  const gimmick = getFactionGimmick(s.playerNation);
  const allyTrait = getGeneralTrait(b.allyGeneral);
  const allyVet = getGeneralVet(s, b.allyGeneral);
  const reg = getRegionalBonuses(s);
  const foeTrait = getGeneralTrait(b.enemyGeneral);
  const genAtkBonus = Math.min(2, s.recruitedGenerals?.length || 0) * 0.04;
  const pincerMult = 1 + (b.pincerBonusPct || 0) / 100;
  const isWinter = s.t % 4 === 3;
  const winterMult = (isWinter && gimmick.winterAtk) ? (1 + gimmick.winterAtk) : 1.0;
  const mtnMult = (b.terrain === '산악' && gimmick.mountainBonus) ? (1 + gimmick.mountainBonus) : 1.0;
  const rallyMult = b.rallyBuff ? 1.25 : 1.0;
  if (b.rallyBuff) b.rallyBuff = false;

  if (b.prevCmd === cmd) b.spamCount++; else b.spamCount = 0;
  b.prevCmd = cmd;
  const ai = b.nextIntent || predictIntent(b);
  const isGreekFire = cmd === '공성' && (!!wBonus.greekFire || !!gimmick.freeFire);

  let globalAtk = diff.atk * pincerMult * winterMult * mtnMult * rallyMult * allyVet.atkMult * (1 + rBonus.atk + (wBonus.atk || 0) + wonders.atk + genAtkBonus + reg.atkBonus);
  let globalDef = diff.def * (1 - Math.min(0.22, wonders.defBonus || 0)) * (1 - Math.min(0.2, reg.defBonus)) * (b.defFort ? 0.82 : 1.0) * (allyTrait.defMult || 1.0) * allyVet.defMult * (foeTrait.id === 'charge' ? 1.1 : 1.0);
  if (foeTrait.id === 'guard') globalAtk *= 0.90;
  if (cmd === pn.bonusCmd) globalAtk *= pn.bonusMult;
  if (b.isDefense && b.wall > 20) { globalAtk *= 1.12; globalDef *= 0.72; }
  if (ai.countered) { globalAtk *= 0.68; globalDef *= 1.42; }

  const supplyFactor = b.supply < 25 ? 0.65 : 0.8 + b.supply * 0.0025;
  let totalFoeLoss = 0;
  let totalAllyLoss = 0;
  let wallDmg = 0;

  const isCounterWin = !ai.countered && (
    (cmd === '돌격' && ai.cmd === '공성') ||
    (cmd === '우회' && ai.cmd === '화살') ||
    (cmd === '화살' && ai.cmd === '돌격')
  );

  const flankMultVal = 1.35 + (hasDoctrine(s, 'mob_2') ? 0.13 : 0) + (gimmick.flankExtra || 0);
  const wallTechMult = (hasDoctrine(s, 'siege_1') ? 1.25 : 1.0) * (gimmick.wallMult || 1.0) * (b.stagingFoundry ? 1.20 : 1.0) * (allyTrait.siegeMult || 1.0);

  // Resolve all 3 lanes independently with real unit-type losses & flank spillover!
  b.lanes.forEach((lane, idx) => {
    const order = laneOrders ? laneOrders[idx] : (ORDER_MAP[cmd] || lane.order || 'advance');
    lane.order = order;
    lane.intent = ORDER_MAP[ai.cmd] || 'hold';
    lane.flanked = false;
    const fMod = featureMods(lane.feature);

    const aCnt = armyTotal(lane.ally);
    const fCnt = armyTotal(lane.foe);
    if (aCnt <= 0 && fCnt <= 0) { lane.lastAllyLoss = 0; lane.lastFoeLoss = 0; return; }

    // Adjacent broken lane delivers flank damage (amplified by mob_2 / crusade)!
    const leftBroken = b.lanes[idx - 1]?.broken === 'foe';
    const rightBroken = b.lanes[idx + 1]?.broken === 'foe';
    const allyFlankBonus = (leftBroken || rightBroken) ? flankMultVal : 1.0;
    const foeFlankBonus = (b.lanes[idx - 1]?.broken === 'ally' || b.lanes[idx + 1]?.broken === 'ally') ? 1.35 : 1.0;
    if (allyFlankBonus > 1 && fCnt > 0) lane.flanked = true;

    const focusOrder = ORDER_MAP[cmd];
    const focusMult = (b.customLanes && focusOrder && order === focusOrder) ? 1.12 : 1.0;
    const centerBonus = (idx === 1 && order === 'advance')
      ? ((allyTrait.centerMult || 1.0) * (1 + (gimmick.centerChargeBonus || 0)))
      : 1.0;
    const flankTrait = (idx !== 1 && order === 'flank' && allyTrait.flankMult) ? allyTrait.flankMult : 1.0;
    let lAtk = globalAtk * allyFlankBonus * focusMult * centerBonus * flankTrait;
    let lDef = globalDef * foeFlankBonus;
    if (order === 'advance') {
      lAtk *= tm.charge * (1 + (wBonus.charge || 0) + wonders.charge) * (ai.cmd === '공성' ? 1.25 : ai.cmd === '방어' ? 0.72 : 1.0);
      if (!b.isDefense && b.mode === 'siege' && b.wall > 40) { lAtk *= 0.60; lDef *= 1.65; }
    } else if (order === 'flank') {
      lAtk *= tm.flank * fMod.cav * (1 + (wBonus.flank || 0) + wonders.flank) * (ai.cmd === '화살' ? 1.32 : ai.cmd === '방어' ? 0.66 : 1.0) * b.weather.flank;
      if (!b.isDefense && b.mode === 'siege' && b.wall > 50) lAtk *= 0.70;
    } else if (order === 'volley') {
      lAtk *= tm.volley * fMod.arc * (1 + (wBonus.volley || 0) + reg.volleyBonus) * (allyTrait.volleyMult || 1.0) * (ai.cmd === '돌격' ? 1.26 : ai.cmd === '우회' ? 0.75 : 1.0) * b.weather.volley;
      lDef *= 0.68 * (allyTrait.volleyDef || 1.0);
    } else if (order === 'siege') {
      lAtk *= isGreekFire ? 1.18 : 0.76;
      if (b.wall > 0 && lane.ally.siege > 0) {
        const wHit = Math.round((16 + (lane.ally.siege / Math.max(120, b.startA)) * 180 + (b.terrain === '성곽' || b.terrain === '고딕성' ? 8 : 0)) * fMod.siege * wallTechMult * (1 + (wBonus.siege || 0) + wonders.siege) * b.weather.siege);
        wallDmg += Math.max(4, wHit);
      } else if (b.wall > 0) {
        wallDmg += Math.round(7 * wallTechMult);
      }
    } else { // hold
      lAtk *= 0.58 * fMod.inf;
      lDef *= 0.44;
    }

    // Determine effective lane attacker: if enemy broke this lane, ally spills into nearest living foe lane
    const tgtLane = fCnt > 0 ? lane : (b.lanes.find((ln) => armyTotal(ln.foe) > 0) || lane);
    const allyPower = lane.ally.inf * 1.0 + lane.ally.cav * (order === 'flank' ? 1.48 : 1.15) + lane.ally.arc * (order === 'volley' ? 1.42 : 0.95) + lane.ally.siege * (b.wall > 0 ? 1.1 : 0.45);
    const foePower = lane.foe.inf * 1.0 + lane.foe.cav * 1.15 + lane.foe.arc * 0.98 + lane.foe.siege * 0.4;

    const rawFoeDmg = aCnt > 0 ? Math.round(allyPower * 0.19 * lAtk * supplyFactor * (0.74 + b.m / 260) * (0.9 + Math.random() * 0.2)) : 0;
    const rawAllyDmg = fCnt > 0 ? Math.round(foePower * 0.135 * lDef * (0.74 + b.em / 260) * (0.9 + Math.random() * 0.2)) : 0;

    // Real unit priority: flank hits archers/siege; volley hits infantry/archers; advance clashes infantry!
    const foePri = order === 'flank' ? ['arc', 'siege', 'cav', 'inf'] : order === 'volley' ? ['inf', 'arc', 'cav', 'siege'] : ['inf', 'cav', 'arc', 'siege'];
    const allyPri = ai.cmd === '우회' ? ['arc', 'siege', 'cav', 'inf'] : ['inf', 'cav', 'arc', 'siege'];

    const fKilled = dealCasualtiesToGroup(tgtLane.foe, rawFoeDmg, foePri);
    const aKilled = dealCasualtiesToGroup(lane.ally, rawAllyDmg, allyPri);
    lane.lastFoeLoss = fKilled;
    lane.lastAllyLoss = aKilled;
    totalFoeLoss += fKilled;
    totalAllyLoss += aKilled;
  });

  if (b.mode === 'siege' && b.wall > 0) {
    if (cmd === '공성' && wallDmg === 0) wallDmg = Math.round(18 * wallTechMult * (1 + (wBonus.siege || 0) + wonders.siege));
    wallDmg = Math.min(b.wall, wallDmg);
    b.wall -= wallDmg;
    if (isGreekFire) grantAchievement(s, 'ACH_GREEK_FIRE');
    if (s.coachStep === 1 && b.wall <= 45) s.coachStep = 2;
  } else {
    wallDmg = 0;
  }

  syncBattleTotalsFromLanes(b);
  if (isCounterWin) b.combo = Math.min(3, (b.combo || 0) + 1);
  else if (ai.countered) b.combo = 0;
  const comboSpirit = isCounterWin ? b.combo * 8 : 0;
  const spiritMult = (allyTrait.spiritMult || 1.0) + allyVet.spiritAdd;
  b.spirit = Math.min(100, (b.spirit || 0) + Math.round(((ai.countered ? 18 : 28) + comboSpirit) * spiritMult));
  b.supply = Math.max(0, b.supply - Math.round(8 * b.weather.supplyCost));
  b.em = clamp(b.em - Math.round(totalFoeLoss / Math.max(400, b.startB) * 64) - (wallDmg >= 22 ? 9 : 0));
  b.m = clamp(b.m - Math.round(totalAllyLoss / Math.max(400, b.startA) * 54) + (totalFoeLoss > totalAllyLoss * 1.35 ? 4 : 0) + (isCounterWin ? 3 : 0));
  b.round++;

  const flankTag = b.lanes.some((ln) => ln.flanked) ? ' · 측면포위!' : '';
  const comboTxt = isCounterWin ? ` · ${b.combo}연격` : '';
  b.last = {
    cmd, d: totalFoeLoss, l: totalAllyLoss, wallDmg,
    note: ai.countered ? `적 간파! [${ai.cmd}] 역습` : isGreekFire ? `그리스의 불! 성벽 −${wallDmg}` : (wallDmg > 0 ? `성벽 −${wallDmg}${flankTag}` : `적 [${ai.cmd}]${flankTag}${comboTxt}`),
    countered: ai.countered, greekFire: isGreekFire, combo: b.combo || 0, counterWin: isCounterWin,
  };
  b.nextIntent = predictIntent(b);
  b.feed.unshift(`${b.round}합 ${cmd} · 적−${totalFoeLoss} / 아−${totalAllyLoss}${wallDmg ? ` · 벽−${wallDmg}` : ''}${flankTag}`);

  if (ai.countered) sound.sfx('counter');
  else if (isGreekFire) sound.sfx('greekfire');
  else if (isCounterWin) sound.sfx('combo');
  else if (cmd === '화살') sound.sfx('volley');
  else if (cmd === '공성') sound.sfx('siege');
  else sound.sfx('charge');

  if (b.b < 300 || b.em <= 0) return finishBattle(s, true);
  if (b.a < 300 || b.m <= 0) return finishBattle(s, false);
  if (b.round >= 20) return finishBattle(s, b.b < b.a * 0.72);
  autoSave(s);
  return { ok: true };
}

export function executeTactic(s, cmd) {
  const b = s.battle; if (!b) return { ok: false };
  const pn = NATIONS[s.playerNation];

  if (cmd === '필살기') {
    if (b.ultUsed || (b.spirit || 0) < 100) return { ok: false, msg: '투지 100% 필요' };
    b.ultUsed = true; b.spirit = 0; b.round++;
    const ult = FACTION_ULTS[s.playerNation] || FACTION_ULTS[0];
    const targetKill = Math.min(b.b, Math.round(b.b * (s.playerNation === 8 ? 0.26 : s.playerNation === 1 ? 0.24 : 0.22)));
    let killed = 0;
    const per = Math.ceil(targetKill / 3);
    for (const ln of b.lanes) killed += dealCasualtiesToGroup(ln.foe, per, ['inf', 'cav', 'arc', 'siege']);
    const wDmg = b.mode === 'siege' ? Math.min(b.wall, s.playerNation === 7 ? 55 : s.playerNation === 3 ? 36 : s.playerNation === 2 ? 32 : 18) : 0;
    b.wall -= wDmg; b.em = Math.max(0, b.em - (s.playerNation === 9 ? 38 : s.playerNation === 4 ? 32 : 24));
    b.m = Math.min(100, b.m + 18);
    if (s.playerNation === 5) b.supply = Math.min(100, b.supply + 20);
    syncBattleTotalsFromLanes(b);
    const isGreen = s.playerNation === 7;
    b.last = { cmd: '필살기', d: killed, l: 0, wallDmg: wDmg, note: `「${ult.name}」 적 −${killed}${wDmg ? ` · 벽 −${wDmg}` : ''}`, countered: false, greekFire: isGreen, ultName: ult.name };
    b.nextIntent = predictIntent(b); b.feed.unshift(`${b.round}합 ★ ${ult.name} 적−${killed}`);
    sound.sfx(isGreen ? 'greekfire' : 'ult');
    if (b.b < 300 || b.em <= 0) return finishBattle(s, true);
    autoSave(s);
    return { ok: true };
  }

  if (cmd === '보급') {
    if (s.food < 260) return { ok: false, msg: '식량 260 필요' };
    s.food -= 260; b.supply = Math.min(100, b.supply + 36); b.m = Math.min(100, b.m + 10);
    b.round++; b.prevCmd = cmd; b.spamCount = 0;
    b.last = { cmd, d: 0, l: 0, wallDmg: 0, note: '보급 완료 · 사기 +10', countered: false };
    b.nextIntent = predictIntent(b);
    b.feed.unshift(`${b.round}합 보급 · 사기+10`);
    sound.sfx('click'); autoSave(s); return { ok: true };
  }

  if (cmd === '일기토') {
    if (b.duelUsed) return { ok: false, msg: '일기토 1회 한정' };
    b.duelUsed = true; b.round++;
    const rBonus = getRulerBonus(s);
    const wBonus = getEquippedWeaponBonus(s);
    const diff = DIFFICULTIES[s.diffId] || DIFFICULTIES[1];
    const chance = clamp((0.46 + (pn.bonusCmd === '일기토' ? 0.16 : 0) + rBonus.atk * 1.4 + (wBonus.duel || 0) + (getRegionalBonuses(s).duelBonus || 0) - diff.def * 0.08 + (b.m - b.em) * 0.004) * 100, 22, 92) / 100;
    const won = Math.random() < chance;
    let d = 0, l = 0, note = '';
    if (won) {
      const gimmick = getFactionGimmick(s.playerNation);
      const mSwing = (b.isRival ? 46 : 36) + (gimmick.duelMoraleHit || 0);
      const targetKill = Math.min(b.b, Math.round(b.b * ((b.isRival ? 0.24 : 0.20) + (gimmick.duelExtraPct || 0))));
      for (const ln of b.lanes) d += dealCasualtiesToGroup(ln.foe, Math.ceil(targetKill / 3), ['inf', 'cav', 'arc', 'siege']);
      b.em = Math.max(0, b.em - mSwing); b.m = Math.min(100, b.m + (b.isRival ? 22 : 16));
      if (b.isRival) s.prestige = clamp(s.prestige + 8);
      note = b.isRival ? `숙적 ${b.enemyGeneral} 격파! 명성+8` : `일기토 승리 · 적 사기 붕괴`;
      sound.sfx('duel');
      if (b.b >= 300 && b.em > 0) sound.sfx('win');
    } else {
      const targetLoss = Math.min(b.a, Math.round(b.a * 0.12));
      for (const ln of b.lanes) l += dealCasualtiesToGroup(ln.ally, Math.ceil(targetLoss / 3), ['inf', 'cav', 'arc', 'siege']);
      b.m = Math.max(0, b.m - 18); note = `일기토 패배 · 아군 −${l}`;
      sound.sfx('duel'); sound.sfx('lose');
    }
    syncBattleTotalsFromLanes(b);
    b.last = { cmd, d, l, wallDmg: 0, note, countered: false, duelWon: won };
    b.nextIntent = predictIntent(b); b.feed.unshift(`${b.round}합 ${note}`);
    if (b.b < 300 || b.em <= 0) return finishBattle(s, true);
    if (b.a < 300 || b.m <= 0) return finishBattle(s, false);
    autoSave(s);
    return { ok: true };
  }

  if (cmd === '공성' && b.mode === 'field') return { ok: false, msg: '야전에서는 공성 명령 불가' };
  const customOrders = b.customLanes && Array.isArray(b.lanes)
    ? b.lanes.map((ln) => (b.mode === 'field' && ln.order === 'siege' ? 'advance' : ln.order))
    : null;
  return resolveTacticalRound(s, cmd, customOrders);
}

export function executeGambit(s, gambitId) {
  const b = s.battle;
  if (!b) return { ok: false, msg: '진행 중인 전투 없음' };
  if (b.gambitUsed) return { ok: false, msg: '계략은 전투당 1회만 사용 가능' };
  const avail = getAvailableGambits(s, b).find((x) => x.id === gambitId);
  if (!avail || !avail.ok) return { ok: false, msg: '현재 지형/교리에서 사용 불가' };

  b.gambitUsed = true;
  b.round++;
  const allyTrait = getGeneralTrait(b.allyGeneral);
  const allyVet = getGeneralVet(s, b.allyGeneral);
  const tMult = (allyTrait.id === 'tactician' ? 1.2 : 1.0) * allyVet.gambitMult;
  let d = 0;
  let wDmg = 0;
  let note = '';
  let isGreen = false;

  if (gambitId === 'fire') {
    const fMult = (hasDoctrine(s, 'siege_2') ? 1.25 : 1.0) * tMult;
    const targetKill = Math.min(b.b, Math.round(b.b * 0.14 * fMult));
    const per = Math.ceil(targetKill / 3);
    for (const ln of b.lanes) {
      const k = dealCasualtiesToGroup(ln.foe, per, ['arc', 'inf', 'cav', 'siege']);
      ln.lastFoeLoss = k; ln.lastAllyLoss = 0; d += k;
    }
    b.em = Math.max(0, b.em - Math.round(18 * tMult));
    isGreen = !!(getFactionGimmick(s.playerNation).freeFire || s.equippedWeapon === 'wp_greekfire' || hasDoctrine(s, 'siege_2'));
    note = `계략 [화공] 적 −${d} · 사기 붕괴!`;
    sound.sfx('greekfire');
  } else if (gambitId === 'rock') {
    const targetKill = Math.min(b.b, Math.round(b.b * 0.16 * tMult));
    const per = Math.ceil(targetKill / 3);
    for (const ln of b.lanes) {
      const k = dealCasualtiesToGroup(ln.foe, per, ['inf', 'cav', 'arc', 'siege']);
      ln.lastFoeLoss = k; ln.lastAllyLoss = 0; d += k;
    }
    if (b.mode === 'siege' && b.wall > 0) {
      wDmg = Math.min(b.wall, Math.round(16 * tMult));
      b.wall -= wDmg;
    }
    b.em = Math.max(0, b.em - 12);
    note = `계략 [낙석] 적 −${d}${wDmg ? ` · 성벽 −${wDmg}` : ''}`;
    sound.sfx('siege');
  } else {
    b.m = Math.min(100, b.m + Math.round(24 * tMult));
    b.supply = Math.min(100, b.supply + 20);
    b.rallyBuff = true;
    note = `계략 [독전] 아군 사기+24 · 다음 합 화력+25%!`;
    sound.sfx('horn');
  }

  syncBattleTotalsFromLanes(b);
  b.last = { cmd: gambitId === 'fire' ? '화공' : gambitId === 'rock' ? '낙석' : '독전', d, l: 0, wallDmg: wDmg, note, countered: false, greekFire: isGreen };
  b.nextIntent = predictIntent(b);
  b.feed.unshift(`${b.round}합 ★ ${note}`);
  if (b.b < 300 || b.em <= 0) return finishBattle(s, true);
  autoSave(s);
  return { ok: true, gambitId, d, wDmg };
}

export function executeCustomLanes(s) {
  const b = s.battle; if (!b || !Array.isArray(b.lanes)) return { ok: false };
  const rev = { advance: '돌격', flank: '우회', volley: '화살', siege: '공성', hold: '방어' };
  const counts = {};
  for (const ln of b.lanes) {
    const o = (b.mode === 'field' && ln.order === 'siege') ? 'advance' : (ln.order || 'advance');
    counts[o] = (counts[o] || 0) + 1;
  }
  const domOrder = Object.entries(counts).sort((a, c) => c[1] - a[1])[0]?.[0] || 'advance';
  const domCmd = rev[domOrder] || '돌격';
  return resolveTacticalRound(s, domCmd, b.lanes.map((ln) => (b.mode === 'field' && ln.order === 'siege' ? 'advance' : ln.order)));
}

export function executeAutoRound(s) {
  const b = s.battle; if (!b) return { ok: false };
  if (!b.ultUsed && (b.spirit || 0) >= 100) return executeTactic(s, '필살기');
  const ai = b.nextIntent?.cmd || '방어';
  let best = '돌격';
  if (b.mode === 'siege' && b.wall > 28 && b.prevCmd !== '공성') best = '공성';
  else if (ai === '화살') best = '우회';
  else if (ai === '돌격') best = '화살';
  else if (ai === '공성') best = '돌격';
  else if (b.supply < 28 && s.food >= 260) best = '보급';
  else if (b.prevCmd === best) best = '우회';
  const laneOrders = b.lanes.map((ln) => {
    if (b.mode === 'siege' && b.wall > 20 && ln.ally.siege > 0) return 'siege';
    if (ln.ally.cav > ln.ally.inf && ln.feature !== '숲') return 'flank';
    if (ln.ally.arc > ln.ally.inf && ln.ally.arc > ln.ally.cav) return 'volley';
    return ORDER_MAP[best] || 'advance';
  });
  return resolveTacticalRound(s, best, laneOrders);
}

export function autoResolveBattle(s) {
  let guard = 0;
  let last = { ok: false };
  while (s.battle && guard++ < 22) last = executeAutoRound(s);
  return last;
}

export function retreatBattle(s) { if (s.battle) finishBattle(s, false, true); }

function applyLossToCityPool(cities, primaryCity, lossAmount, primaryShare, minKeep) {
  let rem = Math.max(0, Math.round(lossAmount));
  if (rem <= 0 || !cities.length) return;
  if (primaryCity && cities.includes(primaryCity)) {
    const avail = armyTotal(primaryCity.army);
    const maxTake = Math.max(0, avail - minKeep);
    const take = Math.min(maxTake, Math.round(rem * primaryShare));
    if (take > 0 && avail > 0) {
      primaryCity.army = scaleArmy(primaryCity.army, (avail - take) / avail);
      rem -= take;
    }
  }
  if (rem <= 0) return;
  const others = cities.filter((c) => c !== primaryCity);
  const pool = others.length ? others : cities;
  const totalP = Math.max(1, pool.reduce((acc, c) => acc + armyTotal(c.army), 0));
  const ratio = Math.max(0.15, (totalP - rem) / totalP);
  for (const c of pool) c.army = scaleArmy(c.army, ratio);
}

function applyRealBattleLossesToCities(s, city, allyLoss, foeLoss, win, fromId = null) {
  const pLossTotal = armyTotal(allyLoss);
  if (pLossTotal > 0) {
    const owned = getOwnedCities(s, s.playerNation);
    const staging = fromId != null ? s.cities[fromId] : null;
    applyLossToCityPool(owned, staging && staging.owner === s.playerNation ? staging : null, pLossTotal, 0.70, 80);
    syncNationTroopsFromCities(s, s.playerNation);
    if (s.nations[s.playerNation].troops < 300) {
      const cap = owned.find((c) => c.capital) || owned[0];
      if (cap) addArmy(cap.army, splitArmyByMix(300 - s.nations[s.playerNation].troops, NATIONS[s.playerNation].mix));
      syncNationTroopsFromCities(s, s.playerNation);
    }
  }
  const fLossTotal = armyTotal(foeLoss);
  const foeId = city.owner;
  if (fLossTotal > 0 && foeId !== s.playerNation) {
    const fOwned = getOwnedCities(s, foeId);
    applyLossToCityPool(fOwned, city, fLossTotal, 0.80, 60);
    syncNationTroopsFromCities(s, foeId);
    if (s.nations[foeId].troops < 250 && fOwned.length && !win) {
      addArmy(fOwned[0].army, splitArmyByMix(250 - s.nations[foeId].troops, NATIONS[foeId].mix));
      syncNationTroopsFromCities(s, foeId);
    }
  }
}

function finishBattle(s, win, retreated = false) {
  const b = s.battle; const city = s.cities[b.cityId];
  const enemy = s.nations[b.enemyNationId];
  const pn = NATIONS[s.playerNation], en = NATIONS[b.enemyNationId];
  const allyLoss = armyDiff(b.startArmy, b.aUnits);
  const foeLoss = armyDiff(b.startFoeArmy, b.bUnits);
  applyRealBattleLossesToCities(s, city, allyLoss, foeLoss, win, b.fromId);
  enemy.relation = clamp(enemy.relation - 16);

  const laneSummaries = Array.isArray(b.lanes) ? b.lanes.map((ln) => ({
    label: ln.label,
    feature: ln.feature,
    status: ln.broken === 'foe' ? '돌파' : ln.broken === 'ally' ? '붕괴' : (armyTotal(ln.ally) >= armyTotal(ln.foe) ? '우세' : '열세'),
    allyLeft: armyTotal(ln.ally),
    foeLeft: armyTotal(ln.foe),
  })) : [];

  const lootGold = win ? (b.isDefense ? 720 : 680 + (city.capital ? 420 : 0) + (b.isRival ? 600 : 0)) : 0;
  s.lastBattleReport = {
    win, retreated, isDefense: !!b.isDefense, mode: b.mode,
    cityId: city.id, cityName: city.name, fromName: b.fromName || '',
    enemyName: en.name, enemyNationId: b.enemyNationId,
    round: b.round, startA: b.startA, endA: b.a, startB: b.startB, endB: b.b,
    wallStart: b.wallStart || 0, wallEnd: b.wall || 0,
    laneSummaries,
    allyLoss, foeLoss, lootGold, pincerBonusPct: b.pincerBonusPct || 0, foeSupplied: b.foeSupplied !== false,
    rivalDefeated: !!b.isRival && win,
  };
  s.battle = null;
  sound.setScene('map', s.playerNation);
  s.activeTab = 'map';

  const fLossSumForXp = armyTotal(foeLoss);
  if (b.isDefense) {
    if (win) {
      s.battlesWon = (s.battlesWon || 0) + 1;
      s.winStreak = (s.winStreak || 0) + 1;
      s.techPts = (s.techPts || 0) + 6;
      const promo = recordGeneralWin(s, b.allyGeneral, fLossSumForXp);
      s.lastBattleReport.techGain = 6;
      s.lastBattleReport.promo = promo.leveledUp ? { name: b.allyGeneral, ...promo } : null;
      s.lastBattleReport.winStreak = s.winStreak;
      s.gold += 720; s.prestige = clamp(s.prestige + 10); city.loyal = clamp(city.loyal + 10);
      pushChronicle(s, 'war', `${city.name} 수성 승! (금 +720 · 군략 +6)`);
      pushLog(s, `${city.name} 수성 성공 +720금 · 군략+6`);
      sound.sfx('win');
    } else {
      s.winStreak = 0;
      s.prestige = clamp(s.prestige - 10);
      if (getOwnedCities(s, s.playerNation).length > 1) {
        city.owner = b.enemyNationId; city.revolt = 15; city.loyal = 62; enemy.alive = true;
        city.spec = null; city.governor = null;
        city.army = splitArmyByMix(Math.max(400, Math.round(b.b * 0.5)), en.mix);
        syncNationTroopsFromCities(s, s.playerNation);
        syncNationTroopsFromCities(s, b.enemyNationId);
        pushChronicle(s, 'war', `${city.name} 수성 패배`);
        pushLog(s, `${city.name} 함락됨`);
      } else {
        pushLog(s, `수도 ${city.name} 사수 피해 막심`);
      }
      sound.sfx('lose');
    }
    if (s.warFirst) s.modal = { type: 'battle_report' };
    autoSave(s); return { ok: true, win };
  }

  if (win) {
    const gimmick = getFactionGimmick(s.playerNation);
    const needsGate = s.diffId >= 1 && b.mode === 'siege' && b.wall > 40 && (city.terrain === '성곽' || city.terrain === '고딕성');
    if (s.raidAlert && (s.raidAlert.cityId === city.id || s.raidAlert.attackerId === enemy.id)) s.raidAlert = null;

    const prevOwner = city.owner;
    const isHegemonTarget = prevOwner === getHegemonId(s);
    const hegemonGold = isHegemonTarget ? 450 : 0;
    const hegemonTech = isHegemonTarget ? 6 : 0;
    city.owner = s.playerNation; city.wall = Math.max(20, b.wall); city.loyal = 36; city.revolt = 38; city.revoltDue = null; city.occupied = true;
    city.spec = null; city.governor = null;
    city.army = splitArmyByMix(Math.max(300, Math.round(b.a * 0.45)), pn.mix);
    if (gimmick.lootCav) city.army.cav = (city.army.cav || 0) + gimmick.lootCav;
    syncNationTroopsFromCities(s, s.playerNation);
    syncNationTroopsFromCities(s, prevOwner);
    const extraGold = gimmick.lootGold || 0;
    const totalLootGold = lootGold + extraGold + hegemonGold;
    const techGain = (city.capital ? 16 : 10) + hegemonTech;
    s.battlesWon = (s.battlesWon || 0) + 1;
    s.winStreak = (s.winStreak || 0) + 1;
    const promo = recordGeneralWin(s, b.allyGeneral, fLossSumForXp);
    s.techPts = (s.techPts || 0) + techGain;
    s.gold += totalLootGold; s.food += 550;
    s.prestige = clamp(s.prestige + (b.isRival ? 17 : 9) + (gimmick.capturePrestige || 0));
    s.lastBattleReport.lootGold = totalLootGold;
    s.lastBattleReport.lootCav = gimmick.lootCav || 0;
    s.lastBattleReport.techGain = techGain;
    s.lastBattleReport.hegemonBounty = isHegemonTarget;
    s.lastBattleReport.promo = promo.leveledUp ? { name: b.allyGeneral, ...promo } : null;
    s.lastBattleReport.winStreak = s.winStreak;
    enemy.alive = getOwnedCities(s, enemy.id).length > 0;
    grantAchievement(s, 'ACH_FIRST_CAPTURE');
    const doneMissions = checkMissions(s);
    const newRegions = syncCompletedRegions(s);
    s.lastBattleReport.missionsDone = doneMissions;
    s.lastBattleReport.newRegions = newRegions;

    if ((city.region === 'silk' || city.region === 'west') && !s.revealedRegions.includes('west')) {
      s.revealedRegions.push('west');
      grantAchievement(s, 'ACH_REACH_WEST');
      pushChronicle(s, 'era', `서방 대륙 안개 해방!`);
    }

    const h = s.heroines[city.origin];
    const isReunion = h.pactStep >= 3;
    h.open = true; h.capturedFrom = true; h.pactCity = city.name;
    if (!isReunion) { h.pactStep = 1; h.guard = clamp(h.guard + 8); }
    unlockGallery(s, 'heroinesMet', h.id);
    s.courtUnread = (s.courtUnread || 0) + 1;

    s.pendingGeneral = (b.enemyGeneral && b.enemyGeneral !== '무명 수비대장')
      ? { name: b.enemyGeneral, nationId: b.enemyNationId, cityName: city.name }
      : null;
    s.pendingLoot = rollBattleLoot(s, city.origin);
    if (b.isRival && s.pendingLoot && (s.pendingLoot.rarity === 'common' || s.pendingLoot.rarity === 'rare')) {
      const up = rollBattleLoot(s, city.origin);
      if (up && (up.rarity === 'epic' || up.rarity === 'legendary')) s.pendingLoot = up;
    }
    const entry = b.mode === 'siege' && b.wall <= 0 ? 'breach' : 'open';
    s.pendingCaptureMeta = { cityId: city.id, heroineId: h.id, lootGold: totalLootGold, foeDestroyed: !enemy.alive, isReunion, needsGate, entry };

    s.lastBattleReport.heroineId = h.id;
    s.lastBattleReport.heroineName = h.name;
    s.lastBattleReport.isReunion = isReunion;
    s.lastBattleReport.foeDestroyed = !enemy.alive;
    s.lastBattleReport.lootRelicId = s.pendingLoot?.id || null;
    s.lastBattleReport.lootRelicName = s.pendingLoot?.name || null;
    s.lastBattleReport.general = s.pendingGeneral ? { ...s.pendingGeneral } : null;
    s.lastBattleReport.generalResolved = false;

    pushChronicle(s, 'war', `${pn.name}, ${city.name} 점령 (+${totalLootGold.toLocaleString()}금${isHegemonTarget ? ' · 패권현상금' : ''})`);
    pushLog(s, `${city.name} 함락! 금 +${totalLootGold.toLocaleString()}${isHegemonTarget ? ' (숙적 현상금!)' : ''}${gimmick.lootCav ? ` · 기병+${gimmick.lootCav}` : ''}${s.pendingLoot ? ` · ${s.pendingLoot.name}` : ''}`);
    sound.sfx('win');

    if (s.warFirst) {
      s.modal = { type: 'battle_report' };
    } else if (city.capital) {
      s.modal = { type: 'capital_fall', cityId: city.id, nationId: b.enemyNationId, heroineId: h.id, foeDestroyed: !enemy.alive, lootGold: totalLootGold };
    } else if (needsGate) {
      s.modal = { type: 'gate_choice', cityId: city.id, wall: b.wall, heroineId: h.id };
    } else if (isReunion) {
      s.modal = { type: 'capture_reunion', ...s.pendingCaptureMeta, lootName: s.pendingLoot?.name || '' };
    } else {
      s.modal = { type: 'capture', ...s.pendingCaptureMeta };
    }
  } else {
    s.winStreak = 0;
    if (b.mode === 'siege' && b.wall < city.wall) {
      city.wall = Math.max(10, b.wall);
      s.lastBattleReport.wallEnd = city.wall;
    }
    s.prestige = clamp(s.prestige - 5);
    pushLog(s, `${city.name} ${retreated ? '퇴각' : '패배'}${b.mode === 'siege' && b.wallStart > city.wall ? ` (성벽 ${b.wallStart}→${city.wall})` : ''}`);
    sound.sfx('lose');
    if (s.warFirst) s.modal = { type: 'battle_report' };
  }
  autoSave(s); return { ok: true, win };
}

export function proceedAfterCapitalFall(s) {
  const meta = s.pendingCaptureMeta;
  if (!meta) { s.modal = null; return; }
  const city = s.cities[meta.cityId];
  if (meta.needsGate && city) {
    s.modal = { type: 'gate_choice', cityId: city.id, wall: city.wall, heroineId: meta.heroineId };
  } else if (meta.isReunion) {
    s.modal = { type: 'capture_reunion', ...meta, lootName: s.pendingLoot?.name || '' };
  } else {
    s.modal = { type: 'capture', ...meta };
  }
  autoSave(s);
}

export function openHeroineFromReport(s) {
  const meta = s.pendingCaptureMeta;
  if (!meta) { s.modal = null; return; }
  s.modal = meta.isReunion
    ? { type: 'capture_reunion', ...meta, lootName: s.pendingLoot?.name || '' }
    : { type: 'capture', ...meta };
  autoSave(s);
}

export function resolveGateChoice(s, choice) {
  const meta = s.pendingCaptureMeta;
  const city = meta ? s.cities[meta.cityId] : null;
  if (choice === 'breach') {
    const loss = Math.min(s.nations[s.playerNation].troops - 300, 180);
    if (loss > 0) { s.nations[s.playerNation].troops -= loss; reconcileNationArmy(s, s.playerNation); }
    if (city) city.wall = Math.max(20, city.wall - 20);
    pushLog(s, `성문 강행 · 병력 −${loss}`);
  } else {
    if (s.gold >= 320) s.gold -= 320;
    if (city) city.loyal = clamp(city.loyal + 10);
    pushLog(s, '협상 입성 · 금 −320');
  }
  if (meta?.isReunion) s.modal = { type: 'capture_reunion', ...meta, lootName: s.pendingLoot?.name || '' };
  else if (meta) s.modal = { type: 'capture', ...meta, entry: choice === 'breach' ? 'force' : 'negotiate' };
  else s.modal = null;
  autoSave(s);
}

export function resolveGeneralFate(s, choice, { stayOnReport = false } = {}) {
  const g = s.pendingGeneral || (stayOnReport ? s.lastBattleReport?.general : null);
  if (!g) {
    if (stayOnReport) { if (s.lastBattleReport) s.lastBattleReport.generalResolved = true; autoSave(s); return; }
    if (s.pendingLoot) { const loot = s.pendingLoot; s.pendingLoot = null; s.modal = { type: 'unbox', relicId: loot.id, heroineId: s.selectedHeroine }; }
    else s.modal = null;
    autoSave(s);
    return;
  }
  s.pendingGeneral = null;
  s.recruitedGenerals = s.recruitedGenerals || [];
  s.executedGenerals = s.executedGenerals || [];
  s.usedGenerals = s.usedGenerals || {};
  s.usedGenerals[g.nationId] = s.usedGenerals[g.nationId] || [];
  if (!s.usedGenerals[g.nationId].includes(g.name)) s.usedGenerals[g.nationId].push(g.name);

  const h = s.heroines[g.nationId];
  if (choice === 'recruit') {
    if (!s.recruitedGenerals.includes(g.name)) s.recruitedGenerals.push(g.name);
    const owned = getOwnedCities(s, s.playerNation);
    const cap = owned.find((c) => c.capital) || owned[0];
    if (cap) addArmy(cap.army, { inf: 220, cav: 120, arc: 80, siege: 0 });
    const refund = getFactionGimmick(s.playerNation).recruitRefund || 0;
    if (refund > 0) s.gold += refund;
    syncNationTroopsFromCities(s, s.playerNation);
    if (h) h.trust = clamp(h.trust + 10);
    const gTrait = getGeneralTrait(g.name);
    pushChronicle(s, 'war', `적장 ${g.name}(${gTrait.label}) 등용${refund ? ` (+${refund}금)` : ''}`);
    pushLog(s, `명장 ${g.name}(${gTrait.label}) 등용${refund ? ` · 환급+${refund}금` : ''}`);
    sound.sfx('bell');
  } else if (choice === 'ransom') {
    s.gold += 900;
    s.nations[g.nationId].relation = clamp(s.nations[g.nationId].relation + 8);
    pushLog(s, `${g.name} 석방 +900금`);
    sound.sfx('coin');
  } else {
    s.executedGenerals.push(g.name);
    s.prestige = clamp(s.prestige + 10);
    if (h) { h.guard = clamp(h.guard + 16); h.desire = clamp(h.desire + 8); }
    pushLog(s, `${g.name} 처형 · 명성 +10`);
    sound.sfx('scandal');
  }
  if (stayOnReport) {
    if (s.lastBattleReport) s.lastBattleReport.generalResolved = true;
    autoSave(s);
    return;
  }
  if (s.pendingLoot) {
    const loot = s.pendingLoot;
    s.pendingLoot = null;
    s.modal = { type: 'unbox', relicId: loot.id, heroineId: s.selectedHeroine };
    sound.sfx('unbox');
  } else {
    s.modal = null;
  }
  autoSave(s);
}
