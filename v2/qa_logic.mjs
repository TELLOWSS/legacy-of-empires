// 제국의 혈통 V2 — 로직 검증 (6개국 × 4난이도 × 40계절 + 전투/간파/밀회/질투/암살/계승 전수)
import assert from 'node:assert/strict';
import { createInitialState, getAttackableTargets, validateState, serializeState } from './src/engine/state.js';
import { doRecruit, doFarm, doTrade, doEnvoy, nextSeason } from './src/engine/economy.js';
import { startBattle, executeTactic } from './src/engine/combat.js';
import { talkHeroine, feastHeroine, resolveBanterChoice, bribeHeroine, enterNightChamber, chooseNightOutcome, marryHeroine, conceiveHeir, resolveCapturePact, resolveScandal } from './src/engine/relationship.js';
import { educateHeir, appointHeir, executeSuccession } from './src/engine/dynasty.js';

// 1) 6국 × 4난이도 × 40계절 무결성 테스트 (960계절)
for (let n = 0; n < 6; n++) {
  for (let d = 0; d < 4; d++) {
    const s = createInitialState(n, d, `테스터${n}`);
    assert.equal(s.playerNation, n);
    assert.equal(s.heroines[n].open, true);
    for (let t = 0; t < 40; t++) {
      if (s.modal?.type === 'event') s.modal = null;
      if (s.modal?.type === 'scandal') resolveScandal(s, s.modal.data, s.modal.data.kind === 'jealousy' ? 'pick_rival' : 'deny');
      if (s.modal?.type === 'throne') executeSuccession(s, 'peace', s.modal.data.heir?.id, s.modal.data.rival?.id);
      if (s.modal?.type === 'victory') s.modal = null;
      if (t % 2 === 0 && s.dayAP > 0) doRecruit(s);
      if (t % 3 === 1 && s.dayAP > 0) doFarm(s);
      if (s.dayAP > 0 && s.food >= 500) doTrade(s);
      if (s.nightAP > 0) talkHeroine(s, n, false);
      nextSeason(s);
      assert.ok(Number.isFinite(s.gold) && s.gold >= 0, `gold invalid n=${n} d=${d} t=${t}`);
      assert.ok(Number.isFinite(s.food) && s.food >= 0, `food invalid n=${n} d=${d} t=${t}`);
      assert.ok(s.nations[n].troops >= 0, `troops invalid`);
      assert.equal(validateState(JSON.parse(serializeState(s))), true);
    }
  }
}
console.log('PASS: 6 nations × 4 difficulties × 40 seasons = 960 seasons clean');

// 2) 전투 상성 & 적 간파 역습 + 성벽 돌파 + 정복 회담 테스트
{
  const s = createInitialState(1, 0, '테무르'); // 몽골 초보
  for (let i = 0; i < 3; i++) { doRecruit(s); if (s.dayAP === 0) nextSeason(s); s.modal = null; }
  const targets = getAttackableTargets(s, 1);
  assert.ok(targets.length >= 2, '몽골 인접 타겟 확인');
  const tCity = targets.find((x) => x.city.terrain === '성곽')?.city || targets[0].city;
  assert.equal(startBattle(s, tCity.id).ok, true);
  assert.equal(executeTactic(s, '공성').ok, true);
  if (s.battle) {
    executeTactic(s, '공성');
    assert.ok(s.battle?.last?.countered === true || !s.battle, '반복 전술 간파 경고 작동 확인');
  }
  while (s.battle) {
    const cmd = s.battle.wall > 30 ? '공성' : (s.battle.round % 2 === 0 ? '우회' : '돌격');
    executeTactic(s, cmd);
  }
  console.log('PASS: battle ended win=', s.lastBattleReport.win, 'city=', s.lastBattleReport.cityName, 'rounds=', s.lastBattleReport.round);
  if (s.lastBattleReport.win) {
    assert.equal(s.modal?.type, 'capture');
    resolveCapturePact(s, s.modal.heroineId, 'respect');
    assert.equal(s.activeTab, 'court');
  }
}

// 3) 19+ 비밀 침전 + 암살 배신 + 혼인 + 적통/사생아 + 2세대 계승 테스트
{
  const s = createInitialState(0, 0, '왕현');
  s.gold = 9000;
  // 자국 서연과 깊은 관계 (전 행동 시네마틱 반환 포함 검증!)
  assert.equal(talkHeroine(s, 0, true).ok, true);
  assert.equal(s.modal?.type, 'cine_banter');
  resolveBanterChoice(s, 0, 'talk', 'a');
  assert.equal(s.modal?.step, 1);
  s.modal = null;
  nextSeason(s); s.modal = null;
  assert.equal(feastHeroine(s, 0, true).ok, true);
  assert.equal(s.modal?.type, 'cine_banter');
  resolveBanterChoice(s, 0, 'feast', 'a');
  assert.equal(s.modal?.step, 1);
  s.modal = null;
  nextSeason(s); s.modal = null;
  assert.equal(bribeHeroine(s, 0).ok, true);
  assert.equal(s.modal?.stamp, '밀약 성사');
  s.modal = null;
  nextSeason(s); s.modal = null;
  assert.equal(enterNightChamber(s, 0).ok, true);
  assert.equal(s.modal?.type, 'night');
  chooseNightOutcome(s, 0, 'wild');
  assert.equal(s.modal?.step, 1);
  s.modal = null;
  nextSeason(s); s.modal = null;
  feastHeroine(s, 0, false); nextSeason(s); s.modal = null;
  talkHeroine(s, 0, false); nextSeason(s); s.modal = null;
  assert.equal(marryHeroine(s, 0).ok, true);
  assert.equal(s.modal?.stamp, '정실 책봉');
  s.modal = null;
  nextSeason(s); s.modal = null;
  assert.equal(conceiveHeir(s, 0).ok, true);
  assert.equal(s.modal?.stamp, '적통 혈통');
  s.modal = null;
  assert.equal(s.kids.length, 1);
  const k = s.kids[0];
  educateHeir(s, k.id, '무략');
  k.age = 18;
  assert.equal(appointHeir(s, k.id).ok, true);
  // 암살 배신 분기 테스트 (경계 높고 신뢰 낮은 타국 인물)
  nextSeason(s); s.modal = null;
  s.heroines[2].open = true;
  s.heroines[2].desire = 60;
  s.heroines[2].trust = 30;
  s.heroines[2].guard = 72;
  const amb = enterNightChamber(s, 2);
  assert.equal(amb.ambush, true);
  assert.equal(s.modal?.data?.kind, 'assassination');
  resolveScandal(s, s.modal.data, 'confront');

  // 2세대 계승
  executeSuccession(s, 'peace', k.id, null);
  assert.equal(s.era, 2);
  assert.equal(s.ruler.name, k.name);
  assert.notEqual(s.heroines[0].name, '서연', '2세대 새 인물 이름 갱신');
  console.log('PASS: 19+ chamber, assassination ambush, marriage, heir, Gen-2 succession clean');
}

// 4) 외교 돌파로 타국 인물 해금 확인
{
  const s = createInitialState(3, 1, '조윤');
  s.gold = 6000;
  doEnvoy(s, 4); nextSeason(s); s.modal = null;
  doEnvoy(s, 4); nextSeason(s); s.modal = null;
  assert.equal(s.heroines[4].open, true, '외교 60+ 달성 시 아야메 해금');
  console.log('PASS: diplomatic unlock clean');
}
console.log('ALL LOGIC TESTS PASSED');
