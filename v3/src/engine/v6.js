// 제국의 혈통 V6.0 — 「한 턴만 더」 핵심 루프 엔진
// (10세력 고유 기믹 · 거점 4대 특화 · 6노드 제국 교리 트리 · 장수 특성/배치 · 단기 임무 · 위협 시계 · 명예의 전당)
import { NATIONS, ADJ } from '../data/world.js';
import { clamp, pushLog, getOwnedCities, getAttackableTargets, armyTotal, loadMeta, saveMeta } from './state.js';

export const FACTION_GIMMICKS = {
  0: { id: 'chungya', name: '산성 청야', short: '수성 적사기−15 · 산악 +12%', defMoraleHit: 15, mountainBonus: 0.12 },
  1: { id: 'nomad', name: '약탈 기동', short: '고립 면제 · 점령 +350금·기병+160', immuneSupply: true, lootGold: 350, lootCav: 160 },
  2: { id: 'iron', name: '철갑 제련', short: '기병 징병비−25% · 중앙 돌격 +14%', cavCostMult: 0.75, centerChargeBonus: 0.14 },
  3: { id: 'bribe', name: '황금 매수', short: '교역 +28% · 등용 환급 +400금', tradeBonus: 0.28, recruitRefund: 400 },
  4: { id: 'bushido', name: '무가 일기토', short: '일기토 승리 시 적 사기−18·추가붕괴', duelMoraleHit: 18, duelExtraPct: 0.10 },
  5: { id: 'tariff', name: '비단길 관세', short: '상단 세수 +30% · 계절 군략+3', marketBonus: 0.30, seasonTech: 3 },
  6: { id: 'winter', name: '동장군', short: '겨울 전투 +22% · 혹한 면제', winterAtk: 0.22, winterSafe: true },
  7: { id: 'gfire', name: '그리스 화염', short: '화공 상시 해금 · 성벽 타격 +25%', freeFire: true, wallMult: 1.25 },
  8: { id: 'crusade', name: '십자 돌파', short: '측면 포위 피해 +15% 추가', flankExtra: 0.15 },
  9: { id: 'chivalry', name: '기사단 작위', short: '협공 보너스 +10% · 점령 명성+5', pincerExtra: 10, capturePrestige: 5 },
};

export const CITY_SPECS = {
  fort: { id: 'fort', label: '요새', badge: '성', color: '#8ab4f8', gold: 700, desc: '성벽 회복+8 · 수성 방어+18% · 적사기−10' },
  barracks: { id: 'barracks', label: '병영', badge: '병', color: '#5ec9a7', gold: 650, desc: '계절 주둔+110 · 징병량+28%' },
  market: { id: 'market', label: '상단', badge: '상', color: '#f2c15d', gold: 600, desc: '거점 세수+38% · 계절 금+90' },
  foundry: { id: 'foundry', label: '공방', badge: '공', color: '#f07160', gold: 850, desc: '계절 공성+28 · 출정 공성력+20%' },
};

export const DOCTRINES = [
  { id: 'siege_1', branch: '공성', tier: 1, name: '개량 화포', tech: 10, gold: 800, req: null, desc: '성벽 타격+25% · 공방 생산+40% · 낙석 해금' },
  { id: 'siege_2', branch: '공성', tier: 2, name: '화공 전술', tech: 18, gold: 1350, req: 'siege_1', desc: '전장 화공 상시 해금 · 화공 피해+25%' },
  { id: 'mob_1', branch: '기동', tier: 1, name: '역참 보급망', tech: 10, gold: 750, req: null, desc: '군단 이동 2칸 허용 · 고립 소모 절반' },
  { id: 'mob_2', branch: '기동', tier: 2, name: '철기 포위', tech: 18, gold: 1300, req: 'mob_1', desc: '협공 보너스+10% · 측면포위 +35%→+48%' },
  { id: 'esp_1', branch: '첩보', tier: 1, name: '수문 공작', tech: 10, gold: 750, req: null, desc: '공성 개전 시 적 성벽 −18 · 임무 보상+25%' },
  { id: 'esp_2', branch: '첩보', tier: 2, name: '비단길 독점', tech: 18, gold: 1350, req: 'esp_1', desc: '제국 세수+22% · 상단 거점 효과 ×1.5' },
];

export const GENERAL_TRAITS = {
  charge: { id: 'charge', label: '돌격장', desc: '중앙 돌격+20%', govDesc: '병영 징병+15%', centerMult: 1.20 },
  flank: { id: 'flank', label: '기동장', desc: '좌·우익 우회+22%', govDesc: '인접 보급 강화', flankMult: 1.22 },
  volley: { id: 'volley', label: '궁술장', desc: '사격+22% · 피해−15%', govDesc: '궁병 증원+25%', volleyMult: 1.22, volleyDef: 0.85 },
  siege: { id: 'siege', label: '공성장', desc: '성벽 타격+32%', govDesc: '공방 생산+25%', siegeMult: 1.32 },
  guard: { id: 'guard', label: '수성명장', desc: '방진·수성 피해−22%', govDesc: '성벽 회복+8', defMult: 0.78 },
  tactician: { id: 'tactician', label: '책사', desc: '투지+25% · 계략 강화', govDesc: '세수+22%', spiritMult: 1.25 },
};

const TRAIT_ORDER = ['charge', 'flank', 'volley', 'siege', 'guard', 'tactician'];

export function getGeneralTrait(name) {
  const s = String(name || '');
  if (!s || s === '무명 수비대장' || s === '침공군 선봉장') return GENERAL_TRAITS.guard;
  // Hand-tuned famous archetype mapping
  const fixed = {
    김윤: 'guard', 최충: 'tactician', 박석: 'volley',
    보오르: 'flank', 수부타: 'flank', 젤메: 'charge',
    포선: 'charge', 완안진: 'charge', 독고령: 'siege',
    악헌: 'guard', 맹공: 'siege', 장호: 'volley',
    '미나모토 류': 'flank', '호조 신': 'guard', '사사키 렌': 'volley',
    잘랄: 'flank', '테무르 멜': 'charge', 이브라힘: 'tactician',
    이고르: 'guard', 올레그: 'charge', 드미트리: 'volley',
    벨리사리: 'tactician', 니케포르: 'siege', 요안니스: 'guard',
    야노시: 'charge', 라슬로: 'flank', 마르코: 'siege',
    리샤르: 'charge', 롤랑: 'flank', 하인리히: 'tactician',
  };
  if (fixed[s]) return GENERAL_TRAITS[fixed[s]];
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return GENERAL_TRAITS[TRAIT_ORDER[h % TRAIT_ORDER.length]];
}

export function hasDoctrine(s, id) {
  return Array.isArray(s?.doctrines) && s.doctrines.includes(id);
}

export function getFactionGimmick(nationId) {
  return FACTION_GIMMICKS[nationId] || FACTION_GIMMICKS[0];
}

export const REGIONAL_SETS = [
  { id: 'liao_korea', name: '한반도·만주', cities: [0, 1, 2, 3, 9, 10], need: 5, bonusTxt: '방어+12% · 계절 군략+3', defBonus: 0.12, seasonTech: 3 },
  { id: 'zhongyuan', name: '중원·강남', cities: [8, 11, 12, 13, 14, 15], need: 5, bonusTxt: '세수+20% · 징병+15%', taxBonus: 0.20, recruitBonus: 0.15 },
  { id: 'east_sea', name: '동해·열도', cities: [16, 17, 18, 19], need: 3, bonusTxt: '사격·일기토+14% · 교역+18%', volleyBonus: 0.14, duelBonus: 0.14, tradeBonus: 0.18 },
  { id: 'silk_road', name: '비단길 패권', cities: [20, 21, 22, 23], need: 3, bonusTxt: '계절 금+260 · 고립 면역', seasonGold: 260, immuneSupply: true },
  { id: 'europe_crown', name: '유럽·로마 왕관', cities: [24, 28, 32, 34, 36, 38], need: 4, bonusTxt: '공격+15% · 계절 명성+4', atkBonus: 0.15, seasonPrestige: 4 },
];

export const GEN_RANKS = [
  { lv: 1, title: '신참', req: 0, atk: 0, def: 0, spirit: 0, gambit: 0, shock: 0 },
  { lv: 2, title: '역전', req: 2, atk: 0.05, def: 0.05, spirit: 0, gambit: 0, shock: 0 },
  { lv: 3, title: '명장', req: 5, atk: 0.10, def: 0.10, spirit: 0.10, gambit: 0.08, shock: 0 },
  { lv: 4, title: '대장군', req: 9, atk: 0.16, def: 0.15, spirit: 0.16, gambit: 0.15, shock: 8 },
  { lv: 5, title: '전설', req: 14, atk: 0.22, def: 0.20, spirit: 0.22, gambit: 0.25, shock: 12 },
];

export function ensureV6State(s) {
  if (!s || typeof s !== 'object') return s;
  if (typeof s.techPts !== 'number') s.techPts = 6;
  if (!Array.isArray(s.doctrines)) s.doctrines = [];
  if (!Array.isArray(s.missions)) s.missions = [];
  if (typeof s.battlesWon !== 'number') s.battlesWon = 0;
  if (typeof s.missionsDone !== 'number') s.missionsDone = 0;
  if (typeof s.missionSeq !== 'number') s.missionSeq = 1;
  if (!s.generalXP || typeof s.generalXP !== 'object') s.generalXP = {};
  if (!Array.isArray(s.completedRegions)) s.completedRegions = [];
  if (typeof s.winStreak !== 'number') s.winStreak = 0;
  if (typeof s.activeCommander !== 'string' || !s.activeCommander) {
    s.activeCommander = NATIONS[s.playerNation || 0]?.generals?.[0] || '';
  }
  if (Array.isArray(s.cities)) {
    for (const c of s.cities) {
      if (typeof c.spec === 'undefined') c.spec = null;
      if (typeof c.governor === 'undefined') c.governor = null;
    }
  }
  if (!s.missions.length && Array.isArray(s.cities) && s.cities.length) {
    refillMissions(s);
  }
  return s;
}

export function getGeneralVet(s, name) {
  const rec = (s?.generalXP && name) ? s.generalXP[name] : null;
  const wins = rec?.wins || 0;
  let cur = GEN_RANKS[0];
  let next = GEN_RANKS[1];
  for (let i = 0; i < GEN_RANKS.length; i++) {
    if (wins >= GEN_RANKS[i].req) {
      cur = GEN_RANKS[i];
      next = GEN_RANKS[i + 1] || null;
    }
  }
  const span = next ? Math.max(1, next.req - cur.req) : 1;
  const pct = next ? Math.min(100, Math.round(((wins - cur.req) / span) * 100)) : 100;
  return {
    wins, kills: rec?.kills || 0, lv: cur.lv, title: cur.title,
    nextWins: next ? next.req : cur.req, pct,
    atkMult: 1 + cur.atk, defMult: 1 - cur.def,
    spiritAdd: cur.spirit, gambitMult: 1 + cur.gambit, shock: cur.shock,
  };
}

export function recordGeneralWin(s, name, kills = 0) {
  ensureV6State(s);
  if (!name || name === '무명 수비대장' || name === '침공군 선봉장') return { leveledUp: false, lv: 1, title: '신참', wins: 0 };
  const prev = getGeneralVet(s, name);
  const rec = s.generalXP[name] || { wins: 0, kills: 0 };
  rec.wins += 1;
  rec.kills += Math.max(0, Math.round(kills));
  s.generalXP[name] = rec;
  const after = getGeneralVet(s, name);
  if (after.lv > prev.lv) {
    pushLog(s, `★ 명장 승급! ${name} → Lv.${after.lv} ${after.title}`);
  }
  return { leveledUp: after.lv > prev.lv, lv: after.lv, title: after.title, wins: after.wins };
}

export function getRegionalProgress(s) {
  const pid = s?.playerNation ?? 0;
  return REGIONAL_SETS.map((rs) => {
    const ownedIds = rs.cities.filter((id) => s?.cities?.[id]?.owner === pid);
    const done = ownedIds.length >= rs.need;
    const missingId = rs.cities.find((id) => s?.cities?.[id]?.owner !== pid);
    return {
      ...rs,
      count: ownedIds.length,
      done,
      missingId: missingId ?? null,
      missingName: missingId != null ? (s?.cities?.[missingId]?.name || '') : '',
    };
  });
}

export function getRegionalBonuses(s) {
  const b = { atkBonus: 0, defBonus: 0, taxBonus: 0, recruitBonus: 0, volleyBonus: 0, duelBonus: 0, tradeBonus: 0, seasonTech: 0, seasonGold: 0, seasonPrestige: 0, immuneSupply: false };
  for (const r of getRegionalProgress(s)) {
    if (!r.done) continue;
    b.atkBonus += r.atkBonus || 0;
    b.defBonus += r.defBonus || 0;
    b.taxBonus += r.taxBonus || 0;
    b.recruitBonus += r.recruitBonus || 0;
    b.volleyBonus += r.volleyBonus || 0;
    b.duelBonus += r.duelBonus || 0;
    b.tradeBonus += r.tradeBonus || 0;
    b.seasonTech += r.seasonTech || 0;
    b.seasonGold += r.seasonGold || 0;
    b.seasonPrestige += r.seasonPrestige || 0;
    if (r.immuneSupply) b.immuneSupply = true;
  }
  return b;
}

export function syncCompletedRegions(s) {
  ensureV6State(s);
  const newly = [];
  for (const r of getRegionalProgress(s)) {
    if (r.done && !s.completedRegions.includes(r.id)) {
      s.completedRegions.push(r.id);
      s.prestige = clamp((s.prestige || 50) + 6);
      s.techPts = (s.techPts || 0) + 8;
      pushLog(s, `★ 권역 제패: [${r.name}] (${r.bonusTxt}) · 명성+6 · 군략+8`);
      newly.push({ id: r.id, name: r.name, bonusTxt: r.bonusTxt });
    }
  }
  return newly;
}

export function getEmpireRankings(s) {
  const list = (s?.nations || [])
    .filter((n) => n.alive)
    .map((n) => {
      const cities = (s.cities || []).filter((c) => c.owner === n.id).length;
      const power = cities * 100 + Math.round((n.troops || 0) / 100);
      return { id: n.id, name: NATIONS[n.id]?.name || '', color: NATIONS[n.id]?.color || '#ccc', cities, troops: n.troops || 0, power, isPlayer: n.id === s.playerNation, isHegemon: false };
    })
    .sort((a, b) => b.power - a.power);
  list.forEach((item, idx) => { item.rank = idx + 1; });
  const rival = list.find((x) => !x.isPlayer);
  if (rival) rival.isHegemon = true;
  return list;
}

export function getHegemonId(s) {
  return getEmpireRankings(s).find((x) => x.isHegemon)?.id ?? null;
}

export function rallyToFrontline(s, targetCityId) {
  if (!s || s.ended || s.battle) return { ok: false, msg: '전투 중 집결 불가' };
  const tgt = s.cities?.[targetCityId];
  if (!tgt || tgt.owner !== s.playerNation) return { ok: false, msg: '아군 거점에서만 집결 가능' };
  const isBorder = (id) => (ADJ[id] || []).some((e) => s.cities[e.to] && s.cities[e.to].owner !== s.playerNation);
  const adjMine = (ADJ[targetCityId] || []).map((e) => s.cities[e.to]).filter((c) => c && c.owner === s.playerNation);
  const rearPool = adjMine.filter((c) => !isBorder(c.id));
  const sources = rearPool.length ? rearPool : adjMine.filter((c) => armyTotal(c.army) > 520);
  if (!sources.length) return { ok: false, msg: '인접 후방/지원 가능 아군 거점이 없습니다.' };

  let movedTotal = 0;
  let count = 0;
  for (const src of sources) {
    const avail = armyTotal(src.army);
    const maxSend = Math.max(0, avail - 200);
    if (maxSend < 60) continue;
    const ratio = Math.min(maxSend / avail, 0.45);
    const sent = {
      inf: Math.round((src.army.inf || 0) * ratio),
      cav: Math.round((src.army.cav || 0) * ratio),
      arc: Math.round((src.army.arc || 0) * ratio),
      siege: Math.round((src.army.siege || 0) * ratio),
    };
    const sum = armyTotal(sent);
    if (sum < 50) continue;
    src.army.inf = Math.max(0, (src.army.inf || 0) - sent.inf);
    src.army.cav = Math.max(0, (src.army.cav || 0) - sent.cav);
    src.army.arc = Math.max(0, (src.army.arc || 0) - sent.arc);
    src.army.siege = Math.max(0, (src.army.siege || 0) - sent.siege);
    tgt.army.inf = (tgt.army.inf || 0) + sent.inf;
    tgt.army.cav = (tgt.army.cav || 0) + sent.cav;
    tgt.army.arc = (tgt.army.arc || 0) + sent.arc;
    tgt.army.siege = (tgt.army.siege || 0) + sent.siege;
    movedTotal += sum;
    count++;
  }
  if (!movedTotal) return { ok: false, msg: '이동 가능한 예비 병력이 부족합니다.' };
  pushLog(s, `전선 집결: ${count}거점 → ${tgt.name} (+${movedTotal.toLocaleString()}명)`);
  return { ok: true, moved: movedTotal, count };
}

export function getOwnedGeneralRoster(s) {
  const pn = NATIONS[s.playerNation || 0];
  const own = (pn?.generals || []).map((name) => ({ name, source: '본국', trait: getGeneralTrait(name) }));
  const rec = (s.recruitedGenerals || []).map((g) => ({
    name: typeof g === 'string' ? g : g.name,
    source: '귀순',
    trait: getGeneralTrait(typeof g === 'string' ? g : g.name),
  }));
  const seen = new Set();
  return [...own, ...rec].filter((g) => {
    if (!g.name || seen.has(g.name)) return false;
    seen.add(g.name);
    return true;
  });
}

export function assignCommander(s, name) {
  ensureV6State(s);
  const roster = getOwnedGeneralRoster(s);
  if (!roster.some((g) => g.name === name)) return { ok: false, msg: '보유한 장수가 아닙니다.' };
  s.activeCommander = name;
  pushLog(s, `사령관 임명: ${name} (${getGeneralTrait(name).label})`);
  return { ok: true, name, trait: getGeneralTrait(name) };
}

export function assignGovernor(s, cityId, name) {
  ensureV6State(s);
  const c = s.cities[cityId];
  if (!c || c.owner !== s.playerNation) return { ok: false, msg: '아군 거점에만 배치 가능' };
  if (!name) { c.governor = null; return { ok: true, cleared: true }; }
  if (!getOwnedGeneralRoster(s).some((g) => g.name === name)) return { ok: false, msg: '보유 장수가 아닙니다.' };
  for (const x of s.cities) if (x.governor === name) x.governor = null;
  c.governor = name;
  pushLog(s, `${c.name} 태수 임명: ${name} (${getGeneralTrait(name).label})`);
  return { ok: true, name, trait: getGeneralTrait(name) };
}

export function setCitySpec(s, cityId, specId) {
  ensureV6State(s);
  const c = s.cities[cityId];
  const sp = CITY_SPECS[specId];
  if (!sp || !c || c.owner !== s.playerNation) return { ok: false, msg: '아군 거점에만 건설 가능' };
  if (c.spec === specId) return { ok: false, msg: '이미 적용된 특화입니다.' };
  if (s.dayAP <= 0) return { ok: false, msg: '행동력 부족' };
  if (s.gold < sp.gold) return { ok: false, msg: `금 ${sp.gold.toLocaleString()} 부족` };
  s.dayAP--;
  s.gold -= sp.gold;
  c.spec = specId;
  if (specId === 'fort') c.maxWall = Math.min(130, c.maxWall + 14), c.wall = Math.min(c.maxWall, c.wall + 14);
  if (specId === 'market') c.econ = Math.min(240, c.econ + 14);
  if (specId === 'barracks') c.army.inf = (c.army.inf || 0) + 180;
  if (specId === 'foundry') c.army.siege = (c.army.siege || 0) + 40;
  pushLog(s, `${c.name} [${sp.label}] 특화 완공!`);
  checkMissions(s);
  return { ok: true, spec: sp };
}

export function unlockDoctrine(s, docId) {
  ensureV6State(s);
  const d = DOCTRINES.find((x) => x.id === docId);
  if (!d) return { ok: false, msg: '교리 없음' };
  if (hasDoctrine(s, docId)) return { ok: false, msg: '이미 연구 완료' };
  if (d.req && !hasDoctrine(s, d.req)) return { ok: false, msg: '선행 교리 필요' };
  if ((s.techPts || 0) < d.tech) return { ok: false, msg: `군략 ${d.tech} 필요 (현재 ${s.techPts || 0})` };
  if (s.gold < d.gold) return { ok: false, msg: `금 ${d.gold.toLocaleString()} 부족` };
  s.techPts -= d.tech;
  s.gold -= d.gold;
  s.doctrines.push(docId);
  pushLog(s, `제국 교리 해금: [${d.name}]`);
  checkMissions(s);
  return { ok: true, doctrine: d };
}

export function canMoveBetweenCities(s, fromId, toId) {
  if (fromId === toId) return false;
  const maxHop = hasDoctrine(s, 'mob_1') ? 2 : 1;
  const q = [{ id: fromId, d: 0 }];
  const seen = new Set([fromId]);
  while (q.length) {
    const cur = q.shift();
    if (cur.d >= maxHop) continue;
    for (const e of (ADJ[cur.id] || [])) {
      const nb = s.cities[e.to];
      if (!nb || nb.owner !== s.playerNation || seen.has(nb.id)) continue;
      if (nb.id === toId) return true;
      seen.add(nb.id);
      q.push({ id: nb.id, d: cur.d + 1 });
    }
  }
  return false;
}

export function getMoveReachableCities(s, fromId) {
  const maxHop = hasDoctrine(s, 'mob_1') ? 2 : 1;
  const out = [];
  const q = [{ id: fromId, d: 0 }];
  const seen = new Set([fromId]);
  while (q.length) {
    const cur = q.shift();
    if (cur.d >= maxHop) continue;
    for (const e of (ADJ[cur.id] || [])) {
      const nb = s.cities[e.to];
      if (!nb || nb.owner !== s.playerNation || seen.has(nb.id)) continue;
      seen.add(nb.id);
      out.push(nb);
      q.push({ id: nb.id, d: cur.d + 1 });
    }
  }
  return out;
}

export function isFlankGovernorNearby(s, city) {
  if (!city || city.owner !== s.playerNation) return false;
  if (city.governor && getGeneralTrait(city.governor).id === 'flank') return true;
  return (ADJ[city.id] || []).some((e) => {
    const nb = s.cities[e.to];
    return nb && nb.owner === s.playerNation && nb.governor && getGeneralTrait(nb.governor).id === 'flank';
  });
}

export function getGovernorCityMap(s) {
  const map = {};
  for (const c of (s.cities || [])) {
    if (c.owner === s.playerNation && c.governor) map[c.governor] = c.name;
  }
  return map;
}

export function getAvailableGambits(s, battle) {
  if (!battle) return [];
  const g = getFactionGimmick(s.playerNation);
  const fireOk = !!(g.freeFire || hasDoctrine(s, 'siege_2') || s.equippedWeapon === 'wp_greekfire' || ['평원', '사막', '성곽'].includes(battle.terrain));
  const rockOk = !!(hasDoctrine(s, 'siege_1') || ['산악', '고딕성'].includes(battle.terrain));
  return [
    { id: 'fire', label: '화공', ok: fireOk && !battle.gambitUsed, desc: '전 레인 화염 14% · 적사기−18' },
    { id: 'rock', label: '낙석', ok: rockOk && !battle.gambitUsed, desc: '적 16% 타격 · 성벽−16' },
    { id: 'rally', label: '독전', ok: !battle.gambitUsed, desc: '사기+24 · 보급+20 · 공격+25%' },
  ];
}

export function getThreatClock(s) {
  if (s.pendingInvasion) {
    return { level: 'high', text: `침공 임박: ${s.pendingInvasion.cityName}` };
  }
  if (s.raidAlert) {
    const left = Math.max(0, s.raidAlert.dueAt - s.t);
    return { level: left <= 1 ? 'high' : 'med', text: `${s.raidAlert.cityName} 반격 ${left}턴` };
  }
  const owned = getOwnedCities(s, s.playerNation).length;
  const pct = Math.min(100, Math.round((owned / 14) * 100));
  if (s.coalitionStage >= 2) return { level: 'high', text: '유라시아 2차 반격 동맹' };
  if (s.coalitionStage === 1) return { level: 'med', text: '반격 동맹 경계 중' };
  if (owned >= 6) return { level: pct >= 80 ? 'med' : 'low', text: `반격 동맹 위기 ${pct}%` };
  return null;
}

export function refillMissions(s) {
  if (!Array.isArray(s.missions)) s.missions = [];
  const activeKinds = new Set(s.missions.map((m) => m.kind));
  const owned = getOwnedCities(s, s.playerNation);
  const targets = getAttackableTargets(s, s.playerNation);
  const specCount = owned.filter((c) => c.spec).length;

  while (s.missions.length < 2) {
    const id = s.missionSeq++;
    if (!activeKinds.has('capture') && targets.length) {
      const tCity = targets[0].city;
      s.missions.push({
        id, kind: 'capture', targetCityId: tCity.id,
        title: `${tCity.name} 점령`, dueAt: s.t + 5,
        gold: 1100, tech: 10, bonusSiege: 60,
      });
      activeKinds.add('capture');
    } else if (!activeKinds.has('spec') && owned.length) {
      s.missions.push({
        id, kind: 'spec', targetCount: specCount + 1,
        title: `거점 특화 ${specCount + 1}곳 완공`, dueAt: s.t + 5,
        gold: 850, tech: 8,
      });
      activeKinds.add('spec');
    } else if (!activeKinds.has('doctrine') && s.doctrines.length < DOCTRINES.length) {
      s.missions.push({
        id, kind: 'doctrine', targetCount: s.doctrines.length + 1,
        title: `제국 교리 ${s.doctrines.length + 1}개 해금`, dueAt: s.t + 6,
        gold: 950, tech: 6, bonusCav: 180,
      });
      activeKinds.add('doctrine');
    } else if (!activeKinds.has('expand')) {
      const goal = owned.length + 2;
      s.missions.push({
        id, kind: 'expand', targetCount: goal,
        title: `영토 ${goal}거점 달성`, dueAt: s.t + 6,
        gold: 1400, tech: 14,
      });
      activeKinds.add('expand');
    } else {
      break;
    }
  }
}

export function checkMissions(s) {
  if (!Array.isArray(s.missions)) return [];
  const completed = [];
  const owned = getOwnedCities(s, s.playerNation);
  const mult = hasDoctrine(s, 'esp_1') ? 1.25 : 1.0;
  const keep = [];

  for (const m of s.missions) {
    if (m.kind === 'capture') {
      const tc = s.cities[m.targetCityId];
      if (!tc || s.nations[tc.owner]?.ally) continue;
    }
    let ok = false;
    if (m.kind === 'capture') ok = s.cities[m.targetCityId]?.owner === s.playerNation;
    else if (m.kind === 'spec') ok = owned.filter((c) => c.spec).length >= m.targetCount;
    else if (m.kind === 'doctrine') ok = (s.doctrines?.length || 0) >= m.targetCount;
    else if (m.kind === 'expand') ok = owned.length >= m.targetCount;

    if (ok) {
      const g = Math.round((m.gold || 800) * mult);
      const tPts = Math.round((m.tech || 8) * mult);
      s.gold += g;
      s.techPts = (s.techPts || 0) + tPts;
      s.missionsDone = (s.missionsDone || 0) + 1;
      const cap = owned.find((c) => c.capital) || owned[0];
      if (cap && m.bonusSiege) cap.army.siege = (cap.army.siege || 0) + m.bonusSiege;
      if (cap && m.bonusCav) cap.army.cav = (cap.army.cav || 0) + m.bonusCav;
      pushLog(s, `임무 달성! [${m.title}] +${g.toLocaleString()}금 · 군략+${tPts}`);
      completed.push({ ...m, gold: g, tech: tPts });
    } else if (s.t <= m.dueAt) {
      keep.push(m);
    } else {
      pushLog(s, `임무 기한 만료: ${m.title}`);
    }
  }
  s.missions = keep;
  refillMissions(s);
  return completed;
}

export function computeCampaignScore(s) {
  const owned = getOwnedCities(s, s.playerNation).length;
  const diffMult = [0.85, 1.0, 1.25, 1.55][s.diffId || 0] || 1;
  const raw = owned * 120
    + (s.battlesWon || 0) * 90
    + (s.doctrines?.length || 0) * 160
    + (s.missionsDone || 0) * 110
    + (s.recruitedGenerals?.length || 0) * 140
    + (s.collectedRelics?.length || 0) * 70
    + Math.max(0, 60 - (s.t || 0)) * 8;
  return Math.round(raw * diffMult);
}

export function recordHallOfFame(s, reason = '패권 달성') {
  const meta = loadMeta();
  const hof = Array.isArray(meta.hallOfFame) ? meta.hallOfFame : [];
  const score = computeCampaignScore(s);
  const entry = {
    nation: NATIONS[s.playerNation]?.name || '제국',
    ruler: s.ruler?.name || '군주',
    diffId: s.diffId || 0,
    cities: getOwnedCities(s, s.playerNation).length,
    era: s.era || 1,
    score,
    reason,
    at: s.t || 0,
  };
  hof.push(entry);
  hof.sort((a, b) => b.score - a.score);
  meta.hallOfFame = hof.slice(0, 6);
  saveMeta(meta);
  return entry;
}

export function applyCitySpecsOnSeason(s) {
  const owned = getOwnedCities(s, s.playerNation);
  const g = getFactionGimmick(s.playerNation);
  const esp2 = hasDoctrine(s, 'esp_2');
  const siege1 = hasDoctrine(s, 'siege_1');
  let bonusGold = 0;
  let bonusTroops = 0;
  for (const c of owned) {
    const govTrait = c.governor ? getGeneralTrait(c.governor) : null;
    if (c.spec === 'fort') c.wall = Math.min(c.maxWall, c.wall + 8);
    if (govTrait?.id === 'guard') c.wall = Math.min(c.maxWall, c.wall + 8);
    if (govTrait?.id === 'flank') {
      c.loyal = clamp(c.loyal + 2);
      c.army.cav = (c.army.cav || 0) + 20;
      bonusTroops += 20;
      for (const e of (ADJ[c.id] || [])) {
        const nb = s.cities[e.to];
        if (nb && nb.owner === s.playerNation) {
          nb.loyal = clamp(nb.loyal + 2);
          nb.army.cav = (nb.army.cav || 0) + 15;
          bonusTroops += 15;
        }
      }
    }
    if (c.spec === 'barracks') {
      const add = Math.round(110 * (govTrait?.id === 'charge' ? 1.15 : 1));
      c.army.inf = (c.army.inf || 0) + Math.round(add * 0.55);
      c.army.cav = (c.army.cav || 0) + Math.round(add * 0.25);
      c.army.arc = (c.army.arc || 0) + Math.round(add * 0.20);
      bonusTroops += add;
    }
    if (govTrait?.id === 'volley') { c.army.arc = (c.army.arc || 0) + 45; bonusTroops += 45; }
    if (c.spec === 'foundry') {
      const add = Math.round(28 * (siege1 ? 1.4 : 1) * (govTrait?.id === 'siege' ? 1.25 : 1));
      c.army.siege = (c.army.siege || 0) + add;
      bonusTroops += add;
    }
    if (c.spec === 'market') {
      bonusGold += Math.round(90 * (esp2 ? 1.5 : 1) * (1 + (g.marketBonus || 0)));
    }
    if (govTrait?.id === 'tactician') bonusGold += 60;
  }
  const techGain = 4 + (g.seasonTech || 0) + Math.min(4, Math.floor(owned.length / 5));
  s.gold += bonusGold;
  s.techPts = (s.techPts || 0) + techGain;
  return { bonusGold, bonusTroops, techGain };
}

export function getCityTaxBonusMult(s, c) {
  const g = getFactionGimmick(s.playerNation);
  const esp2 = hasDoctrine(s, 'esp_2');
  const gov = c.governor ? getGeneralTrait(c.governor) : null;
  let m = 1;
  if (c.spec === 'market') m += 0.38 * (esp2 ? 1.5 : 1) * (1 + (g.marketBonus || 0));
  if (gov?.id === 'tactician') m += 0.22;
  return m;
}
