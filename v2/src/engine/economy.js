// 제국의 혈통 V2 — 내정 · 외교 · 정복 통치 · AI 세력 턴 엔진
import { NATIONS } from '../data/world.js';
import { DIFFICULTIES, SEASON_EVENTS, ERA_GOALS } from '../data/events.js';
import { clamp, pushLog, pushChronicle, getOwnedCities, getAttackableTargets, getRulerBonus, autoSave, unlockGallery } from './state.js';
import { tickRelationships, checkNightDramaTrigger } from './relationship.js';
import { checkSuccessionTrigger, tickHeirs } from './dynasty.js';
import { sound } from './audio.js';

export function spendDayAP(s, goldCost = 0, foodCost = 0) {
  if (s.ended || s.battle) return { ok: false, msg: '전투 중에는 사용할 수 없습니다.' };
  if (s.dayAP <= 0) return { ok: false, msg: '낮 행동력을 모두 썼습니다. 밤의 밀회를 즐기거나 다음 계절로 넘기세요.' };
  if (s.gold < goldCost) return { ok: false, msg: `국고가 부족합니다. (필요: 금 ${goldCost.toLocaleString()})` };
  if (s.food < foodCost) return { ok: false, msg: `식량이 부족합니다. (필요: 식량 ${foodCost.toLocaleString()})` };
  s.dayAP--;
  s.gold -= goldCost;
  s.food -= foodCost;
  return { ok: true };
}

export function doRecruit(s) {
  const res = spendDayAP(s, 480, 380);
  if (!res.ok) return res;
  const pn = NATIONS[s.playerNation];
  const bonus = getRulerBonus(s);
  const amount = Math.round(900 * pn.econ.recruit * (1 + bonus.atk * 0.4));
  s.nations[s.playerNation].troops += amount;
  pushLog(s, `대대적 징병으로 병력 +${amount.toLocaleString()}명을 모았다.`);
  sound.sfx('click');
  return { ok: true, amount };
}

export function doFarm(s) {
  const res = spendDayAP(s, 300, 0);
  if (!res.ok) return res;
  const pn = NATIONS[s.playerNation];
  const gain = Math.round(1350 * pn.econ.harvest);
  s.food += gain;
  const c = s.cities[s.selectedCity];
  if (c && c.owner === s.playerNation) c.farm = Math.min(200, c.farm + 6);
  pushLog(s, `둔전 개간 완료 · 식량 +${gain.toLocaleString()}`);
  sound.sfx('click');
  return { ok: true, gain };
}

export function doTrade(s) {
  const res = spendDayAP(s, 0, 500);
  if (!res.ok) return res;
  const pn = NATIONS[s.playerNation];
  const bonus = getRulerBonus(s);
  const gain = Math.round(780 * pn.econ.tax * (1 + bonus.eco));
  s.gold += gain;
  pushLog(s, `상단 교역 성사 · 금 +${gain.toLocaleString()}`);
  sound.sfx('click');
  return { ok: true, gain };
}

export function doFortify(s, cityId) {
  const c = s.cities[cityId];
  if (!c || c.owner !== s.playerNation) return { ok: false, msg: '아군 거점만 보수할 수 있습니다.' };
  const res = spendDayAP(s, 350, 0);
  if (!res.ok) return res;
  c.maxWall = Math.min(120, c.maxWall + 6);
  c.wall = Math.min(c.maxWall, c.wall + 24);
  c.loyal = clamp(c.loyal + 6);
  pushLog(s, `${c.name} 성곽 보수 · 성벽 ${c.wall}/${c.maxWall}, 민심 +6`);
  sound.sfx('click');
  return { ok: true };
}

export function doEnvoy(s, targetNationId) {
  const tn = s.nations[targetNationId];
  if (!tn || !tn.alive || targetNationId === s.playerNation) return { ok: false, msg: '유효하지 않은 세력입니다.' };
  const res = spendDayAP(s, 380, 0);
  if (!res.ok) return res;
  const bonus = getRulerBonus(s);
  const delta = Math.round(18 + bonus.allure * 30);
  tn.relation = clamp(tn.relation + delta);
  const h = s.heroines[targetNationId];
  if (tn.relation >= 60 && !h.open) {
    h.open = true;
    h.trust = Math.max(h.trust, 36);
    h.guard = Math.max(20, h.guard - 12);
    unlockGallery(s, 'heroinesMet', h.id);
    pushChronicle(s, 'court', `${NATIONS[targetNationId].name}의 ${h.name}와 사적 교류의 문이 열렸다.`);
    pushLog(s, `외교 돌파! ${NATIONS[targetNationId].name} 관계 +${delta} → ${h.name}와의 접견이 해금되었다.`);
  } else {
    pushLog(s, `${NATIONS[targetNationId].name}에 사절과 예물을 보냈다. 관계 +${delta} (${tn.relation})`);
  }
  sound.sfx('click');
  return { ok: true };
}

export function doAlliance(s, targetNationId) {
  const tn = s.nations[targetNationId];
  if (!tn || !tn.alive || targetNationId === s.playerNation) return { ok: false, msg: '유효하지 않은 세력입니다.' };
  if (tn.ally) return { ok: false, msg: '이미 동맹국입니다.' };
  if (tn.relation < 78) return { ok: false, msg: '동맹에는 외교 관계 78 이상이 필요합니다.' };
  const res = spendDayAP(s, 450, 0);
  if (!res.ok) return res;
  tn.ally = true;
  s.prestige = clamp(s.prestige + 6);
  pushChronicle(s, 'diplomacy', `${NATIONS[targetNationId].name}와 피의 동맹을 체결했다.`);
  pushLog(s, `${NATIONS[targetNationId].name}와 동맹 체결! 국경이 안정됩니다.`);
  sound.sfx('bell');
  return { ok: true };
}

export function doBreakAlliance(s, targetNationId) {
  const tn = s.nations[targetNationId];
  if (!tn || !tn.ally) return { ok: false, msg: '동맹국이 아닙니다.' };
  tn.ally = false;
  tn.relation = clamp(tn.relation - 35);
  s.prestige = clamp(s.prestige - 8);
  const h = s.heroines[targetNationId];
  if (h) { h.guard = clamp(h.guard + 22); h.trust = clamp(h.trust - 16); }
  pushChronicle(s, 'diplomacy', `${NATIONS[targetNationId].name}와의 동맹을 파기했다.`);
  pushLog(s, `${NATIONS[targetNationId].name}와의 동맹을 깨뜨렸다! 명성 -8, 경계 급상승.`);
  sound.sfx('scandal');
  return { ok: true };
}

export function setTax(s, level) {
  if (![0, 1, 2].includes(level)) return;
  s.tax = level;
  pushLog(s, `세율을 [${['감세 (민심↑)', '표준', '증세 (세수↑·민심↓)'][level]}](으)로 조정했다.`);
}

export function pacifyCity(s, cityId, mode) {
  const c = s.cities[cityId];
  if (!c || c.owner !== s.playerNation) return { ok: false, msg: '아군 거점이 아닙니다.' };
  const cost = mode === 2 ? 320 : 0;
  const res = spendDayAP(s, cost, 0);
  if (!res.ok) return res;
  if (mode === 1) {
    // 군정 수탈
    s.gold += 520;
    c.loyal = clamp(c.loyal - 16);
    c.revolt = clamp(c.revolt + 20);
    c.rule = 1;
    s.heroines[c.origin].guard = clamp(s.heroines[c.origin].guard + 12);
    pushLog(s, `${c.name} 군정 수탈 · 금 +520, 민심 -16, 반란 위험 상승.`);
  } else {
    // 민심 위무
    c.loyal = clamp(c.loyal + 22);
    c.revolt = clamp(c.revolt - 24);
    c.occupied = false;
    c.rule = 3;
    s.heroines[c.origin].guard = clamp(s.heroines[c.origin].guard - 8);
    s.heroines[c.origin].trust = clamp(s.heroines[c.origin].trust + 8);
    pushLog(s, `${c.name} 민심 위무 · 민심 +22, 반란 위험 감소.`);
  }
  sound.sfx('click');
  return { ok: true };
}

export function applySeasonEventChoice(s, eventId, choiceKey) {
  const ev = SEASON_EVENTS.find((x) => x.id === eventId);
  if (!ev) return;
  if (choiceKey === 'perfume') {
    if (s.gold < 300) return { ok: false, msg: '금 300이 필요합니다.' };
    s.gold -= 300;
    s.heroines.filter((h) => h.open).forEach((h) => { h.desire = clamp(h.desire + 8); });
    s.prestige = clamp(s.prestige + 4);
    pushLog(s, '희귀한 향유와 보화로 궁중의 욕망이 뜨거워졌다.');
  } else if (choiceKey === 'arms') {
    s.nations[s.playerNation].troops += 650;
    s.stability = clamp(s.stability - 4);
    pushLog(s, '병기 징발 · 병력 +650, 안정 -4.');
  } else if (choiceKey === 'tax') {
    s.gold += 550;
    pushLog(s, '통행세 징수 · 금 +550.');
  } else if (choiceKey === 'banquet') {
    if (s.food < 400) return { ok: false, msg: '식량 400이 필요합니다.' };
    s.food -= 400;
    s.stability = clamp(s.stability + 10);
    s.heroines.filter((h) => h.open).forEach((h) => { h.desire = clamp(h.desire + 10); h.jealousy = clamp(h.jealousy - 8); });
    pushLog(s, '달빛 야연이 궁중을 감쌌다. 안정 +10, 열린 인연 욕망 +10.');
  } else if (choiceKey === 'store') {
    s.food += 1100;
    pushLog(s, '군량 비축 · 식량 +1,100.');
  } else if (choiceKey === 'purge') {
    s.stability = clamp(s.stability + 6);
    s.prestige = clamp(s.prestige + 5);
    s.nations[s.playerNation].troops = Math.max(500, s.nations[s.playerNation].troops - 250);
    pushLog(s, '내통한 성주를 숙청했다. 안정 +6, 명성 +5.');
  } else if (choiceKey === 'counter') {
    if (s.gold < 250) return { ok: false, msg: '금 250이 필요합니다.' };
    s.gold -= 250;
    const foes = s.nations.filter((n) => n.alive && n.id !== s.playerNation && !n.ally).sort((a, b) => a.troops - b.troops);
    if (foes[0]) foes[0].troops = Math.max(600, foes[0].troops - 450);
    s.prestige = clamp(s.prestige + 6);
    pushLog(s, `역첩보 성공! ${foes[0] ? NATIONS[foes[0].id].name : '적국'} 병력 -450.`);
  }
  s.modal = null;
  autoSave(s);
  return { ok: true };
}

function tickAI(s, diff) {
  for (const n of s.nations) {
    if (!n.alive || n.id === s.playerNation) continue;
    const owned = getOwnedCities(s, n.id);
    if (!owned.length) { n.alive = false; continue; }
    const prof = NATIONS[n.id];
    const income = Math.round(owned.reduce((a, c) => a + c.econ, 0) * 1.4 * prof.econ.tax);
    const harvest = Math.round(owned.reduce((a, c) => a + c.farm, 0) * 2.2 * prof.econ.harvest);
    n.gold = Math.max(0, n.gold + income - Math.round(n.troops * 0.04));
    n.food = Math.max(0, n.food + harvest - Math.round(n.troops * 0.08));
    if (n.gold >= 450 && n.food >= 350 && n.troops < owned.length * 1600 * diff.def) {
      const add = Math.round(320 * prof.econ.recruit * diff.def);
      n.troops += add;
      n.gold -= 300;
      n.food -= 200;
    }
    // 가벼운 국경 압박 이벤트 (25% 이하 확률, 비인접 제외)
    if (s.t >= 4 && s.t % 5 === n.id % 5 && Math.random() < 0.28) {
      const targets = getAttackableTargets(s, n.id).filter((x) => x.city.owner !== s.playerNation);
      if (targets.length && n.troops > 2600) {
        const tgt = targets[Math.floor(Math.random() * targets.length)].city;
        const foe = s.nations[tgt.owner];
        if (n.troops > foe.troops * 1.18) {
          tgt.owner = n.id;
          n.troops = Math.round(n.troops * 0.84);
          foe.troops = Math.max(400, Math.round(foe.troops * 0.72));
          if (!getOwnedCities(s, foe.id).length) foe.alive = false;
          pushLog(s, `천하 소식: ${prof.name}군이 ${tgt.name}을(를) 기습 점령했다!`);
          pushChronicle(s, 'war', `${prof.name}군이 ${NATIONS[foe.id].name}의 ${tgt.name}을(를) 빼앗았다.`);
        }
      }
    }
    // 플레이어 국경 습격 (난이도 및 시기에 따라 경미한 견제)
    if (s.t >= 6 && n.relation < 30 && !n.ally && n.truceUntil <= s.t && Math.random() < 0.14 * diff.def) {
      const border = getAttackableTargets(s, n.id).find((x) => x.city.owner === s.playerNation);
      if (border) {
        const loss = Math.min(s.nations[s.playerNation].troops - 500, Math.round(180 * diff.def));
        if (loss > 0) {
          s.nations[s.playerNation].troops -= loss;
          s.food = Math.max(0, s.food - 220);
          pushLog(s, `국경 경보! ${prof.name} 기병이 ${border.city.name} 일대를 습격 (병력 -${loss}, 식량 -220).`);
        }
      }
    }
  }
}

export function checkEraGoals(s) {
  const owned = getOwnedCities(s, s.playerNation).length;
  const lovers = s.heroines.filter((h) => h.married || h.lover).length;
  const newWins = [];

  if (!s.awards.includes(0) && owned >= 16) {
    s.awards.push(0);
    newWins.push(ERA_GOALS[0]);
  }
  if (s.gold >= 15000 && s.food >= 12000 && s.stability >= 85) {
    s.goldenStreak++;
    if (!s.awards.includes(1) && s.goldenStreak >= 4) {
      s.awards.push(1);
      newWins.push(ERA_GOALS[1]);
    }
  } else {
    s.goldenStreak = 0;
  }
  if (!s.awards.includes(2) && lovers >= 4) {
    s.awards.push(2);
    newWins.push(ERA_GOALS[2]);
  }
  if (!s.awards.includes(3) && s.era >= 3) {
    s.awards.push(3);
    newWins.push(ERA_GOALS[3]);
  }

  if (newWins.length > 0) {
    unlockGallery(s, 'dramaCgs', 'coronation');
    pushChronicle(s, 'era', `왕조 대업 달성: ${newWins.map((x) => x.title).join(', ')}!`);
    s.modal = { type: 'victory', goals: newWins };
    sound.sfx('win');
  }

  if (owned === 0) {
    s.ended = true;
    s.endReason = '모든 거점을 상실해 왕조가 몰락했습니다.';
    s.modal = { type: 'defeat' };
    sound.sfx('lose');
  }
}

export function nextSeason(s) {
  if (s.battle || s.ended) return { ok: false, msg: '지금은 계절을 넘길 수 없습니다.' };
  const pn = NATIONS[s.playerNation];
  const diff = DIFFICULTIES[s.diffId] || DIFFICULTIES[1];
  const rBonus = getRulerBonus(s);
  const owned = getOwnedCities(s, s.playerNation);

  // 세수 / 수확 / 유지비
  const taxMult = [0.78, 1.0, 1.28][s.tax];
  const loyalAvg = owned.reduce((a, c) => a + c.loyal, 0) / Math.max(1, owned.length);
  const revenue = Math.round(owned.reduce((a, c) => a + c.econ, 0) * 1.9 * pn.econ.tax * taxMult * diff.econ * (1 + rBonus.eco) * (0.7 + loyalAvg / 320));
  const harvest = Math.round(owned.reduce((a, c) => a + c.farm, 0) * 3.1 * pn.econ.harvest * diff.econ);
  const upkeep = Math.round(s.nations[s.playerNation].troops * 0.042 * pn.econ.upkeep);
  const foodUse = Math.round(s.nations[s.playerNation].troops * 0.09);
  const recruits = Math.round(owned.length * 55 * pn.econ.recruit);

  s.gold = Math.max(0, s.gold + revenue - upkeep);
  s.food = Math.max(0, s.food + harvest - foodUse);
  s.nations[s.playerNation].troops += recruits;
  s.lastLedger = { revenue, harvest, upkeep, foodUse, recruits };

  // 민심·안정·반란 처리
  for (const c of owned) {
    c.wall = Math.min(c.maxWall, c.wall + 4);
    const lDelta = s.tax === 0 ? 5 : s.tax === 2 ? -5 : 1;
    c.loyal = clamp(c.loyal + lDelta);
    if (c.loyal < 38) c.revolt = clamp(c.revolt + 14);
    else c.revolt = clamp(c.revolt - 6);
    if (c.revolt >= 85) {
      c.revolt = 20;
      c.loyal = 45;
      s.nations[s.playerNation].troops = Math.max(400, s.nations[s.playerNation].troops - 380);
      s.stability = clamp(s.stability - 8);
      pushLog(s, `반란 발발! ${c.name}의 성난 군중을 진압하느라 병력 380 손실.`);
    }
  }

  // 계절 진행 & 노화
  s.t++;
  s.dayAP = 2;
  s.nightAP = 1;
  s.ruler.age += 0.25;
  s.ruler.wounded = false;
  if (s.ruler.age >= 50) s.ruler.scarred = true;
  if (s.tax === 2) s.stability = clamp(s.stability - 2);
  else if (s.tax === 0) s.stability = clamp(s.stability + 3);
  else s.stability = clamp(s.stability + 1);

  tickRelationships(s);
  tickHeirs(s);
  tickAI(s, diff);

  pushLog(s, `새 계절 도래 · 세수 +${revenue.toLocaleString()}, 수확 +${harvest.toLocaleString()}, 유지비 -${upkeep.toLocaleString()}, 자연 충원 +${recruits}.`);
  sound.sfx('season');

  // 이벤트 우선순위: 1) 계승 위기 2) 스캔들/질투/배신 3) 대업 달성 4) 계절 사건
  const succession = checkSuccessionTrigger(s);
  if (succession) {
    unlockGallery(s, 'dramaCgs', 'throne');
    s.modal = { type: 'throne', data: succession };
    sound.sfx('scandal');
  } else {
    const drama = checkNightDramaTrigger(s);
    if (drama) {
      unlockGallery(s, 'dramaCgs', 'scandal');
      s.modal = { type: 'scandal', data: drama };
      sound.sfx('scandal');
    } else {
      checkEraGoals(s);
      if (!s.modal && s.t % 3 === 0) {
        const ev = SEASON_EVENTS[Math.floor((s.t / 3) % SEASON_EVENTS.length)];
        s.modal = { type: 'event', eventId: ev.id };
      }
    }
  }

  autoSave(s);
  return { ok: true };
}
