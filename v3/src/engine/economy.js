// 제국의 혈통 V3.0 — 내정 · 외교 · AI 확장 · 계절 진행 · 5턴 롤백 스냅샷 · 5대 대업 엔진
import { NATIONS } from '../data/world.js';
import { DIFFICULTIES, SEASON_EVENTS, ERA_GOALS } from '../data/events.js';
import { computeWonderBonuses } from '../data/wonders.js';
import { clamp, pushLog, pushChronicle, getOwnedCities, getAttackableTargets, getRulerBonus, grantAchievement, autoSave, pushRollbackSnapshot, unlockGallery } from './state.js';
import { getHeirloomBonus } from './relics.js';
import { tickRelationships, checkNightDramaTrigger } from './relationship.js';
import { startDefenseBattle } from './combat.js';
import { checkSuccessionTrigger, tickHeirs, checkHeirYouthEvent } from './dynasty.js';
import { tickPromises } from './promises.js';
import { sound } from './audio.js';

export function spendDayAP(s, goldCost = 0, foodCost = 0) {
  if (s.ended || s.battle) return { ok: false, msg: '전투 중에는 사용할 수 없습니다.' };
  if (s.dayAP <= 0) return { ok: false, msg: '낮 행동력 소진! 밤의 궁정으로 이동하거나 다음 계절로 넘기세요.' };
  if (s.gold < goldCost) return { ok: false, msg: `금 ${goldCost.toLocaleString()} 부족` };
  if (s.food < foodCost) return { ok: false, msg: `식량 ${foodCost.toLocaleString()} 부족` };
  s.dayAP--; s.gold -= goldCost; s.food -= foodCost;
  return { ok: true };
}

export function getExpectedRecruit(s) {
  const pn = NATIONS[s.playerNation];
  return Math.round(920 * pn.econ.recruit * (1 + getRulerBonus(s).atk * 0.4));
}

export function doRecruit(s) {
  const res = spendDayAP(s, 480, 380); if (!res.ok) return res;
  const add = getExpectedRecruit(s);
  s.nations[s.playerNation].troops += add;
  pushLog(s, `대대적 징병 · 병력 +${add.toLocaleString()}명`);
  sound.sfx('click'); autoSave(s); return { ok: true, add };
}
export function doFarm(s) {
  const res = spendDayAP(s, 300, 0); if (!res.ok) return res;
  const gain = Math.round(1380 * NATIONS[s.playerNation].econ.harvest);
  s.food += gain;
  const c = s.cities[s.selectedCity]; if (c?.owner === s.playerNation) c.farm = Math.min(220, c.farm + 6);
  pushLog(s, `둔전 개간 · 식량 +${gain.toLocaleString()}`); sound.sfx('click'); autoSave(s); return { ok: true };
}
export function doTrade(s) {
  const res = spendDayAP(s, 0, 500); if (!res.ok) return res;
  const gain = Math.round(800 * NATIONS[s.playerNation].econ.tax * (1 + getRulerBonus(s).eco + getHeirloomBonus(s).tax + (s.permanentTaxBonus || 0)));
  s.gold += gain;
  pushLog(s, `유라시아 상단 교역 · 금 +${gain.toLocaleString()}`); sound.sfx('coin'); autoSave(s); return { ok: true };
}
export function computeProgressiveUpkeep(troops, cityCount, nationUpkeep = 1, diffId = 1) {
  const t1 = Math.min(troops, 12000);
  const t2 = Math.min(Math.max(0, troops - 12000), 16000);
  const t3 = Math.max(0, troops - 28000);
  const raw = t1 * 0.06 + t2 * 0.13 + t3 * 0.19;
  const distFactor = Math.min(1.28, 1 + Math.max(0, cityCount - 6) * 0.015);
  const diffMult = diffId === 0 ? 0.50 : 1.0;
  return Math.round(raw * nationUpkeep * distFactor * diffMult);
}

export function doGrandBanquet(s) {
  if (s.ended || s.battle) return { ok: false, msg: '전투 중에는 열 수 없습니다.' };
  const cost = 1800;
  const res = spendDayAP(s, cost, 0); if (!res.ok) return res;
  s.scandalHeat = Math.max(0, s.scandalHeat - 28);
  s.stability = clamp(s.stability + 8);
  s.prestige = clamp(s.prestige + 4);
  s.heroines.filter((h) => h.open && !h.estranged).forEach((h) => {
    h.jealousy = Math.max(0, h.jealousy - 16);
    h.desire = clamp(h.desire + 6);
  });
  pushChronicle(s, 'court', '황실 대연회 거행! 궁정 질투·소문 진정 및 사기 고양.');
  pushLog(s, '황실 대연회(−1,800금) · 질투 −16 · 소문 −28 · 욕망 +6 · 안정 +8');
  sound.sfx('chime'); autoSave(s); return { ok: true };
}

export function doHireMercenaries(s) {
  if (s.ended || s.battle) return { ok: false, msg: '전투 중에는 고용할 수 없습니다.' };
  const res = spendDayAP(s, 2200, 600); if (!res.ok) return res;
  const add = 1900;
  s.nations[s.playerNation].troops += add;
  s.stability = clamp(s.stability - 2);
  pushChronicle(s, 'war', `유라시아 외인 용병단 +${add.toLocaleString()}명 긴급 편성.`);
  pushLog(s, `외인 용병단 편성 · 정예 병력 +${add.toLocaleString()} (안정 −2)`);
  sound.sfx('horn'); autoSave(s); return { ok: true, add };
}

export function doUpgradeWonder(s, cid) {
  const c = s.cities[cid];
  if (!c || c.owner !== s.playerNation || !c.capital) return { ok: false, msg: '아군 수도 불가사의만 증축 가능합니다.' };
  s.wonderLevels = s.wonderLevels || {};
  const curLv = s.wonderLevels[cid] || 1;
  if (curLv >= 3) return { ok: false, msg: '이미 최고 단계(Lv.3)입니다.' };
  const cost = 2400 * (curLv + 1);
  const res = spendDayAP(s, cost, 0); if (!res.ok) return res;
  const nextLv = curLv + 1;
  s.wonderLevels[cid] = nextLv;
  c.econ = Math.min(260, c.econ + 20);
  c.maxWall = Math.min(145, c.maxWall + 12);
  c.wall = Math.min(c.maxWall, c.wall + 16);
  s.prestige = clamp(s.prestige + 6);
  pushChronicle(s, 'era', `${c.name} 불가사의 Lv.${nextLv} 증축 완료! (패시브 효과 대폭 상승)`);
  pushLog(s, `${c.name} 불가사의 Lv.${nextLv} 증축 · 금 −${cost.toLocaleString()} · 경제 +20 · 명성 +6`);
  sound.sfx('bell'); autoSave(s); return { ok: true, level: nextLv };
}

export function doFortify(s, cid) {
  const c = s.cities[cid]; if (!c || c.owner !== s.playerNation) return { ok: false, msg: '아군 거점만 가능' };
  const res = spendDayAP(s, 350, 0); if (!res.ok) return res;
  c.maxWall = Math.min(125, c.maxWall + 6); c.wall = Math.min(c.maxWall, c.wall + 24); c.loyal = clamp(c.loyal + 6);
  pushLog(s, `${c.name} 성곽 보수 · 성벽 ${c.wall}/${c.maxWall}`); sound.sfx('click'); autoSave(s); return { ok: true };
}
export function doEnvoy(s, targetId) {
  const tn = s.nations[targetId]; if (!tn || !tn.alive || targetId === s.playerNation) return { ok: false, msg: '외교 불가' };
  const res = spendDayAP(s, 380, 0); if (!res.ok) return res;
  const delta = Math.round(18 + getRulerBonus(s).allure * 30);
  tn.relation = clamp(tn.relation + delta);
  const h = s.heroines[targetId];
  if (tn.relation >= 60 && !h.open) {
    h.open = true; h.trust = Math.max(h.trust, 38); h.guard = Math.max(20, h.guard - 12);
    unlockGallery(s, 'heroinesMet', h.id);
    pushChronicle(s, 'court', `${NATIONS[targetId].name}의 ${h.name}와 사적 교류 해금!`);
  }
  pushLog(s, `${NATIONS[targetId].name} 사절 파견 · 관계 +${delta} (${tn.relation})`); sound.sfx('coin'); autoSave(s); return { ok: true };
}
export function doAlliance(s, targetId) {
  const tn = s.nations[targetId];
  if (!tn || !tn.alive || tn.ally || tn.relation < 78) return { ok: false, msg: '외교 관계 78+ 필요' };
  const res = spendDayAP(s, 450, 0); if (!res.ok) return res;
  tn.ally = true; s.prestige = clamp(s.prestige + 6);
  pushChronicle(s, 'diplomacy', `${NATIONS[targetId].name}와 동맹 체결.`); sound.sfx('bell'); autoSave(s); return { ok: true };
}
export function doBreakAlliance(s, targetId) {
  const tn = s.nations[targetId]; if (!tn?.ally) return { ok: false };
  tn.ally = false; tn.relation = clamp(tn.relation - 35); s.prestige = clamp(s.prestige - 8);
  pushChronicle(s, 'diplomacy', `${NATIONS[targetId].name} 동맹 파기.`); sound.sfx('scandal'); autoSave(s); return { ok: true };
}
export function doSowDiscord(s, targetId) {
  const tn = s.nations[targetId]; if (!tn || !tn.alive || targetId === s.playerNation) return { ok: false, msg: '첩보 불가' };
  const res = spendDayAP(s, 420, 0); if (!res.ok) return res;
  const cut = Math.round(Math.min(tn.troops * 0.14, 480));
  tn.troops = Math.max(400, tn.troops - cut);
  tn.relation = clamp(tn.relation - 10);
  const h = s.heroines[targetId];
  if (h && !h.open) { h.guard = clamp(h.guard - 10); }
  pushChronicle(s, 'diplomacy', `첩보 공작! ${NATIONS[targetId].name} 내부 이간질 성공 (적 병력 −${cut}).`);
  pushLog(s, `${NATIONS[targetId].name} 내부 분열 공작 성공 · 적 병력 −${cut}, 상대 경계 약화!`);
  sound.sfx('scandal'); autoSave(s);
  return { ok: true, cut };
}
export function doTruce(s, targetId) {
  const tn = s.nations[targetId]; if (!tn || !tn.alive || targetId === s.playerNation) return { ok: false, msg: '정전 불가' };
  if (tn.truceUntil > s.t) return { ok: false, msg: '이미 정전 협정 중입니다.' };
  const res = spendDayAP(s, 520, 0); if (!res.ok) return res;
  tn.truceUntil = s.t + 4; tn.relation = clamp(tn.relation + 12);
  pushChronicle(s, 'diplomacy', `${NATIONS[targetId].name}와 4계절 정전 협정 체결.`);
  pushLog(s, `${NATIONS[targetId].name}와 4계절 정전 체결! 한쪽 전선에 집중하십시오.`);
  sound.sfx('chime'); autoSave(s);
  return { ok: true };
}
export function revealWestFrontier(s) {
  if (!s.revealedRegions.includes('west')) {
    s.revealedRegions.push('west');
    grantAchievement(s, 'ACH_REACH_WEST');
    pushLog(s, '서방 정찰대 귀환! 러시아 · 비잔티움 · 유럽 대륙이 지도 위에 열렸다!');
    sound.sfx('bell'); autoSave(s);
  }
}
export function resolveRaidDefense(s, mode) {
  const ra = s.raidAlert;
  if (!ra) return { ok: false, msg: '현재 반격 예고가 없습니다.' };
  if (mode === 'fortify') {
    const res = spendDayAP(s, 0, 320); if (!res.ok) return res;
    const c = s.cities[ra.cityId];
    if (c) { c.wall = Math.min(c.maxWall, c.wall + 14); c.loyal = clamp(c.loyal + 6); }
    s.raidAlert = null;
    pushChronicle(s, 'war', `${ra.cityName} 방어 배치 완료! 적 반격 무력화.`);
    pushLog(s, `${ra.cityName} 수비 강화 · 반격 경보 해제!`);
    sound.sfx('seal'); autoSave(s); return { ok: true };
  }
  if (mode === 'truce') {
    const r = doTruce(s, ra.attackerId);
    if (r.ok) { s.raidAlert = null; autoSave(s); }
    return r;
  }
  if (mode === 'intel') {
    const res = spendDayAP(s, 280, 0); if (!res.ok) return res;
    const h = s.heroines[ra.attackerId];
    if (h && !h.open) { h.guard = clamp(h.guard - 12); }
    s.raidAlert = null;
    pushChronicle(s, 'diplomacy', `첩보 공작으로 ${ra.cityName} 기습 계획 무력화.`);
    pushLog(s, `인물 첩보 성공! ${ra.cityName} 반격 경보 취소.`);
    sound.sfx('silk'); autoSave(s); return { ok: true };
  }
  return { ok: false, msg: '알 수 없는 방어 선택입니다.' };
}

export function setTax(s, level) { if ([0, 1, 2].includes(level)) { s.tax = level; autoSave(s); } }
export function pacifyCity(s, cid, mode) {
  const c = s.cities[cid]; if (!c || c.owner !== s.playerNation) return { ok: false };
  const cost = mode === 2 ? 320 : 0;
  const res = spendDayAP(s, cost, 0); if (!res.ok) return res;
  if (mode === 1) {
    // 반복 수탈 시 안정도 하락 가중!
    s.gold += 520; c.loyal = clamp(c.loyal - 18); c.revolt = clamp(c.revolt + 24);
    s.stability = clamp(s.stability - 4);
    s.heroines[c.origin].guard = clamp(s.heroines[c.origin].guard + 12);
    if (c.revolt >= 70 && c.revoltDue == null) c.revoltDue = s.t + 2;
  } else {
    c.loyal = clamp(c.loyal + 22); c.revolt = 0; c.revoltDue = null; c.occupied = false; c.taxHalted = false;
    s.heroines[c.origin].trust = clamp(s.heroines[c.origin].trust + 8);
  }
  sound.sfx('click'); autoSave(s); return { ok: true };
}

export function applySeasonEventChoice(s, eid, choice) {
  if (choice === 'perfume') { if (s.gold < 300) return { ok: false, msg: '금 300 필요' }; s.gold -= 300; s.heroines.filter((h) => h.open).forEach((h) => { h.desire = clamp(h.desire + 8); }); s.prestige = clamp(s.prestige + 4); }
  else if (choice === 'arms') { s.nations[s.playerNation].troops += 750; s.stability = clamp(s.stability - 4); }
  else if (choice === 'tax') { s.gold += 620; }
  else if (choice === 'banquet') { if (s.food < 420) return { ok: false, msg: '식량 420 필요' }; s.food -= 420; s.stability = clamp(s.stability + 10); s.heroines.filter((h) => h.open).forEach((h) => { h.desire = clamp(h.desire + 10); h.jealousy = clamp(h.jealousy - 8); }); }
  else if (choice === 'store') { s.food += 1200; }
  s.modal = null; autoSave(s); return { ok: true };
}

function tickAI(s, diff) {
  const playerCities = getOwnedCities(s, s.playerNation);
  const pCount = playerCities.length;
  const pTroops = Math.max(1, s.nations[s.playerNation].troops);

  // 거점 규모 연동 「유라시아 반격 동맹(Coalition)」 발동 (12 / 22 / 30거점, 표준 이상)
  if (s.diffId >= 1) {
    const targetStage = pCount >= 30 ? 3 : pCount >= 22 ? 2 : pCount >= 12 ? 1 : 0;
    if (targetStage > (s.coalitionStage || 0)) {
      s.coalitionStage = targetStage;
      const rally = 700 + targetStage * 450 + diff.id * 280;
      const joined = [];
      for (const n of s.nations) {
        if (!n.alive || n.id === s.playerNation || n.ally || n.truceUntil > s.t) continue;
        n.relation = clamp(n.relation - 18);
        n.troops += rally;
        n.gold += 800 * targetStage;
        joined.push(NATIONS[n.id].name);
      }
      if (joined.length) {
        pushChronicle(s, 'war', `유라시아 제${targetStage}차 반격 동맹 결성! (${joined.slice(0, 4).join(', ')} 등 병력 증강!)`);
        pushLog(s, `⚔ 제${targetStage}차 반격 동맹 결성! 살아남은 제국들이 병력 +${rally.toLocaleString()}씩 집결!`);
      }
    }
  }

  for (const n of s.nations) {
    if (!n.alive || n.id === s.playerNation) continue;
    const owned = getOwnedCities(s, n.id);
    if (!owned.length) { n.alive = false; continue; }
    const prof = NATIONS[n.id];
    const aiCap = owned.length * (diff.aiCap || 1800);
    n.gold = Math.max(0, n.gold + Math.round(owned.reduce((a, c) => a + c.econ, 0) * (1.5 + diff.id * 0.25) * prof.econ.tax) - Math.round(n.troops * 0.035));
    n.food = Math.max(0, n.food + Math.round(owned.reduce((a, c) => a + c.farm, 0) * 2.4 * prof.econ.harvest) - Math.round(n.troops * 0.07));
    if (n.gold >= 400 && n.food >= 300 && n.troops < aiCap) {
      n.troops += Math.round((360 + diff.id * 160) * prof.econ.recruit * diff.def); n.gold -= 280; n.food -= 180;
    }
    if (s.t >= 5 && s.t % 6 === n.id % 6 && Math.random() < 0.28) {
      const targets = getAttackableTargets(s, n.id).filter((x) => x.city.owner !== s.playerNation);
      if (targets.length && n.troops > 2400) {
        const tgt = targets[Math.floor(Math.random() * targets.length)].city;
        const foe = s.nations[tgt.owner];
        if (n.troops > foe.troops * 1.12) {
          tgt.owner = n.id; n.troops = Math.round(n.troops * 0.85); foe.troops = Math.max(400, Math.round(foe.troops * 0.74));
          if (!getOwnedCities(s, foe.id).length) foe.alive = false;
          pushLog(s, `유라시아 소식: ${prof.name}, ${tgt.name} 점령!`);
        }
      }
    }
    // 표준 이상: 플레이어 인접 영토 직접 역공(수성전 모달 발생!)
    if (s.diffId >= 1 && !s.pendingInvasion && !n.ally && n.truceUntil <= s.t && s.t >= (s.nextInvasionAllowed || 6)) {
      const borderTargets = getAttackableTargets(s, n.id).filter((x) => x.city.owner === s.playerNation);
      const minRatio = s.coalitionStage >= 1 ? 0.48 : 0.62;
      if (borderTargets.length && n.troops >= pTroops * minRatio && Math.random() < (diff.aiAggro || 0.25)) {
        const tgt = borderTargets[0].city;
        s.pendingInvasion = { cityId: tgt.id, cityName: tgt.name, attackerId: n.id, enemyTroops: Math.max(1200, Math.round(n.troops * 0.78)) };
        s.nextInvasionAllowed = s.t + Math.max(5, 8 - diff.id);
        pushChronicle(s, 'war', `긴급! ${prof.name} 대군이 ${tgt.name} 수성전으로 진격 개시!`);
        pushLog(s, `⚔ 긴급 방어전! ${prof.name}군이 ${tgt.name}을(를) 향해 진군했습니다!`);
      }
    }
    // 약소 인접국 조공 제안 또는 대팽창 견제 반응
    if (pCount >= 8 && !n.ally && n.truceUntil <= s.t && s.t % 5 === n.id % 5) {
      if (n.troops < pTroops * 0.42 && n.gold >= 420 && Math.random() < 0.30) {
        n.gold -= 340; s.gold += 340; n.relation = clamp(n.relation + 8);
        pushLog(s, `${prof.name} 사절이 화친 조공(금 +340)을 바쳐 왔습니다.`);
      } else if (pCount >= 12 && n.relation < 55 && Math.random() < 0.35) {
        n.relation = clamp(n.relation - 10);
        pushLog(s, `첩보: ${prof.name}, ${NATIONS[s.playerNation].name}의 패권 확장을 경계 중!`);
      }
    }
  }
}

export function resolveIncomingSiege(s, choice) {
  const inv = s.pendingInvasion || (s.modal?.type === 'incoming_siege' ? s.modal.data : null);
  s.pendingInvasion = null;
  if (!inv) { s.modal = null; return { ok: false }; }
  if (choice === 'fight') {
    const r = startDefenseBattle(s, inv.cityId, inv.attackerId, inv.enemyTroops);
    if (r.ok) { s.modal = null; autoSave(s); return { ok: true, fought: true }; }
  }
  if (choice === 'bribe') {
    if (s.gold >= 1400) {
      s.gold -= 1400;
      s.nations[inv.attackerId].truceUntil = s.t + 3;
      s.modal = null;
      pushLog(s, `${inv.cityName} 포위군에게 화친금 −1,400 지급 · 3계절 휴전!`);
      sound.sfx('coin'); autoSave(s); return { ok: true, bribed: true };
    }
  }
  // 퇴각/무대응 포기 또는 자금 부족 시 피해·거점 상실 위험
  const city = s.cities[inv.cityId];
  const loss = Math.min(s.nations[s.playerNation].troops - 300, Math.round(inv.enemyTroops * 0.28));
  if (loss > 0) s.nations[s.playerNation].troops -= loss;
  if (city && getOwnedCities(s, s.playerNation).length > 1) {
    city.owner = inv.attackerId;
    city.revolt = 20; city.loyal = 64;
    s.nations[inv.attackerId].alive = true;
    pushChronicle(s, 'war', `방어 실패! ${city.name}이(가) ${NATIONS[inv.attackerId].name}에 함락됨!`);
    pushLog(s, `${city.name} 상실 · 병력 −${loss.toLocaleString()}`);
  } else {
    pushLog(s, `수도 사수 혈투 · 병력 −${loss.toLocaleString()}`);
  }
  s.modal = null; sound.sfx('lose'); autoSave(s); return { ok: true, lost: true };
}

export function checkEraGoals(s) {
  const owned = getOwnedCities(s, s.playerNation).length;
  const lovers = s.heroines.filter((h) => h.married || h.lover).length;
  const wins = [];
  if (!s.awards.includes(0) && owned >= 22) {
    s.awards.push(0); grantAchievement(s, 'ACH_CONQUEROR'); wins.push(ERA_GOALS[0]);
    if (!s.coronationShown) {
      s.coronationShown = true;
      s.modal = { type: 'coronation', owned };
      sound.sfx('bell');
      return;
    }
  }
  if (s.gold >= 18000 && s.food >= 14000 && s.stability >= 85) { s.goldenStreak++; if (!s.awards.includes(1) && s.goldenStreak >= 4) { s.awards.push(1); wins.push(ERA_GOALS[1]); } }
  else s.goldenStreak = 0;
  if (!s.awards.includes(2) && lovers >= 5) { s.awards.push(2); grantAchievement(s, 'ACH_FIVE_LOVERS'); wins.push(ERA_GOALS[2]); }
  if (!s.awards.includes(3) && s.era >= 3) { s.awards.push(3); wins.push(ERA_GOALS[3]); }
  if (!s.awards.includes(4) && s.collectedRelics.length >= 10) { s.awards.push(4); wins.push(ERA_GOALS[4]); }
  if (wins.length) { s.modal = { type: 'victory', goals: wins }; sound.sfx('win'); }
  if (owned === 0) { s.ended = true; s.endReason = '모든 거점을 상실했습니다.'; s.modal = { type: 'defeat' }; sound.sfx('lose'); }
}

export function nextSeason(s, { limitRecruits = false } = {}) {
  if (s.battle || s.ended) return { ok: false };
  pushRollbackSnapshot(s);
  const pn = NATIONS[s.playerNation], diff = DIFFICULTIES[s.diffId] || DIFFICULTIES[1];
  const rBonus = getRulerBonus(s), hl = getHeirloomBonus(s), wb = computeWonderBonuses(s);
  const owned = getOwnedCities(s, s.playerNation);
  const taxMult = [0.78, 1.0, 1.28][s.tax];
  const loyalAvg = owned.reduce((a, c) => a + c.loyal, 0) / Math.max(1, owned.length);
  const empireMult = owned.length <= 6 ? 1.0 : Math.max(0.72, 1 - (owned.length - 6) * 0.012);
  const revenue = Math.round(owned.filter((c) => !c.taxHalted).reduce((a, c) => a + c.econ, 0) * 1.42 * empireMult * pn.econ.tax * taxMult * diff.econ * (1 + rBonus.eco + hl.tax + wb.tax + (s.permanentTaxBonus || 0)) * (0.7 + loyalAvg / 320));
  const harvest = Math.round(owned.reduce((a, c) => a + c.farm, 0) * 2.85 * empireMult * pn.econ.harvest * diff.econ * (1 + wb.food));
  const upkeep = computeProgressiveUpkeep(s.nations[s.playerNation].troops, owned.length, pn.econ.upkeep, s.diffId);
  let recruits = Math.round(owned.length * 46 * pn.econ.recruit * (1 + wb.recruit));

  const isWinter = s.t % 4 === 3;
  const winterPenalty = (isWinter && !wb.winterSafe) ? Math.round(owned.filter((c) => c.terrain === '설원').length * 60) : 0;
  // The governor can decline new levies. Never remove existing soldiers or create resources.
  if (limitRecruits) {
    const projected = s.nations[s.playerNation].troops + recruits;
    if (computeProgressiveUpkeep(projected, owned.length, pn.econ.upkeep, s.diffId) > revenue ||
        Math.round(projected * 0.11) + winterPenalty > harvest) recruits = 0;
  }
  s.gold = Math.max(0, s.gold + revenue - upkeep);
  s.food = Math.max(0, s.food + harvest - Math.round(s.nations[s.playerNation].troops * 0.11) - winterPenalty);
  s.nations[s.playerNation].troops += recruits;
  s.lastLedger = { revenue, harvest, upkeep, recruits, winterPenalty };

    // 반란 예고·해소·상실 처리 (초보 난이도는 쾌적하게 완화, 표준 이상은 실제 위무 압박!)
  for (const c of [...owned]) {
    c.wall = Math.min(c.maxWall, c.wall + 4);
    const occDrift = (s.diffId >= 1 && c.occupied && s.tax > 0) ? 7 : 0;
    const baseLoyalDelta = s.tax === 0 ? 6 : s.tax === 2 ? -6 : (s.diffId === 0 ? 2 : (c.occupied ? -2 : 1));
    c.loyal = clamp(c.loyal + baseLoyalDelta);
    c.revolt = (c.loyal < (s.diffId === 0 ? 35 : 48)) ? clamp(c.revolt + (s.diffId === 0 ? 6 : 10) + occDrift) : clamp(c.revolt - (s.tax === 0 ? 10 : 7));
    if (c.revolt >= 70 && c.revoltDue == null) {
      c.revoltDue = s.t + 2;
      pushLog(s, `⚠ 반란 위험: ${c.name}! 2계절 내 위무·저세율 필요.`);
    } else if (c.revolt < 58 && c.revoltDue != null) {
      c.revoltDue = null;
    } else if (c.revolt >= 70 && c.revoltDue != null && s.t >= c.revoltDue && owned.length > 1) {
      const targetOwner = c.origin !== s.playerNation ? c.origin : s.playerNation;
      if (targetOwner !== s.playerNation) {
        c.owner = targetOwner; c.revolt = 20; c.revoltDue = null; c.loyal = 62;
        s.nations[targetOwner].alive = true;
        pushChronicle(s, 'war', `반란 폭발! ${c.name}이(가) ${NATIONS[targetOwner].name}로 이탈.`);
        pushLog(s, `반란 폭발! ${c.name} 상실!`);
      }
    }
    if (c.taxHalted && !s.raidAlert) c.taxHalted = false;
  }

  // 반격 경보 판정 (다음 계절 낮 AP 2를 온전히 준 뒤 판정! 무경고 상실 0건!)
  if (s.raidAlert && s.t >= s.raidAlert.dueAt) {
    const ra = s.raidAlert;
    const rc = s.cities[ra.cityId];
    if (!rc || rc.owner !== s.playerNation || s.nations[ra.attackerId]?.ally || s.nations[ra.attackerId]?.truceUntil > s.t) {
      s.raidAlert = null;
    } else if (ra.stage === 0) {
      ra.stage = 1; ra.dueAt = s.t + 1; rc.taxHalted = true;
      pushLog(s, `⚠ 무대응 1차: ${rc.name} 세수 정지! 다음 계절 내 미대응 시 탈환전 발동.`);
    } else {
      rc.taxHalted = false; s.raidAlert = null;
      const att = s.nations[ra.attackerId];
      const loss = Math.min(s.nations[s.playerNation].troops - 300, Math.round(att.troops * 0.25));
      if (loss > 0) s.nations[s.playerNation].troops -= loss;
      pushChronicle(s, 'war', `${rc.name} 반격전 발발 · 방어 병력 −${loss}!`);
      pushLog(s, `${rc.name} 탈환전 방어 완료(병력 −${loss})!`);
    }
  } else if (!s.raidAlert && s.diffId >= 1 && owned.length >= 8 && s.t >= (s.nextRaidAllowed || 0)) {
    const foes = getOwnedCities(s, s.playerNation).flatMap((c) => c.origin !== s.playerNation ? [c] : []);
    const threat = s.nations.find((n) => n.id !== s.playerNation && n.alive && !n.ally && n.truceUntil <= s.t && foes.some((f) => f.origin === n.id));
    if (threat) {
      const tc = foes.find((f) => f.origin === threat.id);
      s.raidAlert = { cityId: tc.id, cityName: tc.name, attackerId: threat.id, stage: 0, issuedAt: s.t, dueAt: s.t + 2, reason: `${NATIONS[threat.id].name}의 반격 예고!` };
      s.nextRaidAllowed = s.t + 4;
      pushLog(s, `⚠ 반격 예고: ${NATIONS[threat.id].name}이(가) ${tc.name} 공격을 예고했다!`);
    }
  }

  s.t++; s.dayAP = 2; s.nightAP = 1; s.ruler.age += 0.25;
  if (s.ruler.age >= 50) s.ruler.scarred = true;
  s.stability = clamp(s.stability + (s.tax === 2 ? -2 : s.tax === 0 ? 3 : 1));
  tickPromises(s); tickRelationships(s); tickHeirs(s); tickAI(s, diff);
  pushLog(s, `새 계절 · 세수 +${revenue.toLocaleString()}, 수확 +${harvest.toLocaleString()}, 유지비 −${upkeep.toLocaleString()}, 충원 +${recruits}`);
  sound.sfx('season');

  const succ = checkSuccessionTrigger(s);
  if (succ) { s.modal = { type: 'throne', data: succ }; sound.sfx('scandal'); }
  else if (s.pendingInvasion) {
    s.modal = { type: 'incoming_siege', data: s.pendingInvasion };
    s.pendingInvasion = null;
    sound.sfx('horn');
  } else {
    const youth = checkHeirYouthEvent(s);
    if (youth) { s.modal = { type: 'heir_youth', data: youth }; sound.sfx('chime'); }
    else {
      const drama = checkNightDramaTrigger(s);
      if (drama) { s.modal = { type: 'scandal', data: drama }; sound.sfx('scandal'); }
      else {
        checkEraGoals(s);
        if (!s.modal && s.t % 4 === 0) s.modal = { type: 'event', eventId: SEASON_EVENTS[(s.t / 4) % SEASON_EVENTS.length].id };
      }
    }
  }
  autoSave(s); return { ok: true };
}
