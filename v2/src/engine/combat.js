// 제국의 혈통 V2 — 고긴장 전술 전투 엔진 (상성·성벽·날씨·일기토·적 간파 역습·승리 시 전후 회담 연결)
import { NATIONS, TERRAIN_MOD, WEATHERS } from '../data/world.js';
import { DIFFICULTIES } from '../data/events.js';
import { clamp, pushLog, pushChronicle, getAttackableTargets, getOwnedCities, getRulerBonus, autoSave, unlockGallery } from './state.js';
import { sound } from './audio.js';

export const TACTICS = [
  { id: '돌격', label: '정면 돌격', sub: '보병 · 공성/방진 강함', icon: '⚔' },
  { id: '우회', label: '기병 우회', sub: '기병 · 평원/궁병 강함', icon: '🐎' },
  { id: '화살', label: '화살비', sub: '궁병 · 돌격 강함 · 악천후 약함', icon: '🏹' },
  { id: '공성', label: '화공·공성', sub: '성벽 파괴 필수 · 성곽 특효', icon: '🔥' },
  { id: '방어', label: '창벽 방진', sub: '피해 급감 · 기병 카운터', icon: '🛡' },
  { id: '일기토', label: '적장 일기토', sub: '1회 한정 · 사기 붕괴 도박', icon: '👑' },
  { id: '보급', label: '보급 정비', sub: '식량 -260 · 사기/보급 회복', icon: '⛺' },
];

function splitUnits(total, mix) {
  const arr = mix.map((m) => Math.floor(total * m));
  arr[0] += total - arr.reduce((a, b) => a + b, 0);
  return arr;
}

export function canStartBattle(s, targetCityId) {
  if (s.ended) return { ok: false, msg: '종료된 왕조입니다.' };
  if (s.battle) return { ok: false, msg: '이미 전투가 진행 중입니다.' };
  const valid = getAttackableTargets(s, s.playerNation).find((x) => x.city.id === targetCityId);
  if (!valid) return { ok: false, msg: '인접한 적 거점만 출정할 수 있습니다.' };
  if (s.dayAP <= 0) return { ok: false, msg: '낮 행동력이 부족합니다. 다음 계절에 출정하세요.' };
  if (s.food < 850) return { ok: false, msg: '출정 군량이 부족합니다. (식량 850 필요)' };
  if (s.nations[s.playerNation].troops < 600) return { ok: false, msg: '병력이 600명 이상 필요합니다.' };
  return { ok: true, edge: valid };
}

export function startBattle(s, targetCityId) {
  const check = canStartBattle(s, targetCityId);
  if (!check.ok) return check;
  const city = s.cities[targetCityId];
  const enemyNation = s.nations[city.owner];
  const pn = NATIONS[s.playerNation];
  const en = NATIONS[city.owner];

  s.dayAP--;
  s.food -= 850;
  const weather = WEATHERS[Math.floor(Math.random() * WEATHERS.length)];
  const aTotal = s.nations[s.playerNation].troops;
  // 거점 수비군은 국가 병력 + 성주 주둔군 반영
  const bTotal = Math.max(900, Math.round(enemyNation.troops * 0.72 + city.wall * 10));

  s.battle = {
    cityId: city.id,
    cityName: city.name,
    originNation: city.origin,
    enemyNationId: city.owner,
    enemyGeneral: en.generals[(city.id + s.t) % en.generals.length],
    allyGeneral: pn.generals[s.t % pn.generals.length],
    terrain: city.terrain,
    weather,
    wall: city.wall,
    maxWall: city.maxWall,
    a: aTotal,
    b: bTotal,
    startA: aTotal,
    startB: bTotal,
    aUnits: splitUnits(aTotal, pn.mix),
    bUnits: splitUnits(bTotal, en.mix),
    m: 92,
    em: 90,
    supply: 92,
    round: 0,
    duelUsed: false,
    prevCmd: null,
    spamCount: 0,
    last: null,
    feed: [`${city.name} 성 앞에 전열을 갖췄다! 지형: ${city.terrain} · 날씨: ${weather.name} · 성벽: ${city.wall}`],
  };

  s.activeTab = 'battle';
  sound.sfx('war');
  sound.setScene('battle');
  pushLog(s, `${en.name}의 ${city.name} 공략 개시! (${weather.name} · ${city.terrain})`);
  return { ok: true };
}

function chooseEnemyReply(b, playerCmd) {
  // 적이 같은 명령 반복을 간파해 카운터를 친다! (단순 '정면' 연타 차단)
  if (b.spamCount >= 1) {
    const counterMap = { 돌격: '화살', 우회: '방어', 화살: '우회', 공성: '돌격', 방어: '공성' };
    return { cmd: counterMap[playerCmd] || '방어', countered: true };
  }
  if (b.wall > 40 && Math.random() < 0.45) return { cmd: '화살', countered: false };
  const pool = ['돌격', '우회', '화살', '방어'];
  return { cmd: pool[(b.round + b.enemyNationId) % pool.length], countered: false };
}

export function executeTactic(s, cmd) {
  const b = s.battle;
  if (!b) return { ok: false };
  const diff = DIFFICULTIES[s.diffId] || DIFFICULTIES[1];
  const pn = NATIONS[s.playerNation];
  const en = NATIONS[b.enemyNationId];
  const tm = TERRAIN_MOD[b.terrain] || TERRAIN_MOD.평원;
  const rBonus = getRulerBonus(s);

  if (cmd === '보급') {
    if (s.food < 260) return { ok: false, msg: '식량 260이 필요합니다.' };
    s.food -= 260;
    b.supply = Math.min(100, b.supply + 36);
    b.m = Math.min(100, b.m + 10);
    b.round++;
    b.prevCmd = cmd;
    b.spamCount = 0;
    const msg = `[${b.round}턴] 보급 정비 · 사기 +10, 보급 +36 (식량 -260)`;
    b.feed.unshift(msg);
    b.last = { cmd, d: 0, l: 0, wallDmg: 0, note: '재정비 완료', countered: false };
    sound.sfx('click');
    return { ok: true };
  }

  if (cmd === '일기토') {
    if (b.duelUsed) return { ok: false, msg: '일기토는 전투당 1회만 신청할 수 있습니다.' };
    b.duelUsed = true;
    b.round++;
    const winChance = clamp((0.46 + (pn.bonusCmd === '일기토' ? 0.16 : 0) + rBonus.atk * 1.4 - diff.def * 0.08 + (b.m - b.em) * 0.004) * 100, 22, 85) / 100;
    const won = Math.random() < winChance;
    let d = 0, l = 0, note = '';
    if (won) {
      d = Math.min(b.b, Math.round(b.b * 0.18));
      b.b -= d;
      b.em = Math.max(0, b.em - 34);
      b.m = Math.min(100, b.m + 16);
      note = `${b.allyGeneral} 일기토 압승! 적장 ${b.enemyGeneral} 낙마 — 적 사기 붕괴!`;
      sound.sfx('duel');
      sound.sfx('win');
    } else {
      l = Math.min(b.a, Math.round(b.a * 0.12));
      b.a -= l;
      b.m = Math.max(0, b.m - 18);
      s.ruler.wounded = true;
      note = `일기토 패배! ${b.enemyGeneral}의 반격에 아군 사기가 크게 흔들렸다!`;
      sound.sfx('duel');
      sound.sfx('lose');
    }
    b.aUnits = splitUnits(b.a, pn.mix);
    b.bUnits = splitUnits(b.b, en.mix);
    b.last = { cmd, d, l, wallDmg: 0, note, countered: false, duelWon: won };
    b.feed.unshift(`[${b.round}턴] ${note}`);
    if (b.b < 300 || b.em <= 0) return finishBattle(s, true);
    if (b.a < 300 || b.m <= 0) return finishBattle(s, false);
    return { ok: true };
  }

  // 반복 패턴 간파
  if (b.prevCmd === cmd) b.spamCount++;
  else b.spamCount = 0;
  b.prevCmd = cmd;

  const ai = chooseEnemyReply(b, cmd);
  let atkMult = diff.atk * (1 + rBonus.atk);
  let defMult = diff.def;
  let wallDmg = 0;

  // 상성 & 지형 & 날씨 & 특화
  if (cmd === pn.bonusCmd) atkMult *= pn.bonusMult;
  if (cmd === '돌격') {
    atkMult *= tm.charge * (ai.cmd === '공성' ? 1.25 : ai.cmd === '방어' ? 0.68 : 1.0);
    if (b.wall > 40) { atkMult *= 0.56; defMult *= 1.9; } // 성벽 미파괴 시 정면 돌격 치명적!
  } else if (cmd === '우회') {
    atkMult *= tm.flank * (ai.cmd === '화살' ? 1.32 : ai.cmd === '방어' ? 0.62 : 1.0) * b.weather.flank;
    if (b.wall > 50) atkMult *= 0.65;
  } else if (cmd === '화살') {
    atkMult *= tm.volley * (ai.cmd === '돌격' ? 1.25 : ai.cmd === '우회' ? 0.72 : 1.0) * b.weather.volley;
  } else if (cmd === '공성') {
    atkMult *= 0.72;
    const baseBreak = 24 + (pn.mix[3] * 140) + (b.terrain === '성곽' ? 10 : 0);
    wallDmg = Math.min(b.wall, Math.round(baseBreak * b.weather.siege * (b.supply / 100 + 0.3)));
    b.wall -= wallDmg;
    if (ai.cmd === '돌격') defMult *= 1.35;
  } else if (cmd === '방어') {
    atkMult *= 0.55;
    defMult *= ai.cmd === '우회' ? 0.42 : 0.48;
  }

  // 적이 같은 패턴을 간파했을 때!
  if (ai.countered) {
    atkMult *= 0.68;
    defMult *= 1.42;
  }

  const supplyFactor = b.supply < 25 ? 0.65 : 0.8 + b.supply * 0.0025;
  const d = Math.min(b.b, Math.round(b.a * 0.175 * atkMult * supplyFactor * (0.72 + b.m / 260) * (0.9 + Math.random() * 0.2)));
  const l = Math.min(b.a, Math.round(b.b * 0.115 * defMult * (0.72 + b.em / 260) * (0.9 + Math.random() * 0.2)));

  b.a -= l;
  b.b -= d;
  b.aUnits = splitUnits(b.a, pn.mix);
  b.bUnits = splitUnits(b.b, en.mix);
  b.supply = Math.max(0, b.supply - Math.round(9 * b.weather.supplyCost));
  b.em = clamp(b.em - Math.round(d / Math.max(400, b.startB) * 62) - (wallDmg >= 25 ? 8 : 0));
  b.m = clamp(b.m - Math.round(l / Math.max(400, b.startA) * 56) + (d > l * 1.4 ? 4 : 0));
  b.round++;

  const note = ai.countered
    ? `⚠ 적장 ${b.enemyGeneral}이(가) 반복 전술을 간파해 [${ai.cmd}](으)로 역습!`
    : wallDmg > 0 ? `성벽 −${wallDmg} 파괴! (남은 성벽 ${b.wall})` : `적응 전술: [${ai.cmd}]`;

  b.last = { cmd, d, l, wallDmg, note, countered: ai.countered, aiCmd: ai.cmd };
  b.feed.unshift(`[${b.round}턴] ${cmd} · 적 −${d} / 아군 −${l}${wallDmg ? ` · 성벽 −${wallDmg}` : ''}${ai.countered ? ' (간파 역습!)' : ''}`);

  if (ai.countered) sound.sfx('counter');
  else if (cmd === '화살') sound.sfx('volley');
  else if (cmd === '공성') sound.sfx('siege');
  else sound.sfx('charge');

  if (b.b < 300 || b.em <= 0) return finishBattle(s, true);
  if (b.a < 300 || b.m <= 0) return finishBattle(s, false);
  if (b.round >= 25) return finishBattle(s, b.b < b.a * 0.7);
  return { ok: true };
}

export function retreatBattle(s) {
  if (!s.battle) return;
  finishBattle(s, false, true);
}

function finishBattle(s, win, retreated = false) {
  const b = s.battle;
  const city = s.cities[b.cityId];
  const enemy = s.nations[b.enemyNationId];
  const pn = NATIONS[s.playerNation];
  const en = NATIONS[b.enemyNationId];

  s.nations[s.playerNation].troops = Math.max(300, b.a);
  enemy.troops = Math.max(250, b.b);
  enemy.relation = clamp(enemy.relation - 16);

  s.lastBattleReport = {
    win,
    retreated,
    cityName: city.name,
    cityId: city.id,
    originNation: city.origin,
    enemyName: en.name,
    round: b.round,
    terrain: b.terrain,
    startA: b.startA,
    endA: b.a,
    startB: b.startB,
    endB: b.b,
    lootGold: win ? 750 + (city.capital ? 450 : 0) : 0,
    lootFood: win ? 600 : 0,
  };

  s.battle = null;
  sound.setScene('map');

  if (win) {
    city.owner = s.playerNation;
    city.wall = Math.max(20, b.wall);
    city.loyal = 42;
    city.revolt = 22;
    city.occupied = true;
    city.rule = 1;
    s.gold += s.lastBattleReport.lootGold;
    s.food += s.lastBattleReport.lootFood;
    s.prestige = clamp(s.prestige + 9);
    s.stability = clamp(s.stability - 2);

    const foeAlive = getOwnedCities(s, enemy.id).length > 0;
    enemy.alive = foeAlive;

    // 정복 직후: 해당 출신 히로인과의 강렬한 '성문 앞 전후 회담' 모달 즉시 개방!
    const h = s.heroines[city.origin];
    h.open = true;
    h.capturedFrom = true;
    h.pactCity = city.name;
    h.pactStep = 1;
    h.guard = clamp(h.guard + 8);
    s.selectedHeroine = h.id;
    unlockGallery(s, 'heroinesMet', h.id);
    unlockGallery(s, 'dramaCgs', 'capture');

    pushChronicle(s, 'war', `${pn.name}, ${en.name}의 ${city.name} 함락! 전리품 금 +${s.lastBattleReport.lootGold}`);
    pushLog(s, `승리! ${city.name} 점령 완료${foeAlive ? '' : ` · ${en.name} 멸망!`} — 성문 앞 ${h.name}와 마주합니다.`);

    s.modal = { type: 'capture', cityId: city.id, heroineId: h.id, lootGold: s.lastBattleReport.lootGold, foeDestroyed: !foeAlive };
    sound.sfx('win');
  } else {
    s.prestige = clamp(s.prestige - 5);
    pushChronicle(s, 'war', `${pn.name}, ${city.name} 공략 ${retreated ? '퇴각' : '패배'}.`);
    pushLog(s, `${city.name}에서 병력을 물렸다. 보강 후 재도전하라.`);
    s.activeTab = 'map';
    sound.sfx('lose');
  }

  autoSave(s);
  return { ok: true, win };
}
