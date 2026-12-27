// 제국의 혈통 V3.6 — 「군주 칙령 반자동 & 감상 오토」 의사결정 엔진
import { NATIONS } from '../data/world.js';
import { getAttackableTargets, getOwnedCities, defaultAutopilot, armyTotal, getCityPincerInfo } from './state.js';
import { doRecruit, doFarm, doTrade, doFortify, doEnvoy, doGrandBanquet, doHireMercenaries, doUpgradeWonder, resolveRaidDefense, resolveIncomingSiege, pacifyCity, setTax, applySeasonEventChoice, nextSeason } from './economy.js';
import { startBattle, executeTactic, executeGambit, resolveGateChoice, resolveGeneralFate, proceedAfterCapitalFall } from './combat.js';
import { DOCTRINES, hasDoctrine, setCitySpec, unlockDoctrine, assignGovernor, getOwnedGeneralRoster, getAvailableGambits } from './v6.js';
import { resolveCapturePact, talkHeroine, feastHeroine, resolveBanterChoice, enterNightChamber, chooseNightOutcome, marryHeroine, conceiveHeir, resolveScandal, startHeroineArc, resolveHeroineArc } from './relationship.js';
import { resolveYeonhwaPromise, resolveHeroinePromise } from './promises.js';
import { executeSuccession, resolveHeirYouthEvent } from './dynasty.js';
import { WONDERS } from '../data/wonders.js';
import { SEASON_EVENTS } from '../data/events.js';

export function ensureAutopilot(s) {
  if (!s.autopilot || typeof s.autopilot !== 'object') {
    s.autopilot = defaultAutopilot(s.playerNation || 0);
  }
  if (!s.autopilot.pauses || typeof s.autopilot.pauses !== 'object') {
    s.autopilot.pauses = defaultAutopilot(s.playerNation || 0).pauses;
  }
  return s.autopilot;
}

export function pickBattleTactic(s) {
  const b = s.battle;
  if (!b) return '돌격';
  const ap = ensureAutopilot(s);
  const isField = b.mode === 'field';
  const intent = b.nextIntent?.cmd || '방어';
  const ultReady = !b.ultUsed && (b.spirit || 0) >= 100;
  if (ultReady) return '필살기';
  if (b.supply < 35 && s.food >= 260) return '보급';

  if (ap.tactic === 'safe') {
    if (b.m < 55 || b.a < b.startA * 0.55) {
      if (b.prevCmd !== '방어') return '방어';
    }
    if (!isField && b.wall > 40 && b.prevCmd !== '공성') return '공성';
  } else if (ap.tactic === 'rush') {
    if (!b.duelUsed && b.em > 45 && b.a >= b.b * 0.9 && Math.random() < 0.35) return '일기토';
    if (!isField && b.wall > 55 && b.prevCmd !== '공성') return '공성';
    if (b.prevCmd !== '우회' && intent === '화살') return '우회';
    if (b.prevCmd !== '돌격') return '돌격';
  }

  // 기본 신중 공성(공성전 한정) + 적 예고 상성 카운터
  if (!isField && b.wall > 40 && b.prevCmd !== '공성') return '공성';
  const counterMap = isField
    ? { 돌격: '화살', 우회: '방어', 화살: '우회', 공성: '돌격', 방어: '돌격' }
    : { 돌격: '화살', 우회: '방어', 화살: '우회', 공성: '돌격', 방어: '공성' };
  const preferred = counterMap[intent] || '돌격';
  if (b.prevCmd !== preferred) return preferred;
  const pool = isField ? ['우회', '화살', '돌격', '방어'] : ['우회', '화살', '돌격', '공성', '방어'];
  const fallback = pool.find((c) => c !== b.prevCmd);
  return fallback || '돌격';
}

// Re-reading refunds night AP. Never schedule a paid feast or a talk without a new answer.
function freshAnswer(h, kind, ap) {
  const order = ap.court === 'desire' ? ['b', 'a'] : ['a', 'b'];
  return order.find(pick => !h.pickedBanter?.includes(`${kind}_${pick}`));
}

function nightAction(s, h, ap) {
  const act = (h.act || 1) + 1;
  if (!h.arcDone && ((act === 2 && h.desire >= 48 && h.trust >= 42) || (act === 3 && h.desire >= 72 && h.trust >= 64))) return 'arc';
  if ((h.married || h.lover) && !h.hasChildWithEra) return 'heir';
  // Reserve money for farming if the grain stores run low.
  const budget = s.gold - (s.food < 1300 ? 300 : 0);
  if (!h.married && h.desire >= 75 && h.trust >= 70 && budget >= 500) return 'marry';
  if (h.desire >= 52 && budget >= 180 && (ap.court === 'desire' || h.intimacyCount < 2 || ap.mode !== 'watch')) return 'night';
  if (budget >= 350 && freshAnswer(h, 'feast', ap)) return 'feast';
  if (freshAnswer(h, 'talk', ap)) return 'talk';
}

function chooseTargetHeroine(s, ap) {
  const openList = s.heroines.filter((h) => h.open && !h.estranged && nightAction(s, h, ap));
  if (!openList.length) return null;
  if (ap.court === 'focus') {
    const fav = openList.find((h) => h.id === ap.favHeroineId);
    if (fav) return fav;
  }
  if (ap.court === 'desire') {
    const unvisitedCap = openList.filter((h) => h.capturedFrom && !h.ambushSeen && h.desire >= 52)
      .sort((a, b) => (a.intimacyCount - b.intimacyCount) || (b.desire - a.desire));
    if (unvisitedCap.length) return unvisitedCap[0];
    const ready = openList.filter((h) => h.desire >= 52)
      .sort((a, b) => (a.intimacyCount - b.intimacyCount) || (b.desire - a.desire));
    if (ready.length) return ready[0];
    return [...openList].sort((a, b) => (a.lover || a.married ? 1 : 0) - (b.lover || b.married ? 1 : 0) || (b.desire - a.desire))[0];
  }
  return [...openList].sort((a, b) => (a.intimacyCount - b.intimacyCount) || (b.desire - a.desire))[0];
}

// 1틱 수행: { acted: boolean, paused: boolean, reason: string, fxCmd?: string, vibrate?: boolean }
export function stepAutopilot(s) {
  if (!s || s.ended) return { acted: false, paused: true, reason: '캠페인 종료' };
  const ap = ensureAutopilot(s);
  if (ap.mode === 'manual') return { acted: false, paused: true, reason: '수동 모드' };
  const isWatch = ap.mode === 'watch';
  const shouldPause = (key) => !isWatch && !!(ap.pauses[key]);

  // 1. 모달 처리 (체크된 핵심 순간에서만 부드럽게 정지!)
  if (s.modal) {
    const m = s.modal;
    const type = m.type;
    if (type === 'decree' || type === 'help' || type === 'diplomacy' || type === 'doctrine' || type === 'meta_gallery') {
      return { acted: false, paused: true, reason: '설정 창 열림' };
    }
    if (type === 'defeat' || type === 'victory' || type === 'coronation') {
      if (isWatch && type === 'victory') { s.modal = null; return { acted: true, reason: '대업 달성 자동 확인' }; }
      if (isWatch && type === 'coronation') { s.modal = null; return { acted: true, reason: '황제 즉위식 통과' }; }
      return { acted: false, paused: true, reason: '대업·즉위 순간', vibrate: true };
    }
    if (type === 'battle_report') {
      const rpt = s.lastBattleReport;
      if (rpt?.general && !rpt.generalResolved) {
        if (shouldPause('general')) return { acted: false, paused: true, reason: `적장 ${rpt.general.name} 처분`, vibrate: true };
        resolveGeneralFate(s, 'recruit', { stayOnReport: true });
        return { acted: true, reason: `${rpt.general.name} 등용` };
      }
      if (isWatch || !shouldPause('capital')) {
        s.modal = null;
        s.activeTab = 'map';
        return { acted: true, reason: rpt?.win ? `${rpt.cityName} 점령 · 진격 계속` : '전선 재정비' };
      }
      return { acted: false, paused: true, reason: '전투 결산 확인' };
    }
    if (type === 'capital_fall') {
      if (shouldPause('capital')) return { acted: false, paused: true, reason: '수도 함락 클라이맥스!', vibrate: true };
      proceedAfterCapitalFall(s); return { acted: true, reason: '수도 함락 계속' };
    }
    if (type === 'incoming_siege') {
      if (shouldPause('siege') || ap.crisis === 'ask') return { acted: false, paused: true, reason: '적 대군 역공 경보!', vibrate: true };
      const pick = (ap.crisis === 'calm' && s.gold >= 1400) ? 'bribe' : 'fight';
      const result = resolveIncomingSiege(s, pick);
      if (!result.ok || (pick === 'fight' && !result.fought)) return { acted: false, paused: true, reason: '수성전 상태 확인 필요' };
      return { acted: true, reason: pick === 'bribe' ? '화친금으로 휴전' : '수성전 개시!' };
    }
    if (type === 'night') {
      if (shouldPause('night')) return { acted: false, paused: true, reason: '19+ 침전 밀회 순간', vibrate: true };
      if (m.step === 0) chooseNightOutcome(s, m.heroineId, ap.court === 'desire' ? 'wild' : 'tender');
      else s.modal = null;
      return { acted: true, reason: '침전 자동 진행' };
    }
    if (type === 'scandal') {
      if (shouldPause('drama') || (!isWatch && ap.crisis === 'ask')) return { acted: false, paused: true, reason: '궁중 치정·위기 결단', vibrate: true };
      const d = m.data;
      if (d.kind === 'rumor') resolveScandal(s, d, ap.crisis === 'iron' ? 'public' : (s.gold >= 450 ? 'bribe' : 'deny'));
      else if (d.kind === 'jealousy') resolveScandal(s, d, (ap.crisis === 'calm' && s.gold >= 600) ? 'command' : (d.rivalId === ap.favHeroineId ? 'pick_rival' : 'pick_target'));
      else resolveScandal(s, d, ap.crisis === 'iron' ? 'overpower' : 'confront');
      return { acted: true, reason: '궁중 사건 자동 처리' };
    }
    if (type === 'general_fate') {
      if (shouldPause('general')) return { acted: false, paused: true, reason: '포로 명장 처분 결단', vibrate: true };
      resolveGeneralFate(s, ap.crisis === 'iron' ? 'execute' : (ap.crisis === 'calm' && s.gold < 2500 ? 'ransom' : 'recruit'));
      return { acted: true, reason: '포로 적장 자동 처분' };
    }
    if (type === 'throne') {
      if (shouldPause('dynasty')) return { acted: false, paused: true, reason: '왕위 계승의 기로!', vibrate: true };
      const mode = (ap.crisis === 'iron' && m.data.rival) ? 'civilwar' : (s.gold >= 750 ? 'peace' : 'purge');
      executeSuccession(s, mode, m.data.heir?.id || null, m.data.rival?.id || null);
      return { acted: true, reason: '왕위 계승 완료' };
    }
    if (type === 'heir_youth') {
      if (shouldPause('dynasty')) return { acted: false, paused: true, reason: '후계자 성장 선택', vibrate: true };
      const { kidId, ageMark } = m.data;
      const pickA = ageMark === 12 ? (ap.war === 'expand' || s.gold < 350)
        : (ap.war === 'expand' && s.gold >= (ageMark === 6 ? 200 : 450));
      resolveHeirYouthEvent(s, kidId, ageMark, pickA ? 'a' : 'b');
      return { acted: true, reason: '후계자 교육 자동 선택' };
    }
    if (type === 'gate_choice') {
      resolveGateChoice(s, (ap.crisis === 'iron' || s.gold < 800) ? 'breach' : 'negotiate');
      return { acted: true, reason: '성문 돌파 자동 처리' };
    }
    if (type === 'capture') {
      const choice = ap.crisis === 'iron' ? 'brutal' : (s.gold >= 600 ? 'honor' : 'bargain');
      resolveCapturePact(s, m.heroineId, choice);
      return { acted: true, reason: '전후 회담 자동 진행' };
    }
    if (type === 'capture_reunion') {
      if (s.pendingGeneral) s.modal = { type: 'general_fate', general: s.pendingGeneral, heroineId: m.heroineId };
      else if (s.pendingLoot) { const l = s.pendingLoot; s.pendingLoot = null; s.modal = { type: 'unbox', relicId: l.id, heroineId: m.heroineId }; }
      else s.modal = null;
      return { acted: true, reason: '재회 정리' };
    }
    if (type === 'unbox') {
      s.modal = null; return { acted: true, reason: '전리품 창고 보관' };
    }
    if (type === 'cine_banter') {
      if (m.step === 0) resolveBanterChoice(s, m.heroineId, m.kind, freshAnswer(s.heroines[m.heroineId], m.kind, ap) || 'a');
      else s.modal = null;
      return { acted: true, reason: '접견 대화 완료' };
    }
    if (type === 'cine_arc') {
      if (shouldPause('promise')) return { acted: false, paused: true, reason: '인물 서사 막 분기!', vibrate: true };
      resolveHeroineArc(s, m.heroineId, 'a');
      return { acted: true, reason: '인물 서사 진행' };
    }
    if (type === 'cine_moment') {
      s.modal = null; return { acted: true, reason: '시네마틱 확인' };
    }
    if (type === 'event') {
      const event = SEASON_EVENTS.find(e => e.id === m.eventId);
      const choice = m.eventId === 'royal_banquet'
        ? (s.food >= 1720 && ap.war !== 'expand' ? 'banquet' : 'store')
        : (ap.war === 'expand' && s.gold >= 1100 && s.food >= 1300 && s.nations[s.playerNation].troops < 12000 ? 'arms' : 'tax');
      if (!event?.choices.some(c => c.key === choice) || !applySeasonEventChoice(s, m.eventId, choice).ok) {
        return { acted: false, paused: true, reason: '계절 사건 선택 필요' };
      }
      return { acted: true, reason: '계절 사건 자동 처리' };
    }
    return { acted: false, paused: true, reason: '직접 선택이 필요한 사건' };
  }

  // 2. 전투 진행 중
  if (s.battle) {
    if (s.activeTab !== 'battle') s.activeTab = 'battle';
    if (!s.battle.gambitUsed && s.battle.round >= 1 && s.battle.em >= 40) {
      const avail = getAvailableGambits(s, s.battle).filter((x) => x.ok);
      const pickG = avail.find((x) => x.id === 'fire') || avail.find((x) => x.id === 'rock') || avail.find((x) => x.id === 'rally');
      if (pickG) {
        const rg = executeGambit(s, pickG.id);
        if (rg.ok) {
          const cmd = pickG.label;
          const fxInfo = s.battle?.last ? {
            greekFire: !!s.battle.last.greekFire, duelWon: false, speed: s.battleSpeed || (ap.speed >= 2 ? 2 : 1),
            equippedWeapon: s.equippedWeapon || null, terrain: s.battle.terrain, combo: s.battle.combo || 0,
            allyNationId: s.playerNation, foeNationId: s.battle.enemyNationId, mode: s.battle.mode || 'siege', lanes: s.battle.lanes || null,
          } : {};
          return { acted: true, reason: `계략 · [${cmd}]`, fxCmd: cmd, fxInfo };
        }
      }
    }
    const cmd = pickBattleTactic(s);
    const r = executeTactic(s, cmd);
    if (!r.ok) return { acted: false, paused: true, reason: r.msg || '전술 확인 필요' };
    const fxInfo = s.battle?.last ? {
      greekFire: !!s.battle.last.greekFire,
      duelWon: !!s.battle.last.duelWon,
      speed: s.battleSpeed || (ap.speed >= 2 ? 2 : 1),
      equippedWeapon: s.equippedWeapon || null,
      terrain: s.battle.terrain,
      combo: s.battle.combo || 0,
      allyNationId: s.playerNation,
      foeNationId: s.battle.enemyNationId,
      mode: s.battle.mode || 'siege',
      lanes: s.battle.lanes || null,
    } : {};
    return { acted: !!r.ok, reason: `전술 지휘 · [${cmd}]`, fxCmd: cmd, fxInfo };
  }

  // 전투가 종료된 직후에는 절대 빈 전투 탭에 머무르지 않도록 전략 지도로 복귀
  if (s.activeTab === 'battle') s.activeTab = 'map';

  // 3. 내정·방어·확장 (낮 AP)
  const owned = getOwnedCities(s, s.playerNation);
  const pTroops = s.nations[s.playerNation].troops;
  // V6.0: 무료 명장 태수 자동 배치 (아직 미배치된 특화 거점 우선)
  if (owned.length) {
    const usedGovs = new Set(owned.map((c) => c.governor).filter(Boolean));
    const idleGen = getOwnedGeneralRoster(s).find((g) => !usedGovs.has(g.name));
    const govTarget = owned.find((c) => !c.governor && c.spec) || owned.find((c) => !c.governor && c.capital);
    if (idleGen && govTarget) assignGovernor(s, govTarget.id, idleGen.name);
  }
  // V6.0: 여유 군략/자금으로 제국 교리 연구 (0 AP!)
  const docPref = (s.gold < 2600 || ap.war === 'eco')
    ? ['esp_1', 'esp_2', 'mob_1', 'mob_2', 'siege_1', 'siege_2']
    : (ap.tactic === 'rush' ? ['mob_1', 'mob_2', 'siege_1', 'siege_2', 'esp_1', 'esp_2'] : ['siege_1', 'esp_2', 'esp_1', 'mob_1', 'siege_2', 'mob_2']);
  for (const dId of docPref) {
    if (hasDoctrine(s, dId)) continue;
    const d = DOCTRINES.find((x) => x.id === dId);
    if (d && (!d.req || hasDoctrine(s, d.req)) && (s.techPts || 0) >= d.tech && s.gold >= d.gold + 500) {
      if (unlockDoctrine(s, d.id).ok) return { acted: true, reason: `교리 연구 · [${d.name}]` };
      break;
    }
  }
  if (s.dayAP > 0) {
    // 반격 경보 최우선 처리
    if (s.raidAlert) {
      s.activeTab = 'map';
      if (s.raidAlert.cityId != null && s.cities[s.raidAlert.cityId]) s.selectedCity = s.raidAlert.cityId;
      if (s.food >= 320 && resolveRaidDefense(s, 'fortify').ok) return { acted: true, reason: '반격 경보 자동 수비' };
      if (ap.crisis !== 'iron' && s.gold >= 520 && resolveRaidDefense(s, 'truce').ok) return { acted: true, reason: '반격 경보 정전 협상' };
      if (s.gold >= 280 && resolveRaidDefense(s, 'intel').ok) return { acted: true, reason: '반격 경보 첩보 차단' };
    }
    // 약속 대기 체크 (연화 + 나머지 9인 고유 서약 전부 처리!)
    const pendProm = (s.promises || []).find((p) => p.era === s.era && !p.rewardClaimed && (p.status === 'offered' || p.status === 'refused'));
    if (pendProm) {
      if (shouldPause('promise')) return { acted: false, paused: true, reason: `「${pendProm.title}」 결단 대기`, vibrate: true };
      const resolved = pendProm.kind === 'yeona_pow'
        ? resolveYeonhwaPromise(s, ap.crisis === 'iron' ? 'march_zhongdu' : 'return_pows')
        : resolveHeroinePromise(s, pendProm.heroineId, ap.crisis === 'iron' ? 'b' : 'a');
      if (!resolved.ok) {
        if (s.dayAP <= 0) return { acted: false, paused: true, reason: resolved.msg };
      } else {
        s.activeTab = 'court';
        return { acted: true, reason: `${pendProm.title} 자동 결단` };
      }
    }
    // 반란 임박 거점 위무
    const hotCity = owned.find((c) => c.revolt >= 62);
    if (hotCity && s.gold >= 380) {
      s.activeTab = 'map';
      s.selectedCity = hotCity.id;
      if (s.tax !== 0) setTax(s, 0);
      pacifyCity(s, hotCity.id, 2);
      return { acted: true, reason: `${hotCity.name} 반란 방지 위무` };
    }
    // 세율 자동 조정
    const desiredTax = hotCity ? 0 : (s.gold < 1800 ? 2 : 1);
    if (s.tax !== desiredTax) setTax(s, desiredTax);
    if (s.food < 1050 && s.gold >= 300 && doFarm(s).ok) { s.activeTab = 'map'; return { acted: true, reason: '군량 부족 · 둔전 개간' }; }
    if (s.gold < 480 && s.food >= 500 && doTrade(s).ok) { s.activeTab = 'map'; return { acted: true, reason: '국고 부족 · 교역' }; }

    // V6.0: 핵심 거점 특화 건설 (상단 우선으로 재정 강화, 요새/병영/공방 균형 배분)
    const specCount = owned.filter((c) => c.spec).length;
    const unspec = owned.find((c) => !c.spec && c.capital) || owned.find((c) => !c.spec);
    if (unspec && s.gold >= 1650 && (specCount < Math.min(8, Math.ceil(owned.length * 0.6)))) {
      const mktCount = owned.filter((c) => c.spec === 'market').length;
      const specPick = (mktCount <= Math.floor(specCount / 2) || s.gold < 3200) ? 'market'
        : (ap.war === 'defend' ? 'fort' : (owned.some((c) => c.spec === 'foundry') ? 'barracks' : 'foundry'));
      if (setCitySpec(s, unspec.id, specPick).ok) {
        s.activeTab = 'map';
        s.selectedCity = unspec.id;
        return { acted: true, reason: `${unspec.name} 거점 특화 완공` };
      }
    }

    // 대연회 / 불가사의 증축 / 용병 고용 (황금 싱크 활용!)
    if (s.gold >= 5200 && (s.scandalHeat >= 35 || s.heroines.some((h) => h.open && h.jealousy >= 48))) {
      if (doGrandBanquet(s).ok) { s.activeTab = 'court'; return { acted: true, reason: '황실 대연회 자동 개최' }; }
    }
    if (ap.war === 'eco' || s.gold >= 8500) {
      const upW = WONDERS.find((w) => s.cities[w.cityId]?.owner === s.playerNation && (s.wonderLevels?.[w.cityId] || 1) < 3 && s.gold >= 2400 * ((s.wonderLevels?.[w.cityId] || 1) + 1));
      if (upW && doUpgradeWonder(s, upW.cityId).ok) { s.activeTab = 'dynasty'; return { acted: true, reason: `${upW.name} 증축!` }; }
    }

    // 전쟁 성향별 출정 판단 (실제 주둔 병력·협공 보너스 기반)
    const targets = getAttackableTargets(s, s.playerNation);
    const ratioReq = ap.war === 'expand' ? 0.72 : (ap.war === 'defend' ? 1.25 : 1.55);
    if (targets.length && s.food >= 1050 && pTroops >= 1400) {
      const estFoe = (c) => {
        const isSiege = c.terrain === '성곽' || c.terrain === '고딕성' || (c.capital && c.wall > 25);
        return Math.max(700, Math.round(armyTotal(c.army) * 0.95 + s.nations[c.owner].troops * 0.35 + (isSiege ? c.wall * 6 : 0)));
      };
      const effAtk = (c) => {
        const p = getCityPincerInfo(s, c.id, s.playerNation);
        return pTroops * (p.count >= 2 ? 1 + p.bonusPct / 100 : 1);
      };
      const best = [...targets].sort((a, b) => (estFoe(a.city) / Math.max(1, effAtk(a.city))) - (estFoe(b.city) / Math.max(1, effAtk(b.city))))[0];
      if (effAtk(best.city) >= estFoe(best.city) * ratioReq) {
        s.selectedCity = best.city.id;
        if (startBattle(s, best.city.id).ok) return { acted: true, reason: `${best.city.name} 자동 출정!` };
      }
    }

    // 성곽 방어 / 외교 / 내정
    const frontOwned = targets.length && s.cities[targets[0].fromId]?.owner === s.playerNation
      ? s.cities[targets[0].fromId]
      : owned[0];
    if (ap.war === 'defend') {
      const weak = owned.find((c) => c.wall < c.maxWall - 10);
      if (weak && s.gold >= 380 && doFortify(s, weak.id).ok) { s.activeTab = 'map'; s.selectedCity = weak.id; return { acted: true, reason: `${weak.name} 성곽 보수` }; }
    }
    if (ap.court === 'diplomacy') {
      const closed = s.nations.find((n) => n.alive && n.id !== s.playerNation && n.relation < 60 && !s.heroines[n.id].open);
      if (closed && s.gold >= 450 && doEnvoy(s, closed.id).ok) { s.activeTab = 'map'; return { acted: true, reason: `${NATIONS[closed.id].name} 사절 파견` }; }
    }
    if (s.gold >= 3600 && s.food >= 1100 && pTroops < 12000 && doHireMercenaries(s).ok) {
      s.activeTab = 'map';
      if (frontOwned) s.selectedCity = frontOwned.id;
      return { acted: true, reason: '외인 용병단 고용' };
    }
    if (s.food < 1300 && s.gold >= 320 && doFarm(s).ok) { s.activeTab = 'map'; return { acted: true, reason: '둔전 개간' }; }
    if (s.gold < 1100 && s.food >= 520 && doTrade(s).ok) { s.activeTab = 'map'; return { acted: true, reason: '상단 교역' }; }
    if (targets.length && pTroops < 12000 && s.gold >= 480 && s.food >= 380 && doRecruit(s).ok) {
      s.activeTab = 'map';
      if (frontOwned) s.selectedCity = frontOwned.id;
      return { acted: true, reason: `${frontOwned ? frontOwned.name + ' · ' : ''}대대적 징병` };
    }
    const weakWall = owned.find((c) => c.wall < c.maxWall - 12);
    if (weakWall && s.gold >= 380 && doFortify(s, weakWall.id).ok) {
      s.activeTab = 'map';
      s.selectedCity = weakWall.id;
      return { acted: true, reason: `${weakWall.name} 성곽 보수` };
    }
    // 양 자원이 모두 넉넉할 때는 무의미한 둔전↔교역 반복 대신 계절 전환으로 진행감 유지
    if (s.food < 1600 && s.gold >= 320 && doFarm(s).ok) { s.activeTab = 'map'; return { acted: true, reason: '군량 비축' }; }
    if (s.gold < 1600 && s.food >= 520 && doTrade(s).ok) { s.activeTab = 'map'; return { acted: true, reason: '세수 확보' }; }
  }

  // 4. 궁정·밀회 (밤 AP)
  if (s.nightAP > 0) {
    const h = chooseTargetHeroine(s, ap);
    if (h) {
      s.activeTab = 'court';
      s.selectedHeroine = h.id;
      const [action, label] = {
        arc: [startHeroineArc, '서사 개방'], heir: [conceiveHeir, '후계자 잉태'],
        marry: [marryHeroine, '정실 책봉'], night: [enterNightChamber, '침전 밀회'],
        feast: [feastHeroine, '밀실 야연'], talk: [talkHeroine, '심야 접견'],
      }[nightAction(s, h, ap)];
      if (action(s, h.id).ok) return { acted: true, reason: `${h.name} ${label}` };
    }
  }

  // 5. 계절 자동 전환
  s.activeTab = 'map';
  nextSeason(s, { limitRecruits: true });
  return { acted: true, reason: `다음 계절 · ${s.t + 1}턴 진입` };
}
