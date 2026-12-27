// 제국의 혈통 V3.0 — 전술 전투 엔진 (예측 오즈 · 적 의도 텔레그래프 · 그리스의 불 초록 VFX · 전리품 언박싱 연결!)
import { NATIONS, TERRAIN_MOD, WEATHERS } from '../data/world.js';
import { DIFFICULTIES } from '../data/events.js';
import { computeWonderBonuses } from '../data/wonders.js';
import { clamp, pushLog, pushChronicle, getAttackableTargets, getOwnedCities, getRulerBonus, grantAchievement, autoSave, unlockGallery } from './state.js';
import { getEquippedWeaponBonus, rollBattleLoot } from './relics.js';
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
  { id: '돌격', label: '정면 돌격', sub: '공성·방진 상성 우세', key: 'Q' },
  { id: '우회', label: '기병 우회', sub: '평원·궁병 상성 우세', key: 'W' },
  { id: '화살', label: '화살비', sub: '돌격 카운터 · 악천후 약', key: 'E' },
  { id: '공성', label: '화공·공성', sub: '성벽 파괴 필수', key: 'R' },
  { id: '방어', label: '창벽 방진', sub: '피해 급감 · 기병 반격', key: 'D' },
  { id: '보급', label: '보급 정비', sub: '식량 −260 · 사기/보급+', key: 'F' },
  { id: '일기토', label: '적장 일기토', sub: '1회 한정 · VS 결전!', key: 'X' },
];

const splitUnits = (total, mix) => {
  const arr = mix.map((m) => Math.floor(total * m));
  arr[0] += total - arr.reduce((a, b) => a + b, 0);
  return arr;
};

export function predictIntent(b) {
  if (b.spamCount >= 1 && b.prevCmd) {
    const counter = { 돌격: '화살', 우회: '방어', 화살: '우회', 공성: '돌격', 방어: '공성' }[b.prevCmd] || '방어';
    return { cmd: counter, countered: true, hint: `${b.enemyGeneral}이(가) 반복 전술을 읽고 [${counter}] 대비 중!` };
  }
  const pool = ['돌격', '우회', '화살', '방어'];
  const cmd = b.wall > 45 && b.round % 2 === 0 ? '화살' : pool[(b.round + b.enemyNationId) % pool.length];
  return { cmd, countered: false, hint: `첩보 예고: 적장이 [${cmd}] 진형을 준비하는 기색` };
}

export function canStartBattle(s, cityId) {
  if (s.ended || s.battle) return { ok: false, msg: '출정할 수 없습니다.' };
  const valid = getAttackableTargets(s, s.playerNation).find((x) => x.city.id === cityId);
  if (!valid) return { ok: false, msg: '인접한 적 거점만 출정 가능합니다.' };
  if (s.dayAP <= 0) return { ok: false, msg: '낮 행동력이 부족합니다.' };
  if (s.food < 850) return { ok: false, msg: '군량 850이 부족합니다.' };
  if (s.nations[s.playerNation].troops < 600) return { ok: false, msg: '병력 600+ 필요' };
  return { ok: true, edge: valid };
}

export function startBattle(s, cityId) {
  const chk = canStartBattle(s, cityId); if (!chk.ok) return chk;
  const city = s.cities[cityId];
  const enemy = s.nations[city.owner];
  const pn = NATIONS[s.playerNation], en = NATIONS[city.owner];
  s.dayAP--; s.food -= 850;
  if (s.coachStep === 0) s.coachStep = 1;
  const weather = city.terrain === '설원' ? WEATHERS[3] : WEATHERS[Math.floor(Math.random() * WEATHERS.length)];
  const aTotal = s.nations[s.playerNation].troops;
  const bTotal = Math.max(900, Math.round(enemy.troops * 0.72 + city.wall * 10));

  // 중복 등용·처형 장수 제외! 후보 소진 시 무명 수비대장 투입 + 2회+ 조우 시 숙적(Rival) 각인!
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

  // 연화의 수문 해금 등 1회성 성벽 감소 보너스 적용
  const siegeBonus = s.citySiegeBonus?.[city.id] || 0;
  const startWall = Math.max(10, city.wall - siegeBonus);
  if (siegeBonus) { delete s.citySiegeBonus[city.id]; }

  s.battle = {
    cityId: city.id, cityName: city.name, fromId: chk.edge.fromId, originNation: city.origin,
    enemyNationId: city.owner,
    enemyGeneral: enemyGen,
    isRival, rivalCount,
    allyGeneral: pn.generals[s.t % pn.generals.length],
    terrain: city.terrain, weather, wall: startWall, maxWall: city.maxWall, watergateApplied: siegeBonus > 0,
    a: aTotal, b: bTotal, startA: aTotal, startB: bTotal,
    aUnits: splitUnits(aTotal, pn.mix), bUnits: splitUnits(bTotal, en.mix),
    m: 92, em: 90, supply: 92, spirit: 45, round: 0, duelUsed: false, ultUsed: false, prevCmd: null, spamCount: 0,
    last: null, nextIntent: null,
    feed: [
      `${city.name} 공방 개시! ${city.terrain} · ${weather.name} · 성벽 ${startWall}${siegeBonus ? ` (수문 −${siegeBonus} 적용!)` : ''}`,
      ...(isRival ? [`[숙적 ${rivalCount}차전!] ${enemyGen}: “지난번 빚을 오늘 반드시 갚겠다!”`] : []),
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
  const city = s.cities[cityId];
  const enemy = s.nations[attackerId];
  if (!city || !enemy || city.owner !== s.playerNation) return { ok: false };
  const pn = NATIONS[s.playerNation], en = NATIONS[attackerId];
  const weather = city.terrain === '설원' ? WEATHERS[3] : WEATHERS[Math.floor(Math.random() * WEATHERS.length)];
  const aTotal = Math.max(400, s.nations[s.playerNation].troops);
  const bTotal = Math.max(1200, enemyTroopsOverride || Math.round(enemy.troops * 0.8));
  s.usedGenerals = s.usedGenerals || {};
  s.generalEncounters = s.generalEncounters || {};
  const used = new Set(s.usedGenerals[attackerId] || []);
  const availGens = en.generals.filter((g) => !used.has(g));
  const enemyGen = availGens.length ? availGens[(city.id + s.t) % availGens.length] : '침공군 선봉장';
  let isRival = false, rivalCount = 0;
  if (enemyGen !== '침공군 선봉장') {
    const rec = s.generalEncounters[enemyGen] || { count: 0, nationId: attackerId };
    rec.count++; rec.nationId = attackerId; s.generalEncounters[enemyGen] = rec;
    rivalCount = rec.count; isRival = rec.count >= 2;
  }
  s.battle = {
    isDefense: true, cityId: city.id, cityName: city.name, fromId: city.id, originNation: city.origin,
    enemyNationId: attackerId, enemyGeneral: enemyGen, isRival, rivalCount, allyGeneral: pn.generals[s.t % pn.generals.length],
    terrain: city.terrain, weather, wall: city.wall, maxWall: city.maxWall, watergateApplied: false,
    a: aTotal, b: bTotal, startA: aTotal, startB: bTotal,
    aUnits: splitUnits(aTotal, pn.mix), bUnits: splitUnits(bTotal, en.mix),
    m: 94, em: 88, supply: 96, spirit: 55, round: 0, duelUsed: false, ultUsed: false, prevCmd: null, spamCount: 0,
    last: null, nextIntent: null,
    feed: [
      `[수성전] ${en.name} 대군이 ${city.name}으로 쇄도! 성벽 ${city.wall} 사수!`,
      ...(isRival ? [`[숙적 ${rivalCount}차전!] ${enemyGen} 재침공!`] : []),
    ],
  };
  s.battle.nextIntent = predictIntent(s.battle);
  s.activeTab = 'battle';
  sound.sfx('horn'); sound.setScene('battle', s.playerNation);
  autoSave(s);
  return { ok: true };
}

export function executeTactic(s, cmd) {
  const b = s.battle; if (!b) return { ok: false };
  const diff = DIFFICULTIES[s.diffId] || DIFFICULTIES[1];
  const pn = NATIONS[s.playerNation], en = NATIONS[b.enemyNationId];
  const tm = TERRAIN_MOD[b.terrain] || TERRAIN_MOD.평원;
  const rBonus = getRulerBonus(s);
  const wBonus = getEquippedWeaponBonus(s);
  const wonders = computeWonderBonuses(s);
  // 출전 장수 보너스는 최대 2명(+8%) 상한!
  const genAtkBonus = Math.min(2, s.recruitedGenerals?.length || 0) * 0.04;

  // 장수 필살기 (투지 100% 또는 전투당 1회)
  if (cmd === '필살기') {
    if (b.ultUsed || (b.spirit || 0) < 100) return { ok: false, msg: '투지 100% 충전 시 사용 가능합니다.' };
    b.ultUsed = true; b.spirit = 0; b.round++;
    const ult = FACTION_ULTS[s.playerNation] || FACTION_ULTS[0];
    const d = Math.min(b.b, Math.round(b.b * (s.playerNation === 8 ? 0.26 : s.playerNation === 1 ? 0.24 : 0.22)));
    const wDmg = Math.min(b.wall, s.playerNation === 7 ? 55 : s.playerNation === 3 ? 36 : s.playerNation === 2 ? 32 : 18);
    b.b -= d; b.wall -= wDmg; b.em = Math.max(0, b.em - (s.playerNation === 9 ? 38 : s.playerNation === 4 ? 32 : 24));
    b.m = Math.min(100, b.m + 18);
    if (s.playerNation === 5) b.supply = Math.min(100, b.supply + 20);
    b.aUnits = splitUnits(b.a, pn.mix); b.bUnits = splitUnits(b.b, en.mix);
    const isGreen = s.playerNation === 7;
    b.last = { cmd: '필살기', d, l: 0, wallDmg: wDmg, note: `필살기 「${ult.name}」 작렬! 적 −${d}${wDmg ? ` · 성벽 −${wDmg}` : ''}`, countered: false, greekFire: isGreen, ultName: ult.name };
    b.nextIntent = predictIntent(b); b.feed.unshift(`[${b.round}턴] ★ 필살기 「${ult.name}」 적 −${d}`);
    sound.sfx(isGreen ? 'greekfire' : 'ult');
    if (b.b < 300 || b.em <= 0) return finishBattle(s, true);
    autoSave(s);
    return { ok: true };
  }

  if (cmd === '보급') {
    if (s.food < 260) return { ok: false, msg: '식량 260 필요' };
    s.food -= 260; b.supply = Math.min(100, b.supply + 36); b.m = Math.min(100, b.m + 10);
    b.round++; b.prevCmd = cmd; b.spamCount = 0;
    b.last = { cmd, d: 0, l: 0, wallDmg: 0, note: '군량 보급 · 사기 +10', countered: false };
    b.nextIntent = predictIntent(b);
    b.feed.unshift(`[${b.round}턴] 보급 정비 · 사기 +10`);
    sound.sfx('click'); autoSave(s); return { ok: true };
  }

  if (cmd === '일기토') {
    if (b.duelUsed) return { ok: false, msg: '일기토는 전투당 1회 한정' };
    b.duelUsed = true; b.round++;
    const chance = clamp((0.46 + (pn.bonusCmd === '일기토' ? 0.16 : 0) + rBonus.atk * 1.4 + (wBonus.duel || 0) - diff.def * 0.08 + (b.m - b.em) * 0.004) * 100, 22, 88) / 100;
    const won = Math.random() < chance;
    let d = 0, l = 0, note = '';
    if (won) {
      const mSwing = b.isRival ? 46 : 36;
      d = Math.min(b.b, Math.round(b.b * (b.isRival ? 0.24 : 0.20))); b.b -= d; b.em = Math.max(0, b.em - mSwing); b.m = Math.min(100, b.m + (b.isRival ? 22 : 16));
      if (b.isRival) s.prestige = clamp(s.prestige + 8);
      note = b.isRival ? `숙적 ${b.enemyGeneral} 일기토 격파! 명성 +8 · 적 사기 붕괴!` : `${b.allyGeneral} 일기토 압승! 적 사기 붕괴!`;
      sound.sfx('duel');
      if (b.b >= 300 && b.em > 0) sound.sfx('win');
    }
    else { l = Math.min(b.a, Math.round(b.a * 0.12)); b.a -= l; b.m = Math.max(0, b.m - 18); note = `일기토 패배! ${b.enemyGeneral}의 반격!`; sound.sfx('duel'); sound.sfx('lose'); }
    b.aUnits = splitUnits(b.a, pn.mix); b.bUnits = splitUnits(b.b, en.mix);
    b.last = { cmd, d, l, wallDmg: 0, note, countered: false, duelWon: won };
    b.nextIntent = predictIntent(b); b.feed.unshift(`[${b.round}턴] ${note}`);
    if (b.b < 300 || b.em <= 0) return finishBattle(s, true);
    if (b.a < 300 || b.m <= 0) return finishBattle(s, false);
    autoSave(s);
    return { ok: true };
  }

  if (b.prevCmd === cmd) b.spamCount++; else b.spamCount = 0;
  b.prevCmd = cmd;
  const ai = b.nextIntent || predictIntent(b);
  let atkMult = diff.atk * (1 + rBonus.atk + (wBonus.atk || 0) + wonders.atk + genAtkBonus);
  let defMult = diff.def * (1 - Math.min(0.22, wonders.defBonus || 0));
  let wallDmg = 0;
  const isGreekFire = cmd === '공성' && !!wBonus.greekFire;

  if (cmd === pn.bonusCmd) atkMult *= pn.bonusMult;
  // 수성전(b.isDefense)에서는 자기 성벽 페널티 대신 성벽 수성 보너스 적용!
  if (b.isDefense && b.wall > 20) {
    atkMult *= 1.12;
    defMult *= 0.72;
  }
  if (cmd === '돌격') { atkMult *= tm.charge * (1 + (wBonus.charge || 0) + wonders.charge) * (ai.cmd === '공성' ? 1.25 : ai.cmd === '방어' ? 0.68 : 1.0); if (!b.isDefense && b.wall > 40) { atkMult *= 0.56; defMult *= 1.85; } }
  else if (cmd === '우회') { atkMult *= tm.flank * (1 + (wBonus.flank || 0) + wonders.flank) * (ai.cmd === '화살' ? 1.32 : ai.cmd === '방어' ? 0.62 : 1.0) * b.weather.flank; if (!b.isDefense && b.wall > 50) atkMult *= 0.65; }
  else if (cmd === '화살') { atkMult *= tm.volley * (1 + (wBonus.volley || 0)) * (ai.cmd === '돌격' ? 1.25 : ai.cmd === '우회' ? 0.72 : 1.0) * b.weather.volley; }
  else if (cmd === '공성') {
    atkMult *= isGreekFire ? 1.15 : 0.74;
    wallDmg = Math.min(b.wall, Math.round((24 + pn.mix[3] * 140 + (b.terrain === '성곽' || b.terrain === '고딕성' ? 10 : 0)) * (1 + (wBonus.siege || 0) + wonders.siege) * b.weather.siege));
    b.wall -= wallDmg;
    if (isGreekFire) grantAchievement(s, 'ACH_GREEK_FIRE');
    if (s.coachStep === 1 && b.wall <= 45) s.coachStep = 2;
  } else if (cmd === '방어') { atkMult *= 0.55; defMult *= 0.45; }

  const isCounterWin = !ai.countered && (
    (cmd === '돌격' && ai.cmd === '공성') ||
    (cmd === '우회' && ai.cmd === '화살') ||
    (cmd === '화살' && ai.cmd === '돌격')
  );
  if (isCounterWin) b.combo = Math.min(3, (b.combo || 0) + 1);
  else if (ai.countered) b.combo = 0;
  const comboSpirit = isCounterWin ? b.combo * 8 : 0;
  b.spirit = Math.min(100, (b.spirit || 0) + (ai.countered ? 18 : 28) + comboSpirit);

  if (ai.countered) { atkMult *= 0.68; defMult *= 1.42; }
  const supplyFactor = b.supply < 25 ? 0.65 : 0.8 + b.supply * 0.0025;
  const d = Math.min(b.b, Math.round(b.a * 0.175 * atkMult * supplyFactor * (0.72 + b.m / 260) * (0.9 + Math.random() * 0.2)));
  const l = Math.min(b.a, Math.round(b.b * 0.115 * defMult * (0.72 + b.em / 260) * (0.9 + Math.random() * 0.2)));

  b.a -= l; b.b -= d;
  b.aUnits = splitUnits(b.a, pn.mix); b.bUnits = splitUnits(b.b, en.mix);
  b.supply = Math.max(0, b.supply - Math.round(9 * b.weather.supplyCost));
  b.em = clamp(b.em - Math.round(d / Math.max(400, b.startB) * 62) - (wallDmg >= 25 ? 9 : 0));
  b.m = clamp(b.m - Math.round(l / Math.max(400, b.startA) * 56) + (d > l * 1.4 ? 4 : 0) + (isCounterWin ? 3 : 0));
  b.round++;

  const comboTxt = isCounterWin ? ` · ${b.combo}연격!(투지+${comboSpirit})` : '';
  b.last = { cmd, d, l, wallDmg, note: ai.countered ? `적장이 반복 전술을 간파해 [${ai.cmd}] 역습!` : isGreekFire ? `초록빛 그리스의 불 작렬! 성벽 −${wallDmg}` : (wallDmg > 0 ? `성벽 −${wallDmg} 파괴` : `적 응수: [${ai.cmd}]${comboTxt}`), countered: ai.countered, greekFire: isGreekFire, combo: b.combo || 0, counterWin: isCounterWin };
  b.nextIntent = predictIntent(b);
  b.feed.unshift(`[${b.round}턴] ${cmd} · 적 −${d} / 아군 −${l}${wallDmg ? ` · 성벽 −${wallDmg}` : ''}${comboTxt}`);

  if (ai.countered) sound.sfx('counter');
  else if (isGreekFire) sound.sfx('greekfire');
  else if (isCounterWin) sound.sfx('combo');
  else if (cmd === '화살') sound.sfx('volley');
  else if (cmd === '공성') sound.sfx('siege');
  else sound.sfx('charge');

  if (b.b < 300 || b.em <= 0) return finishBattle(s, true);
  if (b.a < 300 || b.m <= 0) return finishBattle(s, false);
  if (b.round >= 25) return finishBattle(s, b.b < b.a * 0.7);
  autoSave(s);
  return { ok: true };
}

export function retreatBattle(s) { if (s.battle) finishBattle(s, false, true); }

function finishBattle(s, win, retreated = false) {
  const b = s.battle; const city = s.cities[b.cityId];
  const enemy = s.nations[b.enemyNationId];
  const pn = NATIONS[s.playerNation], en = NATIONS[b.enemyNationId];
  s.nations[s.playerNation].troops = Math.max(300, b.a);
  enemy.troops = Math.max(250, b.b);
  enemy.relation = clamp(enemy.relation - 16);

  s.lastBattleReport = { win, retreated, isDefense: !!b.isDefense, cityName: city.name, enemyName: en.name, round: b.round, startA: b.startA, endA: b.a, startB: b.startB, endB: b.b, lootGold: win ? 680 + (city.capital ? 420 : 0) : 0 };
  s.battle = null;
  if (!win || b.isDefense) sound.setScene('map', s.playerNation);

  if (b.isDefense) {
    if (win) {
      s.gold += 720; s.prestige = clamp(s.prestige + 10); city.loyal = clamp(city.loyal + 10);
      pushChronicle(s, 'war', `${city.name} 수성 대승! ${en.name} 침공군 격퇴 (금 +720 · 명성 +10).`);
      pushLog(s, `${city.name} 수성 성공! 전리품 +720금!`);
      s.activeTab = 'map'; sound.sfx('win');
    } else {
      s.prestige = clamp(s.prestige - 10);
      if (getOwnedCities(s, s.playerNation).length > 1) {
        city.owner = b.enemyNationId; city.revolt = 15; city.loyal = 62; enemy.alive = true;
        pushChronicle(s, 'war', `${city.name} 수성 패배! ${en.name}에 거점 탈환당함!`);
        pushLog(s, `비보: ${city.name} 함락됨!`);
      } else {
        pushLog(s, `수도 ${city.name} 처절한 사수 — 피해 막심!`);
      }
      s.activeTab = 'map'; sound.sfx('lose');
    }
    autoSave(s); return { ok: true, win };
  }

  if (win) {
    // 고성벽(wall > 40) 표준 이상에서 패주 시 성문 확보·협상 입성 절차 거침 (초보는 즉시 점령!)
    const needsGate = s.diffId >= 1 && b.wall > 40 && (city.terrain === '성곽' || city.terrain === '고딕성');
    if (s.raidAlert && (s.raidAlert.cityId === city.id || s.raidAlert.attackerId === enemy.id)) {
      s.raidAlert = null;
    }

    city.owner = s.playerNation; city.wall = Math.max(20, b.wall); city.loyal = 34; city.revolt = 42; city.revoltDue = null; city.occupied = true;
    s.activeTab = 'map';
    const rivalBonusGold = b.isRival ? 600 : 0;
    s.gold += s.lastBattleReport.lootGold + rivalBonusGold; s.food += 550; s.prestige = clamp(s.prestige + (b.isRival ? 17 : 9));
    s.lastBattleReport.lootGold += rivalBonusGold;
    s.lastBattleReport.rivalDefeated = !!b.isRival;
    enemy.alive = getOwnedCities(s, enemy.id).length > 0;
    grantAchievement(s, 'ACH_FIRST_CAPTURE');

    if ((city.region === 'silk' || city.region === 'west') && !s.revealedRegions.includes('west')) {
      s.revealedRegions.push('west');
      grantAchievement(s, 'ACH_REACH_WEST');
      pushChronicle(s, 'era', `안개가 걷혔다! 러시아·비잔티움·유럽 대륙이 모습을 드러냈다!`);
    }

    const h = s.heroines[city.origin];
    const isReunion = h.pactStep >= 3; // 동일 세대 재회 분리!
    h.open = true; h.capturedFrom = true; h.pactCity = city.name;
    if (!isReunion) { h.pactStep = 1; h.guard = clamp(h.guard + 8); }
    unlockGallery(s, 'heroinesMet', h.id);

    // 무명 수비대장은 포로 등용 모달에서 제외
    s.pendingGeneral = (b.enemyGeneral && b.enemyGeneral !== '무명 수비대장')
      ? { name: b.enemyGeneral, nationId: b.enemyNationId, cityName: city.name }
      : null;
    s.pendingLoot = rollBattleLoot(s, city.origin);
    if (b.isRival && s.pendingLoot && (s.pendingLoot.rarity === 'common' || s.pendingLoot.rarity === 'rare')) {
      // 숙적 격파 보상: 명병기/희귀 유물 상향 보너스!
      const up = rollBattleLoot(s, city.origin);
      if (up && (up.rarity === 'epic' || up.rarity === 'legendary')) s.pendingLoot = up;
    }
    // The occupied city has a 20-point repair floor. Preserve the actual siege outcome before repairs.
    s.pendingCaptureMeta = { cityId: city.id, heroineId: h.id, lootGold: s.lastBattleReport.lootGold, foeDestroyed: !enemy.alive, isReunion, needsGate,
      entry: b.wall <= 0 ? 'breach' : 'open' };
    sound.setScene(isReunion ? 'map' : 'silence', s.playerNation);
    if (isReunion) sound.sfx('win');

    pushChronicle(s, 'war', `${pn.name}, ${en.name}의 ${city.name} 함락! 전리품 금 +${s.lastBattleReport.lootGold}`);
    pushLog(s, `${city.name} 함락! ${isReunion ? `${h.name} 재회 및 전리품 정리` : `${h.name}와의 전후 회담 및 전리품 상자`}.`);
    if (city.capital) {
      s.modal = { type: 'capital_fall', cityId: city.id, nationId: b.enemyNationId, heroineId: h.id, foeDestroyed: !enemy.alive, lootGold: s.lastBattleReport.lootGold };
    } else if (needsGate) {
      s.modal = { type: 'gate_choice', cityId: city.id, wall: b.wall, heroineId: h.id };
    } else if (isReunion) {
      s.modal = { type: 'capture_reunion', ...s.pendingCaptureMeta, lootName: s.pendingLoot?.name || '' };
    } else {
      s.modal = { type: 'capture', ...s.pendingCaptureMeta };
    }
  } else {
    s.prestige = clamp(s.prestige - 5);
    pushLog(s, `${city.name} 공략 ${retreated ? '퇴각' : '패배'}.`);
    s.activeTab = 'map'; sound.sfx('lose');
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

export function resolveGateChoice(s, choice) {
  const meta = s.pendingCaptureMeta;
  const city = meta ? s.cities[meta.cityId] : null;
  if (choice === 'breach') {
    const loss = Math.min(s.nations[s.playerNation].troops - 300, 180);
    if (loss > 0) s.nations[s.playerNation].troops -= loss;
    if (city) city.wall = Math.max(20, city.wall - 20);
    pushLog(s, `성문 강행 확보 · 병력 −${loss}, 성벽 −20`);
  } else {
    if (s.gold >= 320) s.gold -= 320;
    if (city) city.loyal = clamp(city.loyal + 10);
    pushLog(s, '성문 협상 입성 · 금 −320, 도시 충성 +10');
  }
  if (meta?.isReunion) {
    s.modal = { type: 'capture_reunion', ...meta, lootName: s.pendingLoot?.name || '' };
  } else if (meta) {
    s.modal = { type: 'capture', ...meta, entry: choice === 'breach' ? 'force' : 'negotiate' };
  } else {
    s.modal = null;
  }
  autoSave(s);
}

export function resolveGeneralFate(s, choice) {
  const g = s.pendingGeneral;
  if (!g) {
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
    s.nations[s.playerNation].troops += 420;
    if (h) h.trust = clamp(h.trust + 10);
    const activeBonus = Math.min(2, s.recruitedGenerals.length) * 4;
    pushChronicle(s, 'war', `적장 ${g.name} 등용! (출전 공격 보너스 +${activeBonus}% / 최대 +8%)`);
    pushLog(s, `명장 [${g.name}] 편입! (출전 공격 +${activeBonus}% · 상한 +8%)`);
    sound.sfx('bell');
  } else if (choice === 'ransom') {
    s.gold += 900;
    s.nations[g.nationId].relation = clamp(s.nations[g.nationId].relation + 8);
    pushChronicle(s, 'diplomacy', `${g.name} 몸값 협상 · 금 +900 확보.`);
    pushLog(s, `적장 [${g.name}] 몸값 협상 완료! 국고 +900`);
    sound.sfx('coin');
  } else {
    s.executedGenerals.push(g.name);
    s.prestige = clamp(s.prestige + 10);
    if (h) { h.guard = clamp(h.guard + 16); h.desire = clamp(h.desire + 8); }
    pushChronicle(s, 'war', `적장 ${g.name} 효수! 제국의 위엄 +10.`);
    pushLog(s, `적장 [${g.name}] 처형 · 명성 +10 (상대국 여인 경계 +16)`);
    sound.sfx('scandal');
  }
  if (s.pendingLoot) {
    const loot = s.pendingLoot;
    s.pendingLoot = null;
    s.modal = { type: 'unbox', relicId: loot.id, heroineId: s.selectedHeroine };
    sound.sfx('unbox');
  } else {
    s.modal = null; s.activeTab = 'court';
  }
  autoSave(s);
}
