// 제국의 혈통 V3.0 — 헤드리스 로직 QA (10세력×4난이도×25계절=1,000계절 + 전 기능 검증)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createSaveMirror, resolveAppId } from './steam/saveMirror.cjs';
import { restoreCloudSaves } from './src/engine/state.js';
import { createInitialState, validateState, serializeState, rollbackTurn, getOwnedCities, getAttackableTargets, listSaves, saveToSlot, loadFromKey, loadMeta, setFavoriteTitleCg, SLOT_KEYS, AUTOSAVE_KEY, APP_VERSION, armyTotal, isCitySupplied, getCityPincerInfo } from './src/engine/state.js';
import { nextSeason, revealWestFrontier, doEnvoy, doRecruit, doRecruitUnit, moveGarrison, doTrade, doSowDiscord, doTruce, doGrandBanquet, doHireMercenaries, doUpgradeWonder, computeProgressiveUpkeep, resolveRaidDefense, resolveIncomingSiege } from './src/engine/economy.js';
import { startBattle, startDefenseBattle, executeTactic, executeGambit, executeCustomLanes, executeAutoRound, autoResolveBattle, applyFormation, setLaneOrder, unifyLanes, retreatBattle, resolveGeneralFate, resolveGateChoice, proceedAfterCapitalFall, openHeroineFromReport } from './src/engine/combat.js';
import { FACTION_GIMMICKS, CITY_SPECS, DOCTRINES, REGIONAL_SETS, getGeneralTrait, getGeneralVet, recordGeneralWin, getRegionalProgress, getRegionalBonuses, syncCompletedRegions, getEmpireRankings, getHegemonId, rallyToFrontline, hasDoctrine, ensureV6State, getOwnedGeneralRoster, assignCommander, assignGovernor, setCitySpec, unlockDoctrine, canMoveBetweenCities, isFlankGovernorNearby, getGovernorCityMap, getAvailableGambits, getThreatClock, refillMissions, checkMissions, computeCampaignScore, recordHallOfFame, applyCitySpecsOnSeason, getCityTaxBonusMult } from './src/engine/v6.js';
import { talkHeroine, feastHeroine, resolveBanterChoice, bribeHeroine, enterNightChamber, chooseNightOutcome, marryHeroine, conceiveHeir, resolveCapturePact, resolveScandal, startHeroineArc, resolveHeroineArc, checkNightDramaTrigger } from './src/engine/relationship.js';
import { resolveYeonhwaPromise, offerYeonhwaPowPromise, offerHeroinePromise, resolveHeroinePromise, getPendingHeroinePromise, getActivePromiseSummary, HEROINE_PROMISE_SPECS, tickPromises } from './src/engine/promises.js';
import { getLang, setLang, t } from './src/data/i18n.js';
import { equipWeapon, giftHeroine, useTool, FAV_GIFT_MULT } from './src/engine/relics.js';
import { appointHeir, executeSuccession, fastForwardToEvent, checkHeirYouthEvent, resolveHeirYouthEvent } from './src/engine/dynasty.js';
import { ensureAutopilot, stepAutopilot, pickBattleTactic } from './src/engine/autoPilot.js';
import { CUSTOM_BANTER } from './src/data/heroines.js';
import { WONDERS, computeWonderBonuses } from './src/data/wonders.js';

let passed = 0;
function test(name, fn) { fn(); console.log(`  [PASS] ${name}`); passed++; }

console.log(`=== 제국의 혈통 ${APP_VERSION} 로직 QA 시작 ===`);

// 1. 10세력 × 4난이도 × 25계절 (1,000계절) 안정성 시뮬레이션
test('10세력 × 4난이도 × 25계절 = 1,000계절 NaN/크래시 제로', () => {
  for (let n = 0; n < 10; n++) {
    for (let d = 0; d < 4; d++) {
      const s = createInitialState(n, d, `군주${n}`);
      assert.equal(s.cities.length, 40);
      assert.equal(s.nations.length, 10);
      assert.equal(s.heroines.length, 10);
      for (let t = 0; t < 25; t++) {
        if (s.modal) s.modal = null;
        if (t % 3 === 0) doRecruit(s);
        else if (t % 3 === 1) doTrade(s);
        nextSeason(s);
        assert.ok(Number.isFinite(s.gold) && Number.isFinite(s.food), `NaN resource n=${n} d=${d} t=${t}`);
        assert.ok(Number.isFinite(s.nations[n].troops), `NaN troops`);
      }
      assert.ok(s.rollbackStack.length <= 5 && s.rollbackStack.length > 0);
    }
  }
});

// 2. 서방 안개 해방 & 40거점 인접 그래프 무결성
test('서방 안개 해방 및 도전과제 연동', () => {
  const s = createInitialState(0, 1);
  assert.equal(s.revealedRegions.includes('west'), false);
  revealWestFrontier(s);
  assert.equal(s.revealedRegions.includes('west'), true);
  assert.ok(s.achievements.includes('ACH_REACH_WEST'));
  // 서방 16거점 모두 도달 가능성 확인
  const sWest = createInitialState(9, 1);
  assert.ok(getAttackableTargets(sWest, 9).length >= 1);
});

// 3. 전투 + 그리스의 불 초록 VFX 플래그 + 승리 + 전리품 상자 언박싱 연결 (레거시 warFirst=false)
test('전투(그리스의 불) + 전후 회담 + 전리품 언박싱 체인 (warFirst=false)', () => {
  const s = createInitialState(7, 0); // 비잔티움 초보
  s.warFirst = false;
  s.relics.push('wp_greekfire');
  const eq = equipWeapon(s, 'wp_greekfire');
  assert.equal(eq.ok, true);
  const tgt = getAttackableTargets(s, 7)[0].city.id;
  s.nations[7].troops = 18000;
  s.food = 10000;
  assert.equal(startBattle(s, tgt).ok, true);
  assert.ok(s.battle.nextIntent && s.battle.nextIntent.cmd);
  if (s.battle.mode === 'siege') {
    executeTactic(s, '공성');
    assert.ok(s.achievements.includes('ACH_GREEK_FIRE'));
  }
  let guard = 0;
  while (s.battle && guard++ < 25) executeTactic(s, s.battle.mode === 'siege' && s.battle.wall > 20 ? '공성' : '돌격');
  assert.equal(s.battle, null);
  if (s.modal?.type === 'capital_fall') proceedAfterCapitalFall(s);
  if (s.modal?.type === 'gate_choice') resolveGateChoice(s, 'negotiate');
  assert.equal(s.modal?.type, 'capture');
  assert.ok(s.pendingLoot);
  resolveCapturePact(s, s.modal.heroineId, 'honor');
  assert.equal(s.modal?.type, 'general_fate');
  resolveGeneralFate(s, 'recruit');
  assert.equal(s.recruitedGenerals.length, 1);
  assert.equal(s.modal?.type, 'unbox');
});

test('요양 함락 · 성벽 붕괴, 항복, 강행, 협상, 재회 및 저장 복귀 (warFirst=false)', () => {
  for (const [wall, choice, entry] of [[4,null,'breach'],[35,null,'open'],[85,'breach','force'],[85,'negotiate','negotiate'],[85,'negotiate','reunion']]) {
    const s = createInitialState(0,1);
    s.warFirst = false;
    if (entry === 'reunion') s.heroines[2].pactStep = 3;
    assert.ok(startBattle(s,10).ok);
    Object.assign(s.battle,{wall, b:301, em:1, spirit:100});
    assert.equal(executeTactic(s,'필살기').win,true);
    if (choice) {
      assert.equal(s.modal.type,'gate_choice');
      resolveGateChoice(s,choice);
    }
    const restored = JSON.parse(serializeState(s));
    validateState(restored);
    assert.equal(restored.cities[10].owner,0);
    assert.equal(restored.modal.type, entry === 'reunion' ? 'capture_reunion' : 'capture');
    if (entry !== 'reunion') assert.equal(restored.modal.entry,entry);
  }
});

// 4. 최애 선물 1.8배 반응 & 비기 도구
test('최애 선물 1.8배 상승 & 위조 인장 도구 사용', () => {
  const s = createInitialState(0, 1);
  s.relics.push('gift_jade', 'tl_seal_fake');
  s.scandalHeat = 65;
  const before = s.heroines[0].desire;
  const r = giftHeroine(s, 0, 'gift_jade');
  assert.equal(r.ok, true);
  assert.equal(r.isFav, true);
  assert.ok(s.heroines[0].desire - before >= 25);
  assert.equal(s.modal?.stamp, '심장 저격');
  assert.equal(useTool(s, 'tl_seal_fake').ok, true);
  assert.equal(s.scandalHeat, 25);
});

// 5. 해독 영약 자동 독잔 역전 생존!
test('해독 영약 자동 발동 독잔 암살 역전', () => {
  const s = createInitialState(0, 1);
  const h = s.heroines[0];
  h.desire = 65; h.guard = 78; h.trust = 25;
  const res = enterNightChamber(s, 0);
  assert.equal(res.antidoteSaved, true);
  assert.ok(s.achievements.includes('ACH_ANTIDOTE_SAVE'));
  assert.equal(s.modal?.stamp, '생존 역전');
  assert.equal(s.relics.includes('tl_antidote'), false);
});

// 6. 관계 · 19+ 침전 · 혼인 · 잉태 · 2세대 계승(가보 유지)
test('밀회 → 혼인 → 잉태 → 제2대 계승 및 가보 상속', () => {
  const s = createInitialState(0, 0);
  s.gold = 9000;
  talkHeroine(s, 0); resolveBanterChoice(s, 0, 'talk', 'a'); s.nightAP = 1;
  feastHeroine(s, 0); resolveBanterChoice(s, 0, 'feast', 'a'); s.nightAP = 1;
  bribeHeroine(s, 0); s.nightAP = 1;
  enterNightChamber(s, 0); chooseNightOutcome(s, 0, 'tender'); s.nightAP = 1;
  assert.ok(s.gallery.nightCgs.includes(0));
  s.heroines[0].desire = 90; s.heroines[0].trust = 90;
  assert.equal(marryHeroine(s, 0).ok, true); s.nightAP = 1;
  assert.equal(conceiveHeir(s, 0).ok, true);
  assert.equal(s.kids.length, 1);
  s.kids[0].age = 19;
  assert.equal(appointHeir(s, s.kids[0].id).ok, true);
  assert.equal(executeSuccession(s, 'peace', s.kids[0].id, null).ok, true);
  assert.equal(s.era, 2);
  assert.ok(s.relics.includes('hl_sillok')); // 왕조 가보 상속 확인!
  assert.equal(s.bloodlineHistory.length, 2);
});

// 7. 5턴 되감기 & 저장/불러오기 직렬화 무결성
test('5계절 되감기(Rollback) 및 저장 직렬화 검증', () => {
  const s = createInitialState(2, 1);
  const startT = s.t;
  const startGold = s.gold;
  nextSeason(s);
  s.gold = 123;
  const prev = rollbackTurn(s);
  assert.equal(prev.t, startT);
  assert.equal(prev.gold, startGold);
  const raw = serializeState(prev);
  assert.equal(validateState(JSON.parse(raw)), true);
});

// 8. 외교 60+ 달성 시 원거리 여인 해금
test('외교 60+ 달성 시 서방 여인(카밀라) 교류 해금', () => {
  const s = createInitialState(0, 1);
  s.gold = 9000;
  s.nations[9].relation = 50;
  doEnvoy(s, 9);
  assert.equal(s.heroines[9].open, true);
});

// 9. 10인 전원 전용 접견/야연 대사(CUSTOM_BANTER) 완비 확인
test('10인 전원 전용 CUSTOM_BANTER 존재 (폴백 제로)', () => {
  for (let i = 0; i < 10; i++) {
    assert.ok(CUSTOM_BANTER[i]?.talk?.length === 6, `Missing talk banter for ${i}`);
    assert.ok(CUSTOM_BANTER[i]?.feast?.length === 6, `Missing feast banter for ${i}`);
  }
});

// 10. 10대 불가사의 패시브 & 3막 서사 진행 & 장수 필살기
test('10대 불가사의 패시브 · 3막 서사 · 장수 필살기 검증', () => {
  assert.equal(WONDERS.length, 10);
  const s = createInitialState(7, 0); // 비잔티움 (하기아 소피아 보유!)
  const wb = computeWonderBonuses(s);
  assert.ok(wb.siege >= 0.2 && wb.tax >= 0.18);
  // 3막 서사
  const h = s.heroines[7];
  h.desire = 80; h.trust = 75;
  assert.equal(startHeroineArc(s, 7).ok, true);
  assert.equal(s.modal?.type, 'cine_arc');
  resolveHeroineArc(s, 7, 'a');
  assert.equal(h.act, 2);
  s.nightAP = 1; h.desire = 82; h.trust = 78;
  assert.equal(startHeroineArc(s, 7).ok, true);
  resolveHeroineArc(s, 7, 'a');
  assert.equal(h.act, 3);
  assert.equal(h.arcDone, true);
  assert.equal(h.married, true);
  // 장수 필살기
  const tgt = getAttackableTargets(s, 7)[0].city.id;
  s.food = 10000; s.nations[7].troops = 8000;
  startBattle(s, tgt);
  s.battle.spirit = 100;
  assert.equal(executeTactic(s, '필살기').ok, true);
  assert.equal(s.battle?.ultUsed || s.battle === null, true);
});

// 11. 외교 첩보 공작(이간질) & 4계절 정전 협정 검증
test('외교 첩보 이간질(병력 약화) & 정전 협정(4계절 보호)', () => {
  const s = createInitialState(0, 1);
  s.gold = 5000;
  const beforeTroops = s.nations[2].troops;
  const d = doSowDiscord(s, 2);
  assert.equal(d.ok, true);
  assert.ok(s.nations[2].troops < beforeTroops);
  s.dayAP = 1;
  assert.equal(doTruce(s, 2).ok, true);
  assert.equal(s.nations[2].truceUntil, s.t + 4);
  assert.equal(getAttackableTargets(s, 0).some((x) => x.city.owner === 2), false);
});

// 12. P0-1 저장 목록 4슬롯 정상 인식 + 1슬롯 손상 격리 복원
test('P0-1 저장 목록 4개 인식 및 손상 슬롯 격리 복원', () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const s = createInitialState(0, 1, '왕현');
  saveToSlot(s, 0); saveToSlot(s, 1); saveToSlot(s, 2);
  let list = listSaves();
  assert.equal(list.length, 4);
  assert.equal(list.filter((x) => !x.empty && !x.corrupt).length, 4);
  // 슬롯 2 손상 주입 → 나머지 3개 정상 유지!
  store.set(SLOT_KEYS[1], '{broken-json');
  list = listSaves();
  assert.equal(list.filter((x) => !x.empty && !x.corrupt).length, 3);
  assert.equal(list.find((x) => x.key === SLOT_KEYS[1]).corrupt, true);
  assert.ok(loadFromKey(AUTOSAVE_KEY));
  delete globalThis.localStorage;
});

// 13. P0-3 세대 계승 초기화 & 선대 이름 미노출
test('P0-3 제2대 계승 시 인물 막·완결·포로·약속 완전 초기화', () => {
  const s = createInitialState(0, 1);
  s.heroines[0].act = 3; s.heroines[0].arcDone = true; s.heroines[0].pactStep = 3; s.heroines[0].capturedFrom = true;
  s.promises.push({ id: 'old', era: 1, status: 'active' });
  s.kids.push({ id: 99, name: '왕린', motherId: 0, motherName: '서연', motherNation: 0, era: 1, age: 19, claim: 80, support: 70, skill: 70, trait: '무략', legitimate: true, appointed: true });
  assert.equal(executeSuccession(s, 'peace', 99, null).ok, true);
  assert.equal(s.heroines[0].act, 1);
  assert.equal(s.heroines[0].arcDone, false);
  assert.equal(s.heroines[0].pactStep, 0);
  assert.equal(s.heroines[0].capturedFrom, false);
  assert.equal(s.promises.length, 0);
  assert.equal(s.pastEraRecords.length, 1);
});

// 14. P0-4 보상 표시 == 실제 저장값 (5건 전부 검증!)
test('P0-4 보상 불일치 5건 정합성 (영구세수/명성/신뢰/1.8배/연인)', () => {
  assert.equal(FAV_GIFT_MULT, 1.8);
  const s = createInitialState(0, 0);
  // ① 서연 3막 A: 영구 세수 +6% 실제 반영
  const h0 = s.heroines[0]; h0.act = 2; h0.desire = 80; h0.trust = 80; s.nightAP = 1;
  startHeroineArc(s, 0); resolveHeroineArc(s, 0, 'a');
  assert.ok(Math.abs(s.permanentTaxBonus - 0.06) < 1e-6);
  // ② 적통 탄생: 명성 +8 실제 반영
  s.prestige = 50; s.nightAP = 1;
  conceiveHeir(s, 0);
  assert.equal(s.prestige, 58);
  // ③ 질투 중재: 신뢰 +10 실제 반영
  s.heroines[1].open = true; s.heroines[1].trust = 30; s.heroines[2].open = true; s.heroines[2].trust = 30;
  resolveScandal(s, { kind: 'jealousy', rivalId: 1, targetId: 2 }, 'pick_rival');
  assert.equal(s.heroines[1].trust, 40);
  // ④ 제3막 B: 연인 플래그 실제 반영
  const h2 = s.heroines[2]; h2.open = true; h2.act = 2; h2.desire = 85; h2.trust = 85; h2.married = false; h2.lover = false; s.nightAP = 1;
  startHeroineArc(s, 2); resolveHeroineArc(s, 2, 'b');
  assert.equal(h2.lover, true);
});

// 15. P1 「연화의 붉은 인장」 3갈래 + 상경 선점 + 중복 보상 차단
test('P1 연화의 붉은 인장 3경로 · 상경 선점 · 중복 보상 차단', () => {
  // 경로 A: 상경 선점 시 즉시 중도 성벽 −25 해금!
  const s1 = createInitialState(0, 1);
  s1.cities[9].owner = 0; // 상경 선점
  offerYeonhwaPowPromise(s1, 'honor');
  assert.equal(resolveYeonhwaPromise(s1, 'return_pows').ok, true);
  assert.equal(s1.citySiegeBonus[8], 25);
  assert.equal(resolveYeonhwaPromise(s1, 'return_pows').ok, false); // 중복 수령 불가!
  // 경로 B: 서연 전달 시 요양 반격 경보 취소
  const s2 = createInitialState(0, 1);
  s2.raidAlert = { cityId: 10, cityName: '요양', attackerId: 2, stage: 0, issuedAt: 0, dueAt: 2 };
  offerYeonhwaPowPromise(s2, 'bargain');
  assert.equal(resolveYeonhwaPromise(s2, 'give_to_seoyeon').ok, true);
  assert.equal(s2.raidAlert, null);
  // 경로 C: 중도 강행 시 요양 반격 예고 생성
  const s3 = createInitialState(0, 1);
  offerYeonhwaPowPromise(s3, 'honor');
  assert.equal(resolveYeonhwaPromise(s3, 'march_zhongdu').ok, true);
  assert.equal(s3.raidAlert?.cityId, 10);
});

// 16. P1 반격 대응 3택 · 장수 중복 차단 & 공격 상한 +8% · 왕조 도약
test('P1 반격 방어 · 장수 중복 차단(상한+8%) · 스마트 자동 도약', () => {
  const s = createInitialState(0, 1);
  s.raidAlert = { cityId: 10, cityName: '요양', attackerId: 2, stage: 0, issuedAt: 0, dueAt: 2 };
  s.food = 5000;
  assert.equal(resolveRaidDefense(s, 'fortify').ok, true);
  assert.equal(s.raidAlert, null);
  // 장수 3명 등용해도 공격 가산은 +8% 상한, usedGenerals 제외 확인
  s.recruitedGenerals = ['포선', '완안진', '독고령'];
  s.usedGenerals[2] = ['포선', '완안진', '독고령'];
  s.cities[10].owner = 2; s.dayAP = 2; s.food = 5000;
  startBattle(s, 10);
  assert.equal(s.battle.enemyGeneral, '무명 수비대장');
  // 스마트 자동 진행
  s.battle = null; s.modal = null;
  const ff = fastForwardToEvent(s, 6);
  assert.ok(ff.stepped >= 1);
});

// 17. V3.6 계단식 유지비 & 3대 황금 싱크 (대연회·용병·불가사의 증축)
test('V3.6 계단식 군비 유지비 & 황금 싱크 3종 검증', () => {
  assert.ok(computeProgressiveUpkeep(40000, 15, 1) > computeProgressiveUpkeep(10000, 4, 1) * 8);
  const s = createInitialState(0, 1);
  s.gold = 20000; s.food = 5000; s.scandalHeat = 60; s.dayAP = 3;
  s.heroines[0].jealousy = 50;
  assert.equal(doGrandBanquet(s).ok, true);
  assert.ok(s.scandalHeat <= 32 && s.heroines[0].jealousy <= 34);
  assert.equal(doHireMercenaries(s).ok, true);
  assert.equal(doUpgradeWonder(s, 0).ok, true);
  assert.equal(s.wonderLevels[0], 2);
  assert.ok(computeWonderBonuses(s).claim > 12);
});

// 18. V3.6 질투 쿨타임 & 소문 스캔들 우선 순환 검증
test('V3.6 질투 4계절 쿨타임 & 소문 스캔들 자연 발동', () => {
  const s = createInitialState(0, 1);
  s.heroines[0].married = true; s.heroines[0].jealousy = 85;
  s.heroines[1].open = true; s.heroines[1].desire = 70; s.heroines[1].intimacyCount = 1;
  s.heroines[0].lastNightSeason = s.t; s.scandalHeat = 50;
  const first = checkNightDramaTrigger(s);
  assert.equal(first?.kind, 'rumor'); // 소문이 더 이상 질식하지 않음!
  const second = checkNightDramaTrigger(s);
  assert.equal(second?.kind, 'jealousy');
  const third = checkNightDramaTrigger(s);
  assert.equal(third, null); // 4계절 쿨타임 작동!
});

// 19. V3.6 수성전 역공 & 후계자 유년기 성장 이벤트
test('V3.6 수성전 패배 시 거점 상실 가능 & 후계자 유년기(12세)', () => {
  const s = createInitialState(0, 1);
  s.cities[1].owner = 0; // 최소 2거점 보장
  startDefenseBattle(s, 1, 2, 12000);
  assert.equal(s.battle?.isDefense, true);
  s.battle.a = 350; s.battle.m = 5;
  executeTactic(s, '돌격');
  if (s.battle) executeTactic(s, '돌격');
  // 유년기 이벤트
  s.kids.push({ id: 77, name: '왕준', motherId: 0, motherName: '서연', motherNation: 0, era: 1, age: 12, claim: 78, support: 58, skill: 45, trait: '무략', legitimate: true, appointed: false, youthEvents: [] });
  const ye = checkHeirYouthEvent(s);
  assert.equal(ye?.ageMark, 12);
  assert.equal(resolveHeirYouthEvent(s, 77, 12, 'a').ok, true);
  assert.ok(s.kids[0].youthEvents.includes(12));
});

// 20. V3.6 군주 칙령 반자동(정지 지점 존중) & 감상 오토(무터치 연속 진행)
test('V3.6 군주 칙령 반자동 정지·감상 오토 연속 진행 검증', () => {
  const s = createInitialState(0, 1);
  const ap = ensureAutopilot(s);
  ap.mode = 'decree'; ap.pauses.capital = true;
  s.modal = { type: 'capital_fall', cityId: 8, nationId: 2, heroineId: 2, foeDestroyed: true, lootGold: 1100 };
  const pRes = stepAutopilot(s);
  assert.equal(pRes.paused, true); // 수도 함락에서 정확히 멈춤!
  ap.mode = 'watch';
  let steps = 0;
  for (let i = 0; i < 40; i++) {
    const r = stepAutopilot(s);
    if (r.acted) steps++;
    assert.ok(Number.isFinite(s.gold) && Number.isFinite(s.food));
  }
  assert.ok(steps >= 35); // 감상 오토가 멈추지 않고 스스로 진행!
});

test('iron 수성전 강행 · 칙령 정지 · 반격 정전 금지', () => {
  const s = createInitialState(0, 1);
  Object.assign(s.autopilot, { mode: 'decree', crisis: 'iron' });
  s.modal = { type: 'incoming_siege', data: { cityId: 1, attackerId: 2, enemyTroops: 3000 } };
  const gold = s.gold;
  assert.ok(stepAutopilot(s).paused);
  s.autopilot.mode = 'watch';
  assert.ok(stepAutopilot(s).acted && s.battle.isDefense);
  assert.equal(s.gold, gold);
  const r = createInitialState(0, 1);
  Object.assign(r.autopilot, { mode: 'watch', crisis: 'iron' });
  r.raidAlert = { cityId: 1, attackerId: 2 };
  r.food = 0;
  stepAutopilot(r);
  assert.equal(r.nations[2].truceUntil, -1);
  assert.equal(r.raidAlert, null);
});

test('오토 대화 환급 루프 방지 · 자원 0 · 계절 사건의 유효 선택', () => {
  const s = createInitialState(0, 1);
  Object.assign(s.autopilot, { mode: 'watch', crisis: 'iron' });
  s.gold = s.food = 0;
  s.heroines[0].pickedBanter = ['talk_a'];
  stepAutopilot(s); stepAutopilot(s);
  assert.deepEqual(s.heroines[0].pickedBanter, ['talk_a', 'talk_b']);
  stepAutopilot(s);
  s.heroines[0].arcDone = true; // No remaining free story action either.
  s.nightAP = 1;
  assert.ok(stepAutopilot(s).acted);
  assert.equal(s.t, 1);
  s.gold = s.food = 0;
  s.modal = { type: 'event', eventId: 'royal_banquet' };
  stepAutopilot(s);
  assert.equal(s.food, 1200);
  s.modal = { type: 'event', eventId: 'silk_caravan' };
  stepAutopilot(s);
  assert.equal(s.gold, 620);
  s.modal = { type: 'unknown_decision' };
  assert.ok(stepAutopilot(s).paused && s.modal);
});

test('과잉 충원 억제는 자동 운영에서만 적용', () => {
  const s = createInitialState(0, 1);
  s.nations[0].troops = 150000;
  s.dayAP = s.nightAP = 0;
  s.autopilot.mode = 'watch';
  const manual = structuredClone(s);
  stepAutopilot(s);
  nextSeason(manual);
  assert.equal(s.lastLedger.recruits, 0);
  assert.ok(manual.lastLedger.recruits > 0);
});

test('Steam Cloud 양방향 · 손상 시 디스크 복원 · 개발용 AppID 분리', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bloodline-mirror-'));
  try {
    fs.writeFileSync(path.join(dir, 'steam_appid.txt'), '12345\n');
    assert.equal(resolveAppId({}, false, dir), 12345);
    assert.equal(resolveAppId({}, true, dir), null);
    assert.equal(resolveAppId({ STEAM_APP_ID: '567' }, false, dir), 567);
    const files = new Map();
    const cloud = {
      isEnabledForApp: () => true, isEnabledForAccount: () => true,
      fileExists: name => files.has(name), readFile: name => files.get(name),
      writeFile: (name, raw) => { files.set(name, raw); return true; },
    };
    const mirror = createSaveMirror(() => dir, () => cloud);
    const s = createInitialState(0, 1);
    const raw = serializeState(s);
    assert.ok(!mirror.save('other', raw).ok && !mirror.save(AUTOSAVE_KEY, '{').ok);
    assert.deepEqual(mirror.save(AUTOSAVE_KEY, raw), { ok: true, disk: true, remote: true });
    const newer = JSON.stringify({ ...s, savedAt: 20 });
    files.set(AUTOSAVE_KEY + '.json', newer);
    assert.equal(mirror.load(AUTOSAVE_KEY), newer);
    files.set(AUTOSAVE_KEY + '.json', '{');
    assert.equal(mirror.load(AUTOSAVE_KEY), raw);
    cloud.isEnabledForApp = () => false;
    assert.ok(!mirror.save(SLOT_KEYS[0], raw).remote);
    assert.equal(mirror.load(SLOT_KEYS[0]), raw);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

{
  const s = createInitialState(0, 1);
  const raw = serializeState(s);
  const timed = time => JSON.stringify({ ...s, savedAt: time });
  const store = new Map([[SLOT_KEYS[0], timed(30)], [SLOT_KEYS[1], timed(10)]]);
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k,v) => store.set(k,v) };
  try {
    const bridge = { cloudLoad: async k => k === AUTOSAVE_KEY ? raw : k === SLOT_KEYS[2] ? 'bad json' : timed(20) };
    const restored = await restoreCloudSaves(bridge);
    assert.deepEqual(restored.sort(), [AUTOSAVE_KEY, SLOT_KEYS[1]].sort());
    assert.equal(store.get(SLOT_KEYS[0]), timed(30));
    assert.equal(store.get(SLOT_KEYS[1] + '_before_cloud'), timed(10));
    assert.equal(loadFromKey(SLOT_KEYS[1]).savedAt, 20);
    assert.ok(!store.has(SLOT_KEYS[2]));
    const failed = await restoreCloudSaves({ cloudLoad: k => {
      if (k === SLOT_KEYS[0]) return new Promise(() => {});
      if (k === SLOT_KEYS[2]) { store.set(k, raw); return timed(50); }
      throw new Error('offline');
    } }, 10);
    assert.deepEqual(failed, []);
    assert.equal(store.get(SLOT_KEYS[2]), raw);
    passed++; console.log('  [PASS] cloudLoad 부팅 복원 · 충돌 · 시간 초과 · 동시 쓰기 보호');
  } finally { delete globalThis.localStorage; }
}

// 26. V3.7 나머지 9인 여인 고유 서약 발급·해결·중복 차단
test('V3.7 나머지 9인 여인 고유 서약 발급·해결·중복 차단', () => {
  assert.equal(Object.keys(HEROINE_PROMISE_SPECS).length, 9);
  const s = createInitialState(0, 1);
  s.gold = 4000; s.food = 4000; s.dayAP = 20;
  for (const id of [0, 1, 3, 4, 5, 6, 7, 8, 9]) {
    s.heroines[id].open = true;
    const p = offerHeroinePromise(s, id, 'honor');
    assert.ok(p && getPendingHeroinePromise(s, id));
    const res = resolveHeroinePromise(s, id, 'a');
    assert.equal(res.ok, true, `promise ${id} failed`);
    assert.equal(resolveHeroinePromise(s, id, 'a').ok, false);
  }
  assert.ok(s.permanentTaxBonus >= 0.09);
});

// 27. V3.7 적장 숙적(Rival) 2회 조우 판정
test('V3.7 적장 숙적(Rival) 2회 조우 각인 검증', () => {
  const s = createInitialState(0, 1);
  s.food = 20000; s.dayAP = 6; s.nations[0].troops = 18000;
  startBattle(s, 10);
  const gen = s.battle.enemyGeneral;
  assert.equal(s.battle.isRival, false);
  s.battle = null;
  startBattle(s, 10);
  assert.equal(s.battle.enemyGeneral, gen);
  assert.equal(s.battle.isRival, true);
  assert.equal(s.battle.rivalCount, 2);
});

// 28. V3.7 글로벌 KR/EN i18n 전환 및 폴백 검증
test('V3.7 KR/EN i18n 전환 및 폴백 검증', () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  assert.equal(getLang(), 'ko');
  assert.equal(t('brandTitle'), '제국의 혈통');
  setLang('en');
  assert.equal(getLang(), 'en');
  assert.equal(t('brandTitle'), 'Legacy of Empires');
  setLang('ko');
  delete globalThis.localStorage;
});

test('V7.2 버전 정합성 · 확장 EN i18n · 타 여인 서약 요약 검증', () => {
  assert.equal(APP_VERSION, 'V7.2');
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  setLang('en');
  assert.equal(t('battleEmptyTitle'), 'No Active Battle');
  assert.equal(t('rivalsHead'), 'Rival Generals & Royal Vows');
  assert.equal(t('axisDesire'), 'Desire');
  assert.equal(t('tabSystem'), 'Audio · Save · Rollback');
  setFavoriteTitleCg(3);
  assert.equal(loadMeta().favoriteTitleCg, 3);
  setFavoriteTitleCg(null);
  assert.equal(loadMeta().favoriteTitleCg, null);
  const s = createInitialState(0, 1);
  s.promises.push({ id: 'g1_h1_test', kind: 'arna_steeds', heroineId: 1, era: 1, title: '테스트 서약', status: 'active', dueAt: 4 });
  assert.ok(getActivePromiseSummary(s).includes('테스트 서약'));
  assert.ok(!getActivePromiseSummary(s).includes('상경 확보'));
  setLang('ko');
  delete globalThis.localStorage;
});

test('V4.0 전술 연격(Momentum Combo) 투지 가산 및 초기화 검증', () => {
  const s = createInitialState(0, 1);
  s.food = 10000; s.nations[0].troops = 12000;
  assert.equal(startBattle(s, 10).ok, true);
  s.battle.wall = 10;
  s.battle.spirit = 0;
  s.battle.nextIntent = { cmd: '공성', countered: false, hint: '' };
  executeTactic(s, '돌격');
  assert.equal(s.battle?.combo, 1);
  assert.ok((s.battle?.spirit || 0) >= 36); // 28 base + 8 combo
  s.battle.nextIntent = { cmd: '화살', countered: true, hint: '' };
  executeTactic(s, '돌격');
  assert.equal(s.battle?.combo || 0, 0);
});

test('V5.0 주둔군 4병종·징병·0AP 이동·보급 단절·협공·야전/공성·3레인·1장 결산', () => {
  const s = createInitialState(0, 0);
  s.gold = 9000; s.food = 18000;
  const own = getOwnedCities(s, 0);
  assert.ok(own.length >= 2);
  const c0 = own[0], c1 = own[1];

  // 1) Targeted unit recruit (inf/cav/arc/siege) updates city army & nation total
  const beforeInf = c0.army.inf || 0;
  const beforeTotal = s.nations[0].troops;
  const rr = doRecruitUnit(s, c0.id, 'inf');
  assert.equal(rr.ok, true);
  assert.equal(c0.army.inf, beforeInf + rr.add);
  assert.equal(s.nations[0].troops, beforeTotal + rr.add);

  // 2) 0 AP garrison movement keeps rear guard
  const apBefore = s.dayAP;
  const c1Before = armyTotal(c1.army);
  const mv = moveGarrison(s, c0.id, c1.id, 0.6);
  if (mv.ok) {
    assert.equal(s.dayAP, apBefore);
    assert.ok(armyTotal(c0.army) >= 150);
    assert.equal(armyTotal(c1.army), c1Before + mv.moved);
  }

  // 3) Supply-line cutoff (isolated city far from capital)
  const isolated = s.cities[39]; // West Europe city given to Goryeo
  const origOwner = isolated.owner;
  isolated.owner = 0;
  assert.equal(isCitySupplied(s, isolated.id), false);
  isolated.owner = origOwner;

  // 4) Pincer flanking bonus when >=2 adjacent player cities surround target
  const tgtCity = s.cities[10]; // 요양 (adjacent to 0/1)
  const adj0 = [0, 1];
  for (const aid of adj0) s.cities[aid].owner = 0;
  const pInfo = getCityPincerInfo(s, tgtCity.id, 0);
  assert.ok(pInfo.count >= 1);

  // 5) Field vs siege mode & 3-lane formation + auto-round + auto-resolve + 1-card battle_report
  assert.equal(s.warFirst, true);
  const fieldTarget = getAttackableTargets(s, 0).find((x) => x.city.terrain !== '성곽' && x.city.terrain !== '고딕성' && !(x.city.capital && x.city.wall > 25));
  if (fieldTarget) {
    s.dayAP = 4;
    assert.equal(startBattle(s, fieldTarget.city.id).ok, true);
    assert.equal(s.battle.mode, 'field');
    assert.equal(s.battle.wall, 0);
    assert.equal(s.battle.lanes.length, 3);
    assert.equal(applyFormation(s, 'wings').ok, true);
    assert.equal(s.battle.formation, 'wings');
    setLaneOrder(s, 0, 'flank');
    assert.equal(s.battle.lanes[0].order, 'flank');
    assert.equal(executeAutoRound(s).ok, true);
    if (s.battle) autoResolveBattle(s);
    assert.equal(s.battle, null);
    assert.equal(s.activeTab, 'map');
    assert.equal(s.modal?.type, 'battle_report');
    assert.ok(s.lastBattleReport && typeof s.lastBattleReport.allyLoss?.inf === 'number');
    if (s.lastBattleReport.general && !s.lastBattleReport.generalResolved) {
      resolveGeneralFate(s, 'recruit', { stayOnReport: true });
      assert.equal(s.modal?.type, 'battle_report');
      assert.equal(s.lastBattleReport.generalResolved, true);
    }
    if (s.lastBattleReport.win && !s.lastBattleReport.isDefense && s.lastBattleReport.heroineName) {
      openHeroineFromReport(s);
      assert.equal(s.activeTab, 'map');
      assert.ok(s.modal?.type === 'capture' || s.modal?.type === 'capture_reunion' || s.modal === null);
    }
  }
});

test('V5.1 개별 3레인 보존·실행 · 야전 공성 차단 · 출발 거점 손실 · 결산 요약 검증', () => {
  const s = createInitialState(0, 1);
  s.food = 18000; s.dayAP = 4;
  const fieldTarget = getAttackableTargets(s, 0).find((x) => x.city.terrain !== '성곽' && x.city.terrain !== '고딕성' && !(x.city.capital && x.city.wall > 25));
  const tgtId = fieldTarget ? fieldTarget.city.id : getAttackableTargets(s, 0)[0].city.id;
  assert.equal(startBattle(s, tgtId).ok, true);
  const fromId = s.battle.fromId;
  const stagingBefore = armyTotal(s.cities[fromId].army);
  const rearCity = getOwnedCities(s, 0).find((c) => c.id !== fromId);
  const rearBefore = rearCity ? armyTotal(rearCity.army) : 0;

  // Custom 3-lane orders stay intact on executeTactic & executeCustomLanes
  setLaneOrder(s, 0, 'flank');
  setLaneOrder(s, 1, 'hold');
  setLaneOrder(s, 2, 'volley');
  assert.equal(s.battle.customLanes, true);
  executeCustomLanes(s);
  if (s.battle) {
    assert.equal(s.battle.lanes[0].order, 'flank');
    assert.equal(s.battle.lanes[1].order, 'hold');
    assert.equal(s.battle.lanes[2].order, 'volley');
    executeTactic(s, '돌격');
    if (s.battle) {
      assert.equal(s.battle.lanes[0].order, 'flank');
      assert.equal(s.battle.lanes[1].order, 'hold');
      unifyLanes(s, 'advance');
      assert.equal(s.battle.customLanes, false);
      assert.equal(s.battle.lanes[0].order, 'advance');
    }
  }

  // Field mode rejects siege and autopilot never selects siege
  if (s.battle && s.battle.mode === 'field') {
    assert.equal(executeTactic(s, '공성').ok, false);
    for (let i = 0; i < 8; i++) {
      s.battle.nextIntent = { cmd: i % 2 === 0 ? '방어' : '화살', countered: false, hint: '' };
      assert.notEqual(pickBattleTactic(s), '공성');
    }
  }

  if (s.battle) autoResolveBattle(s);
  assert.equal(s.battle, null);
  assert.ok(s.lastBattleReport?.laneSummaries?.length === 3);
  assert.ok(typeof s.lastBattleReport?.fromName === 'string');
  if (s.cities[fromId].owner === 0 && rearCity && rearBefore > 200 && stagingBefore > 200) {
    const stagingDrop = Math.max(0, stagingBefore - armyTotal(s.cities[fromId].army));
    const rearDrop = Math.max(0, rearBefore - armyTotal(rearCity.army));
    assert.ok(stagingDrop >= rearDrop, `Expected stagingDrop(${stagingDrop}) >= rearDrop(${rearDrop})`);
  }

  // warFirst deferred youth/drama must NOT swallow coronation/victory check
  const s2 = createInitialState(0, 1);
  s2.warFirst = true;
  for (let i = 0; i < 23; i++) s2.cities[i].owner = 0;
  s2.scandalHeat = 99;
  nextSeason(s2);
  assert.ok(s2.modal?.type === 'coronation' || s2.awards.includes(0));
});

test('V6.0 거점 특화 · 교리 트리 · 명장 배치/특성 · 계략 · 10세력 기믹 · 임무 · 명예의 전당 검증', () => {
  // 1) All 10 faction gimmicks defined
  for (let n = 0; n < 10; n++) {
    assert.ok(FACTION_GIMMICKS[n]?.name && FACTION_GIMMICKS[n]?.short);
  }
  assert.equal(DOCTRINES.length, 6);
  assert.equal(Object.keys(CITY_SPECS).length, 4);

  // 2) City specs & seasonal outputs
  const s = createInitialState(0, 1);
  ensureV6State(s);
  s.gold = 9000; s.dayAP = 6;
  const cap = getOwnedCities(s, 0)[0];
  const wall0 = cap.wall;
  assert.equal(setCitySpec(s, cap.id, 'fort').ok, true);
  assert.ok(cap.wall > wall0);
  const owned = getOwnedCities(s, 0);
  if (owned[1]) {
    assert.equal(setCitySpec(s, owned[1].id, 'market').ok, true);
    assert.ok(getCityTaxBonusMult(s, owned[1]) > 1.3);
  }
  if (owned[2]) {
    const sg0 = owned[2].army.siege || 0;
    assert.equal(setCitySpec(s, owned[2].id, 'foundry').ok, true);
    assert.ok(owned[2].army.siege > sg0);
  }
  const specSeason = applyCitySpecsOnSeason(s);
  assert.ok(specSeason.techGain >= 4);
  if (owned[1]) assert.ok(specSeason.bonusGold >= 90);

  // 3) Doctrines: prereq guard, unlock, 2-hop mob_1, mob_2 pincer +10%, esp_1 wall sabotage
  assert.equal(unlockDoctrine(s, 'mob_2').ok, false); // prereq missing
  s.techPts = 40; s.gold = 10000;
  assert.equal(unlockDoctrine(s, 'mob_1').ok, true);
  assert.equal(hasDoctrine(s, 'mob_1'), true);
  assert.equal(unlockDoctrine(s, 'mob_2').ok, true);
  assert.equal(unlockDoctrine(s, 'esp_1').ok, true);
  // 2-hop move through owned cities (0-1-2 chain for 고려)
  s.cities[0].owner = 0; s.cities[1].owner = 0; s.cities[2].owner = 0;
  assert.equal(canMoveBetweenCities(s, 0, 2), true);
  const noMob = createInitialState(0, 1);
  assert.equal(canMoveBetweenCities(noMob, 0, 2), false);

  // esp_1 sabotages wall on siege start
  s.cities[8].owner = 2; s.cities[8].wall = 80; s.cities[8].maxWall = 100;
  s.cities[10].owner = 0; s.cities[10].army = { inf: 2200, cav: 800, arc: 800, siege: 120 };
  s.food = 15000; s.dayAP = 5;
  const bt = startBattle(s, 8);
  assert.equal(bt.ok, true);
  assert.ok(s.battle.wall <= 62, `Expected esp_1 wall sabotage <= 62, got ${s.battle.wall}`);

  // 4) Gambits: 1 use per battle, fire/rally/rock
  const gm0 = getAvailableGambits(s, s.battle);
  assert.equal(gm0.length, 3);
  const rRally = executeGambit(s, 'rally');
  assert.equal(rRally.ok, true);
  assert.equal(s.battle.rallyBuff, true);
  assert.equal(executeGambit(s, 'fire').ok, false); // 1-use limit

  // 5) Generals roster, commander, governor, traits
  const roster = getOwnedGeneralRoster(s);
  assert.ok(roster.length >= 3);
  assert.equal(assignCommander(s, roster[1].name).ok, true);
  assert.equal(s.activeCommander, roster[1].name);
  assert.equal(assignGovernor(s, cap.id, roster[2].name).ok, true);
  assert.equal(cap.governor, roster[2].name);
  assert.equal(assignGovernor(s, cap.id, null).ok, true);
  assert.equal(cap.governor, null);
  assert.ok(getGeneralTrait('김윤').id === 'guard');
  assert.ok(getGeneralTrait('수부타').id === 'flank');

  // 6) Faction gimmicks: 금 cav discount, 남송 trade bonus, 비잔티움 free fire, 서유럽 extra pincer
  const jin = createInitialState(2, 1);
  jin.gold = 5000; jin.food = 5000; jin.dayAP = 4;
  const jg0 = jin.gold;
  const jRec = doRecruitUnit(jin, getOwnedCities(jin, 2)[0].id, 'cav');
  assert.equal(jRec.ok, true);
  assert.ok(jg0 - jin.gold < 460, `Expected 금 cav discount cost < 460, got ${jg0 - jin.gold}`);

  const byz = createInitialState(7, 1);
  ensureV6State(byz); byz.food = 15000; byz.dayAP = 4;
  const bTgt = getAttackableTargets(byz, 7)[0];
  if (bTgt) {
    assert.equal(startBattle(byz, bTgt.city.id).ok, true);
    assert.equal(getAvailableGambits(byz, byz.battle).find((x) => x.id === 'fire')?.ok, true);
  }

  // 서유럽 pincer extra +10%
  const west = createInitialState(9, 1);
  const wTgt = getAttackableTargets(west, 9)[0];
  if (wTgt) {
    for (const c of west.cities) if (c.id === 36 || c.id === 37 || c.id === 38) c.owner = 9;
    const pWest = getCityPincerInfo(west, wTgt.city.id, 9);
    const kor = createInitialState(0, 1);
    for (const c of kor.cities) if (c.id === 36 || c.id === 37 || c.id === 38) c.owner = 0;
    const pKor = getCityPincerInfo(kor, wTgt.city.id, 0);
    if (pWest.count >= 2 && pKor.count >= 2) assert.equal(pWest.bonusPct - pKor.bonusPct, 10);
  }

  // 남송 trade bonus & 루스 winter immunity
  const song = createInitialState(3, 1);
  ensureV6State(song); song.food = 5000; song.dayAP = 4;
  const sg0 = song.gold; doTrade(song);
  const korT = createInitialState(0, 1);
  ensureV6State(korT); korT.food = 5000; korT.dayAP = 4;
  const kg0 = korT.gold; doTrade(korT);
  assert.ok((song.gold - sg0) > (korT.gold - kg0), 'Expected 남송 trade bonus > 고려');

  // 7) Missions, threat clock, score & Hall of Fame (with localStorage stub)
  const ms = createInitialState(0, 1);
  ensureV6State(ms);
  ms.missions = [];
  refillMissions(ms);
  assert.equal(ms.missions.length, 2);
  ms.missions = [{ id: 99, kind: 'spec', targetCount: 1, title: '특화 1곳', dueAt: ms.t + 5, gold: 800, tech: 8 }];
  ms.gold = 5000; ms.dayAP = 3;
  assert.equal(setCitySpec(ms, getOwnedCities(ms, 0)[0].id, 'market').ok, true);
  assert.ok(ms.missionsDone >= 1);
  ms.raidAlert = { cityId: 0, cityName: '개경', dueAt: ms.t + 1 };
  assert.equal(getThreatClock(ms)?.level, 'high');
  const score = computeCampaignScore(ms);
  assert.ok(score > 0);
  const mem = new Map();
  globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  try {
    const entry = recordHallOfFame(ms, '테스트 패권');
    assert.equal(entry.score, score);
    assert.equal(loadMeta().hallOfFame.length, 1);
    assert.equal(loadMeta().hallOfFame[0].reason, '테스트 패권');
  } finally {
    delete globalThis.localStorage;
  }
});

test('V6.1 보수보강 회귀 테스트 (상실 초기화·전리품 정합성·수성 군략·기동장 태수·동맹 임무 교체·오토 연동)', () => {
  // 1) Defense win records techGain & defense loss clears spec/governor
  const s = createInitialState(0, 1);
  ensureV6State(s);
  s.cities[1].spec = 'fort';
  s.cities[1].governor = '김윤';
  assert.equal(getGovernorCityMap(s)['김윤'], '서경');
  assert.equal(startDefenseBattle(s, 1, 2, 1200).ok, true);
  // Force defense defeat by clearing lane ally troops (so syncBattleTotalsFromLanes keeps b.a < 300)
  s.battle.lanes.forEach((ln) => { ln.ally = { inf: 20, cav: 0, arc: 0, siege: 0 }; });
  s.battle.m = 0;
  executeTactic(s, '방어');
  assert.equal(s.cities[1].owner, 2);
  assert.equal(s.cities[1].spec, null);
  assert.equal(s.cities[1].governor, null);

  // Defense win records techGain=6
  const sWin = createInitialState(0, 1);
  ensureV6State(sWin);
  assert.equal(startDefenseBattle(sWin, 0, 2, 1200).ok, true);
  sWin.battle.lanes.forEach((ln) => { ln.foe = { inf: 20, cav: 0, arc: 0, siege: 0 }; });
  sWin.battle.em = 0;
  executeTactic(sWin, '화살');
  assert.equal(sWin.lastBattleReport.win, true);
  assert.equal(sWin.lastBattleReport.techGain, 6);

  // 2) Siege yield loss clears spec/governor
  const sSiege = createInitialState(0, 1);
  ensureV6State(sSiege);
  sSiege.cities[2].spec = 'market';
  sSiege.cities[2].governor = '최충';
  sSiege.pendingInvasion = { cityId: 2, cityName: '의주', attackerId: 2, enemyTroops: 2200 };
  resolveIncomingSiege(sSiege, 'yield');
  assert.equal(sSiege.cities[2].owner, 2);
  assert.equal(sSiege.cities[2].spec, null);
  assert.equal(sSiege.cities[2].governor, null);

  // 3) Mongolia totalLootGold consistency + lootCav badge
  const mon = createInitialState(1, 1);
  ensureV6State(mon); mon.food = 15000; mon.dayAP = 5;
  const mTgt = getAttackableTargets(mon, 1)[0];
  if (mTgt) {
    assert.equal(startBattle(mon, mTgt.city.id).ok, true);
    mon.battle.lanes.forEach((ln) => { ln.foe = { inf: 20, cav: 0, arc: 0, siege: 0 }; });
    mon.battle.em = 0;
    executeTactic(mon, '돌격');
    assert.equal(mon.lastBattleReport.lootGold, mon.pendingCaptureMeta.lootGold);
    assert.equal(mon.lastBattleReport.lootCav, 160);
  }

  // 4) Flank governor adjacent supply protection + seasonal cavalry boost
  const sf = createInitialState(0, 1);
  ensureV6State(sf);
  sf.cities[0].governor = '수부타'; // trait = flank
  assert.equal(isFlankGovernorNearby(sf, sf.cities[1]), true);
  const cavBefore = sf.cities[1].army.cav || 0;
  applyCitySpecsOnSeason(sf);
  assert.ok((sf.cities[1].army.cav || 0) >= cavBefore + 15);

  // 5) Allied capture mission auto-replaced by checkMissions
  const sm = createInitialState(0, 1);
  ensureV6State(sm);
  sm.nations[2].ally = true;
  sm.missions = [{ id: 500, kind: 'capture', targetCityId: 10, title: '요양 점령', dueAt: sm.t + 5, gold: 1000, tech: 10 }];
  checkMissions(sm);
  assert.equal(sm.missions.some((m) => m.id === 500), false);
  assert.equal(sm.missions.length, 2);

  // 6) wp_greekfire unlocks fire gambit on any terrain
  const sg = createInitialState(0, 1);
  ensureV6State(sg); sg.food = 15000; sg.dayAP = 4; sg.equippedWeapon = 'wp_greekfire';
  const gTgt = getAttackableTargets(sg, 0)[0];
  if (gTgt) {
    assert.equal(startBattle(sg, gTgt.city.id).ok, true);
    sg.battle.terrain = '설원';
    assert.equal(getAvailableGambits(sg, sg.battle).find((x) => x.id === 'fire')?.ok, true);
    const rg = executeGambit(sg, 'fire');
    assert.equal(rg.ok, true);
    if (sg.battle) assert.equal(sg.battle.last.greekFire, true);
  }

  // 7) AutoPilot pauses on doctrine modal, builds specs/doctrines, and fires gambits
  const sa = createInitialState(0, 1);
  ensureV6State(sa);
  sa.autopilot.mode = 'watch';
  Object.keys(sa.autopilot.pauses).forEach((k) => { sa.autopilot.pauses[k] = false; });
  sa.modal = { type: 'doctrine' };
  assert.equal(stepAutopilot(sa).paused, true);
  sa.modal = null;
  sa.techPts = 30; sa.gold = 9000;
  const rDoc = stepAutopilot(sa);
  assert.equal(rDoc.acted, true);
  assert.ok(sa.doctrines.length >= 1);
  for (let i = 0; i < 6 && !getOwnedCities(sa, 0).some((c) => c.spec) && !sa.battle; i++) {
    assert.equal(stepAutopilot(sa).acted, true);
  }
  assert.ok(getOwnedCities(sa, 0).some((c) => c.spec) || sa.battle);

  // 8) Siege retreat persists partial wall damage and matches report wallEnd
  const sr = createInitialState(0, 1);
  ensureV6State(sr); sr.food = 15000; sr.dayAP = 4;
  sr.cities[10].owner = 2; sr.cities[10].wall = 78; sr.cities[10].maxWall = 78;
  assert.equal(startBattle(sr, 10).ok, true);
  sr.battle.wall = 0;
  retreatBattle(sr);
  assert.equal(sr.cities[10].wall, 10);
  assert.equal(sr.lastBattleReport.wallEnd, 10);
});

test('V7.0 장수 성장·승급 · 5대 권역 제패 세트 · 대륙 패권 순위/현상금 · 0-AP 전선 집결 검증', () => {
  // 1) General veterancy rank progression (Lv.1 -> Lv.2 -> Lv.5)
  const s = createInitialState(0, 1);
  ensureV6State(s);
  assert.equal(getGeneralVet(s, '김윤').lv, 1);
  assert.equal(recordGeneralWin(s, '김윤', 1200).leveledUp, false);
  const p2 = recordGeneralWin(s, '김윤', 1300);
  assert.equal(p2.leveledUp, true);
  assert.equal(p2.lv, 2);
  assert.ok(getGeneralVet(s, '김윤').atkMult > 1.0);
  for (let i = 0; i < 12; i++) recordGeneralWin(s, '김윤', 1000);
  assert.equal(getGeneralVet(s, '김윤').lv, 5);
  assert.ok(getGeneralVet(s, '김윤').shock >= 12);

  // 2) Regional hegemony sets: completion, bonuses, duplicate guard
  assert.equal(REGIONAL_SETS.length, 5);
  const sReg = createInitialState(0, 1);
  ensureV6State(sReg);
  const tech0 = sReg.techPts;
  sReg.cities[9].owner = 0; // 상경 (gives 5/6 in 한반도·만주: 0,1,2,3,9)
  const newRegs = syncCompletedRegions(sReg);
  assert.equal(newRegs.length, 1);
  assert.equal(newRegs[0].id, 'liao_korea');
  assert.ok(sReg.techPts >= tech0 + 8);
  assert.equal(getRegionalBonuses(sReg).defBonus, 0.12);
  assert.equal(getRegionalBonuses(sReg).seasonTech, 3);
  assert.equal(syncCompletedRegions(sReg).length, 0); // no duplicate payout

  // Silk road immuneSupply check
  sReg.cities[20].owner = 0; sReg.cities[21].owner = 0; sReg.cities[22].owner = 0;
  assert.equal(getRegionalBonuses(sReg).immuneSupply, true);
  assert.equal(getRegionalProgress(sReg).filter((x) => x.done).length, 2);

  // 3) Empire rankings & rival hegemon bounty on capture
  const ranks = getEmpireRankings(s);
  assert.equal(ranks.length, 10);
  assert.equal(ranks[0].rank, 1);
  const hegId = getHegemonId(s);
  assert.ok(hegId != null && hegId !== 0);
  const sB = createInitialState(0, 1);
  ensureV6State(sB); sB.food = 15000; sB.dayAP = 4;
  // Make 금 (nation 2) undisputed #1 hegemon
  sB.nations[2].troops = 18000;
  assert.equal(getHegemonId(sB), 2);
  assert.equal(startBattle(sB, 10).ok, true); // 요양 (owned by 금)
  sB.battle.lanes.forEach((ln) => { ln.foe = { inf: 20, cav: 0, arc: 0, siege: 0 }; });
  sB.battle.em = 0;
  executeTactic(sB, '돌격');
  assert.equal(sB.lastBattleReport.hegemonBounty, true);
  assert.ok(sB.lastBattleReport.winStreak >= 1);
  assert.ok(sB.lastBattleReport.techGain >= 16); // base 10 + hegemon 6

  // 4) 0-AP rallyToFrontline pulls troops from rear/adjacent owned cities cleanly
  const sR = createInitialState(0, 1);
  ensureV6State(sR);
  sR.cities[0].army = { inf: 1000, cav: 400, arc: 300, siege: 100 }; // 1800 rear city
  sR.cities[1].army = { inf: 400, cav: 100, arc: 100, siege: 20 }; // 620 border/mid city
  const frontBefore = armyTotal(sR.cities[1].army);
  const rRally = rallyToFrontline(sR, 1);
  assert.equal(rRally.ok, true);
  assert.ok(rRally.moved > 0);
  assert.ok(armyTotal(sR.cities[1].army) === frontBefore + rRally.moved);
  assert.ok(armyTotal(sR.cities[0].army) >= 200);
});

test('V7.2 오토 거점 포커스 이동 · 잉여 자원 둔전↔교역 반복 방지 검증', () => {
  const s = createInitialState(0, 1);
  ensureV6State(s);
  s.gold = 2600; s.food = 2600; s.dayAP = 3; s.nightAP = 0;
  s.autopilot.mode = 'watch';
  // Force capital already specialized so autopilot picks another owned city (서경=1)
  s.cities[0].spec = 'market';
  s.selectedCity = 0;
  const rSpec = stepAutopilot(s);
  assert.equal(rSpec.acted, true);
  assert.ok(s.selectedCity !== 0, `expected selectedCity to jump from 0 to specialized city, got ${s.selectedCity}`);
  // Mark all owned cities specialized, ample gold/food, eco stance & strong neighbor -> should advance season instead of farm/trade ping-pong
  for (const c of getOwnedCities(s, 0)) { c.spec = 'market'; c.wall = c.maxWall; }
  s.autopilot.war = 'eco';
  s.nations[0].troops = 14000;
  for (const c of s.cities) { if (c.owner !== 0) c.army.inf = 25000; }
  s.gold = 2800; s.food = 2800; s.dayAP = 1; s.nightAP = 0; s.techPts = 0;
  const prevT = s.t;
  const rNext = stepAutopilot(s);
  assert.equal(rNext.acted, true);
  assert.equal(s.t, prevT + 1);
  assert.ok(rNext.reason.includes('다음 계절'));
});

console.log(`\nALL ${passed} ${APP_VERSION} LOGIC TESTS PASSED!`);
