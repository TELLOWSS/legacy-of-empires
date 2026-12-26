// 제국의 혈통 V3.0 — 10인 통합 19+ 성인 관계·치정·밀회·독잔(해독 영약 자동 방어!) 엔진
import { HEROINES, HEIR_NAMES, HEIR_TRAITS, getBanterScene } from '../data/heroines.js';
import { getHeroineArc } from '../data/arcs.js';
import { computeWonderBonuses } from '../data/wonders.js';
import { NATIONS } from '../data/world.js';
import { clamp, pushLog, pushChronicle, getRulerBonus, unlockGallery, grantAchievement, autoSave } from './state.js';
import { offerYeonhwaPowPromise, offerHeroinePromise } from './promises.js';
import { sound } from './audio.js';

export function spendNightAP(s, goldCost = 0) {
  if (s.ended || s.battle) return { ok: false, msg: '전투 중에는 사용할 수 없습니다.' };
  if (s.nightAP <= 0) return { ok: false, msg: '오늘 밤 행동력을 모두 썼습니다. 다음 계절로 넘기세요.' };
  if (s.gold < goldCost) return { ok: false, msg: `국고가 부족합니다. (금 ${goldCost.toLocaleString()} 필요)` };
  s.nightAP--; s.gold -= goldCost;
  return { ok: true };
}

export function addMemory(h, s, text) {
  h.sceneNote = text;
  h.memories.unshift(`${1184 + Math.floor(s.t / 4)}년 ${['봄', '여름', '가을', '겨울'][s.t % 4]} · ${text}`);
  if (h.memories.length > 24) h.memories.length = 24;
}

export function resolveCapturePact(s, heroineId, choice) {
  const h = s.heroines[heroineId];
  const city = s.cities.find((c) => c.name === h.pactCity) || s.cities[s.selectedCity];
  if (!h) return;
  h.pactStep = 3;
  if (choice === 'brutal') {
    s.gold += 600; s.prestige = clamp(s.prestige + 4);
    h.guard = clamp(h.guard + 24); h.trust = clamp(h.trust - 16); h.desire = clamp(h.desire + 8);
    if (city) { city.rule = 1; city.loyal = clamp(city.loyal - 12); city.revolt = clamp(city.revolt + 18); }
    addMemory(h, s, `${city?.name || '성'} 군정 제압. 차가운 불꽃이 남았다.`);
  } else if (choice === 'bargain') {
    s.gold += 250; h.trust = clamp(h.trust + 10); h.desire = clamp(h.desire + 16); h.guard = clamp(h.guard - 10);
    if (city) { city.rule = 2; city.loyal = clamp(city.loyal + 6); }
    addMemory(h, s, `가문 인장을 담보로 밤의 밀약을 맺었다.`);
  } else {
    if (s.gold >= 300) s.gold -= 300;
    h.trust = clamp(h.trust + 22); h.desire = clamp(h.desire + 12); h.guard = clamp(h.guard - 22);
    if (city) { city.rule = 3; city.loyal = clamp(city.loyal + 22); city.revolt = 0; city.occupied = false; }
    addMemory(h, s, `자존심을 지켜 주자 그녀가 먼저 시선을 붙잡았다.`);
  }
  s.selectedHeroine = heroineId;
  // 요양 함락(연화 id=2) 시 「연화의 붉은 인장」, 나머지 9인은 각 고유 서약 생성!
  if (city?.id === 10 && heroineId === 2) {
    offerYeonhwaPowPromise(s, choice);
  } else {
    offerHeroinePromise(s, heroineId, choice);
  }
  // 직후 적장 처분 → 전리품 언박싱 체인!
  if (s.pendingGeneral) {
    s.modal = { type: 'general_fate', general: s.pendingGeneral, heroineId };
    sound.sfx('seal');
  } else if (s.pendingLoot) {
    const loot = s.pendingLoot;
    s.pendingLoot = null;
    s.modal = { type: 'unbox', relicId: loot.id, heroineId };
    sound.sfx('unbox');
  } else {
    s.modal = null;
    s.activeTab = 'court';
  }
  autoSave(s);
}

export function startHeroineArc(s, id) {
  const h = s.heroines[id];
  if (!h || !h.open || h.estranged || h.arcDone) return { ok: false, msg: '진행할 서사 막이 없습니다.' };
  const nextAct = (h.act || 1) + 1;
  if (nextAct === 2 && (h.desire < 48 || h.trust < 42)) return { ok: false, msg: '제2막 해금 조건: 욕망 48 · 신뢰 42+' };
  if (nextAct === 3 && (h.desire < 72 || h.trust < 64)) return { ok: false, msg: '제3막 해금 조건: 욕망 72 · 신뢰 64+' };
  const res = spendNightAP(s, 0); if (!res.ok) return res;
  sound.sfx('heartbeat'); sound.playVoice(id, `act_${nextAct}`);
  s.modal = { type: 'cine_arc', heroineId: id, act: nextAct };
  autoSave(s); return { ok: true };
}

export function resolveHeroineArc(s, id, pick) {
  const h = s.heroines[id];
  const act = s.modal?.act || 2;
  const arc = getHeroineArc(id, act, h.name, NATIONS[h.origin].name);
  const opt = pick === 'b' ? arc.b : arc.a;
  const bDes = h.desire, bTru = h.trust, bGrd = h.guard, bJeal = h.jealousy;
  h.desire = clamp(h.desire + (opt.d.desire || 0));
  h.trust = clamp(h.trust + (opt.d.trust || 0));
  h.guard = clamp(h.guard + (opt.d.guard || 0));
  if (opt.d.jealousy) h.jealousy = clamp(h.jealousy + opt.d.jealousy);
  if (opt.s?.gold) s.gold = Math.max(0, s.gold + opt.s.gold);
  if (opt.s?.prestige) s.prestige = clamp(s.prestige + opt.s.prestige);
  if (opt.s?.stability) s.stability = clamp(s.stability + opt.s.stability);
  if (opt.s?.scandalHeat) s.scandalHeat = clamp(s.scandalHeat + opt.s.scandalHeat);
  if (opt.s?.troops) s.nations[s.playerNation].troops += opt.s.troops;
  if (opt.s?.permTax) s.permanentTaxBonus = (s.permanentTaxBonus || 0) + opt.s.permTax;
  if (opt.marry && !h.married) { h.married = true; h.lover = true; }
  else if (opt.lover && !h.married) { h.lover = true; }
  h.act = act;
  if (act >= 3) h.arcDone = true;
  const realDeltas = { desire: h.desire - bDes, trust: h.trust - bTru, guard: h.guard - bGrd, jealousy: h.jealousy - bJeal, prestige: opt.s?.prestige || 0 };
  addMemory(h, s, `[${arc.title}] ${opt.label}`);
  pushChronicle(s, 'court', `${h.name} · ${arc.title} (${opt.label})`);
  sound.sfx(act >= 3 ? 'bell' : 'seal');
  s.modal = {
    type: 'cine_moment', kind: act >= 3 ? 'marry' : 'bribe', heroineId: id,
    title: `${arc.title} 완결`, setting: arc.setting, text: `${opt.label} — ${opt.desc}`,
    deltas: realDeltas, stamp: act >= 3 ? '운명 결속' : '제2막 돌파',
  };
  autoSave(s);
}

export function talkHeroine(s, id, openModal = true) {
  const h = s.heroines[id];
  if (!h || !h.open || h.estranged) return { ok: false, msg: '만날 수 없는 상태입니다.' };
  const res = spendNightAP(s, 0); if (!res.ok) return res;
  if (s.coachStep === 2) s.coachStep = 3;
  if (!openModal) { h.trust = clamp(h.trust + 14); h.desire = clamp(h.desire + 9); h.guard = clamp(h.guard - 10); return { ok: true }; }
  sound.sfx('silk'); sound.playVoice(id, 'talk');
  s.modal = { type: 'cine_banter', kind: 'talk', heroineId: id, step: 0 };
  autoSave(s); return { ok: true };
}

export function feastHeroine(s, id, openModal = true) {
  const h = s.heroines[id];
  if (!h || !h.open || h.estranged) return { ok: false, msg: '만날 수 없는 상태입니다.' };
  const res = spendNightAP(s, 350); if (!res.ok) return res;
  const jealousNames = [];
  s.heroines.forEach((o) => { if (o.id !== id && (o.married || o.lover)) { o.jealousy = clamp(o.jealousy + 14); jealousNames.push(o.name); } });
  if (!openModal) { h.desire = clamp(h.desire + 19); h.trust = clamp(h.trust + 9); return { ok: true }; }
  sound.sfx('heartbeat'); sound.playVoice(id, 'feast');
  s.modal = { type: 'cine_banter', kind: 'feast', heroineId: id, step: 0, jealousNames };
  autoSave(s); return { ok: true };
}

export function resolveBanterChoice(s, heroineId, kind, pick) {
  const h = s.heroines[heroineId];
  const sc = getBanterScene(heroineId)[kind];
  const opt = pick === 'b' ? sc.b : sc.a;
  h.pickedBanter = h.pickedBanter || [];
  const key = `${kind}_${pick}`;
  // 동일 선택 반복 시 기록 재열람 처리 (행동력 환급 · 중복 스탯 방지)
  if (h.pickedBanter.includes(key)) {
    s.nightAP = Math.min(1, s.nightAP + 1);
    s.modal = { type: 'cine_banter', kind, heroineId, step: 1, reply: `${opt.reply} (이미 나눈 대화 — 행동력 차감 없음)`, mood: opt.mood, deltas: {}, jealousNames: [], loverUp: false, reRead: true };
    autoSave(s);
    return;
  }
  h.pickedBanter.push(key);
  const bonus = getRulerBonus(s);
  const wb = computeWonderBonuses(s);
  const bDes = h.desire, bTru = h.trust, bGrd = h.guard;
  h.desire = clamp(h.desire + Math.round(((opt.d.desire || 0) + (wb.desireBonus || 0)) * (1 + bonus.allure + wb.allure)));
  h.trust = clamp(h.trust + Math.round(((opt.d.trust || 0) + (wb.trustBonus || 0)) * (1 + bonus.allure * 0.4)));
  h.guard = clamp(h.guard + (opt.d.guard || 0));
  const dDesire = h.desire - bDes, dTrust = h.trust - bTru, dGuard = h.guard - bGrd;
  let loverUp = false;
  if (!h.lover && !h.married && h.desire >= 76 && h.trust >= 62) {
    h.lover = true; loverUp = true;
    pushChronicle(s, 'court', `${s.ruler.name}, ${h.name}와 연인이 되다.`);
  }
  addMemory(h, s, opt.reply);
  pushLog(s, `${h.name} · 욕망 ${dDesire >= 0 ? '+' : ''}${dDesire}, 신뢰 ${dTrust >= 0 ? '+' : ''}${dTrust}`);
  sound.sfx(kind === 'feast' ? 'night' : 'silk');
  s.modal = { type: 'cine_banter', kind, heroineId, step: 1, reply: opt.reply, mood: opt.mood, deltas: { desire: dDesire, trust: dTrust, guard: dGuard }, jealousNames: s.modal?.jealousNames || [], loverUp };
  autoSave(s);
}

export function bribeHeroine(s, id) {
  const h = s.heroines[id];
  if (!h || !h.open || h.estranged) return { ok: false, msg: '만날 수 없는 상태입니다.' };
  const res = spendNightAP(s, 550); if (!res.ok) return res;
  h.guard = clamp(h.guard - 24); h.trust = clamp(h.trust + 12); h.desire = clamp(h.desire + 10); h.jealousy = clamp(h.jealousy - 25);
  addMemory(h, s, `막대한 황금과 가문의 특권으로 마음의 빗장을 풀었다.`);
  sound.sfx('seal'); sound.playVoice(id, 'bribe');
  s.modal = {
    type: 'cine_moment', kind: 'bribe', heroineId: id, title: '황금과 붉은 밀약',
    setting: '심야 내당 · 봉인된 거래',
    text: `붉은 인장이 찍히는 순간 ${h.name}를 둘러싼 방벽이 무너진다. “이제 제 밤에 찾아올 핑계 하나쯤은 생겼군요.”`,
    deltas: { desire: 10, trust: 12, guard: -24, jealousy: -25 }, stamp: '밀약 성사',
  };
  autoSave(s); return { ok: true };
}

export function canEnterNightChamber(h) {
  return h.open && !h.estranged && h.desire >= 52;
}

export function enterNightChamber(s, id) {
  const h = s.heroines[id];
  if (!h || !canEnterNightChamber(h)) return { ok: false, msg: '욕망 52 이상이 필요합니다.' };
  const res = spendNightAP(s, 180); if (!res.ok) return res;
  if (s.coachStep === 2) s.coachStep = 3;

  // 독잔 암살 체크 → 해독 영약 보유 시 자동 생존 역전 시네마틱!
  // 정복국 미혼 여인(capturedFrom)은 신뢰가 높아도 가문 밀사가 몰래 독잔을 건네는 반전 루트 발동!
  const spyPlot = h.capturedFrom && !h.married && !h.ambushSeen && h.desire >= 48
    && (s.t - (s.lastAmbushSeason ?? -10) >= 5)
    && Math.random() < ((s.executedGenerals?.length || 0) > 0 ? 0.55 : 0.35);
  if ((h.guard >= 62 && h.trust < 42) || spyPlot) {
    h.ambushSeen = true;
    s.lastAmbushSeason = s.t;
    const antiIdx = s.relics.indexOf('tl_antidote');
    if (antiIdx >= 0) {
      s.relics.splice(antiIdx, 1);
      h.trust = clamp(h.trust + 14); h.desire = clamp(h.desire + 16); h.guard = clamp(h.guard - 28);
      grantAchievement(s, 'ACH_ANTIDOTE_SAVE');
      addMemory(h, s, `해독 영약으로 독잔을 웃으며 마셔 버렸다! 그녀가 충격 속에 무너졌다.`);
      sound.sfx('seal');
      s.modal = {
        type: 'cine_moment', kind: 'antidote', heroineId: id,
        title: spyPlot ? '밀사의 독잔 — 해독 영약 대역전!' : '독잔의 역전 — 해독 영약 발동!',
        setting: '심야 침전 · 생사가 뒤집힌 순간',
        text: spyPlot
          ? `${h.name}의 가문 밀사가 몰래 타 둔 독잔을 단숨에 비우고 웃었다. “이 독으로 날 쓰러뜨릴 수 있나?” 경외 속에 그녀가 눈물을 글썽이며 품에 쓰러졌다!`
          : `${h.name}의 독잔을 단숨에 비우고 미소 지었다. “이 정도 독으로 날 쓰러뜨릴 수 있나?” 공포와 경외가 교차하며 그녀의 방벽이 산산조각 났다!`,
        deltas: { trust: 14, desire: 16, guard: -28 }, stamp: '생존 역전',
      };
      autoSave(s); return { ok: true, antidoteSaved: true };
    }
    s.modal = { type: 'scandal', data: { kind: 'assassination', heroineId: id } };
    sound.sfx('scandal'); sound.playVoice(id, 'betray');
    return { ok: true, ambush: true };
  }

  unlockGallery(s, 'nightCgs', id);
  grantAchievement(s, 'ACH_FIRST_NIGHT');
  sound.sfx('heartbeat'); sound.playVoice(id, 'night_intro');
  s.modal = { type: 'night', heroineId: id, step: 0 };
  return { ok: true };
}

export function chooseNightOutcome(s, heroineId, style) {
  const h = s.heroines[heroineId]; const tpl = HEROINES[heroineId];
  h.lastNightSeason = s.t; h.intimacyCount++;
  const deltas = style === 'wild' ? { desire: 20, trust: 6, guard: 6, heat: 26 } : { desire: 13, trust: 16, guard: -12, heat: 14 };
  h.desire = clamp(h.desire + deltas.desire); h.trust = clamp(h.trust + deltas.trust); h.guard = clamp(h.guard + deltas.guard);
  s.scandalHeat = clamp(s.scandalHeat + deltas.heat);
  addMemory(h, s, (style === 'wild' ? tpl.nightScene.wildText : tpl.nightScene.tenderText).slice(0, 120));
  const rivals = [];
  s.heroines.forEach((o) => { if (o.id !== heroineId && (o.married || o.lover)) { o.jealousy = clamp(o.jealousy + (style === 'wild' ? 18 : 11)); rivals.push(o.name); } });
  let loverUp = false;
  if (!h.lover && !h.married && h.desire >= 72 && h.trust >= 58) {
    h.lover = true; loverUp = true;
    pushChronicle(s, 'court', `${s.ruler.name}, ${h.name}와 금지된 연인이 되다.`);
  }
  sound.sfx('silk'); sound.playVoice(heroineId, style === 'wild' ? 'night_wild' : 'night_tender');
  s.modal = { type: 'night', heroineId, step: 1, style, deltas, rivals, loverUp };
  autoSave(s);
}

export function marryHeroine(s, id) {
  const h = s.heroines[id];
  if (!h || !h.open || h.estranged || h.married) return { ok: false, msg: '혼인 불가' };
  if (h.desire < 75 || h.trust < 70) return { ok: false, msg: '욕망 75 · 신뢰 70 이상 필요' };
  const res = spendNightAP(s, 500); if (!res.ok) return res;
  h.married = true; h.lover = true; h.guard = clamp(h.guard - 20); s.prestige = clamp(s.prestige + 12);
  const rivals = [];
  s.heroines.forEach((o) => { if (o.id !== id && o.married) { o.jealousy = clamp(o.jealousy + 32); rivals.push(o.name); } });
  pushChronicle(s, 'court', `${h.name} 정실 왕후 책봉!`);
  sound.sfx('seal'); sound.sfx('bell'); sound.playVoice(id, 'marry');
  s.modal = {
    type: 'cine_moment', kind: 'marry', heroineId: id, title: `${h.name}, 정실 왕후로 책봉되다`,
    setting: '대정전 · 붉은 혼례 휘장',
    text: `붉은 꽃잎이 황금 가마 위로 쏟아진다. “이제 제국의 밤과 낮을 모두 저와 함께 나누셔야 합니다.”`,
    deltas: { guard: -20, prestige: 12 }, jealousNames: rivals, stamp: '정실 책봉',
  };
  autoSave(s); return { ok: true };
}

export function conceiveHeir(s, id) {
  const h = s.heroines[id];
  if (!h || (!h.married && !h.lover) || h.hasChildWithEra) return { ok: false, msg: '후계자를 잉태할 수 없는 상태입니다.' };
  const res = spendNightAP(s, 0); if (!res.ok) return res;
  h.hasChildWithEra = true;
  const pool = HEIR_NAMES[h.origin] || HEIR_NAMES[0];
  const kidName = pool[(s.nextKidId + s.era) % pool.length];
  const trait = HEIR_TRAITS[(s.nextKidId + id) % HEIR_TRAITS.length].key;
  const legitimate = !!h.married;
  const kid = { id: s.nextKidId++, name: kidName, motherId: h.id, motherName: h.name, motherNation: h.origin, era: s.era, age: 0, claim: legitimate ? 78 : 42, support: legitimate ? 58 : 34, skill: 38 + Math.floor(Math.random() * 14), trait, legitimate, appointed: false };
  s.kids.push(kid);
  const bPres = s.prestige, bHeat = s.scandalHeat;
  if (legitimate) s.prestige = clamp(s.prestige + 8);
  else s.scandalHeat = clamp(s.scandalHeat + 28);
  const realPrestige = s.prestige - bPres;
  const realScandal = s.scandalHeat - bHeat;
  pushChronicle(s, 'dynasty', `${legitimate ? '적통' : '사생아'} 후계자 [${kidName}](${trait}) 탄생!`);
  sound.sfx('bell'); sound.playVoice(id, 'child');
  s.modal = {
    type: 'cine_moment', kind: legitimate ? 'child' : 'bastard', heroineId: id,
    title: legitimate ? `적통 후계자 「${kidName}」 탄생` : `금지된 혈통 「${kidName}」 출생`,
    setting: legitimate ? '동틀 녘 산실' : '어두운 별채',
    text: `${HEROINES[id].childPrompt} · 특질 [${trait}] · 정통성 ${kid.claim}`,
    deltas: legitimate ? { prestige: realPrestige } : { scandal: realScandal }, stamp: legitimate ? '적통 혈통' : '비밀 사생아',
  };
  autoSave(s); return { ok: true, kid };
}

export function tickRelationships(s) {
  s.scandalHeat = Math.max(0, s.scandalHeat - 6);
  for (const h of s.heroines) {
    h.age += 0.25;
    if (h.jealousy > 0) h.jealousy = Math.max(0, h.jealousy - 7);
    if (h.jealousy >= 78) s.stability = clamp(s.stability - 3);
  }
}

export function checkNightDramaTrigger(s) {
  const canRumor = s.scandalHeat >= 48 && (s.t - (s.lastRumorSeason ?? -10) >= 6);
  const canJealous = (s.t - (s.lastJealousySeason ?? -10) >= 6);
  const tryRumor = () => {
    const recent = s.heroines.filter((h) => h.open && !h.estranged && h.lastNightSeason >= s.t - 5).sort((a, b) => b.lastNightSeason - a.lastNightSeason)[0];
    if (recent) { s.lastRumorSeason = s.t; return { kind: 'rumor', heroineId: recent.id }; }
    return null;
  };
  const tryJealous = () => {
    const jealous = s.heroines.filter((h) => h.open && !h.estranged && h.jealousy >= 52 && (h.married || h.lover));
    if (jealous.length) {
      const rival = jealous.sort((a, b) => b.jealousy - a.jealousy)[0];
      const target = s.heroines.find((h) => h.id !== rival.id && h.open && !h.estranged && (h.intimacyCount > 0 || h.desire >= 48));
      if (target) { s.lastJealousySeason = s.t; return { kind: 'jealousy', rivalId: rival.id, targetId: target.id }; }
    }
    return null;
  };
  // 소문 스캔들과 질투 수라장을 마지막 발생 시점 기준으로 균형 교대 발동!
  if (canRumor && canJealous) {
    if ((s.lastJealousySeason ?? -10) < (s.lastRumorSeason ?? -10)) {
      return tryJealous() || tryRumor();
    }
    return tryRumor() || tryJealous();
  }
  if (canRumor) return tryRumor();
  if (canJealous) return tryJealous();
  return null;
}

export function resolveScandal(s, data, choiceKey) {
  if (data.kind === 'rumor') {
    const h = s.heroines[data.heroineId];
    s.lastRumorSeason = s.t;
    if (choiceKey === 'public') { h.desire = clamp(h.desire + 10); h.trust = clamp(h.trust + 10); s.stability = clamp(s.stability - 10); s.scandalHeat = 0; }
    else if (choiceKey === 'bribe') { if (s.gold < 450) return { ok: false, msg: '금 450 필요' }; s.gold -= 450; s.scandalHeat = Math.max(0, s.scandalHeat - 40); }
    else { h.trust = clamp(h.trust - 12); h.guard = clamp(h.guard + 14); s.stability = clamp(s.stability + 6); s.scandalHeat = Math.max(0, s.scandalHeat - 25); }
  } else if (data.kind === 'jealousy') {
    const r = s.heroines[data.rivalId], t = s.heroines[data.targetId];
    s.lastJealousySeason = s.t;
    if (choiceKey === 'pick_rival') { r.jealousy = clamp(r.jealousy - 38); r.trust = clamp(r.trust + 10); t.jealousy = clamp(t.jealousy + 12); }
    else if (choiceKey === 'pick_target') { t.desire = clamp(t.desire + 10); t.trust = clamp(t.trust + 10); r.jealousy = clamp(r.jealousy + 14); }
    else { if (s.gold < 600) return { ok: false, msg: '금 600 필요' }; s.gold -= 600; r.jealousy = clamp(r.jealousy - 28); t.jealousy = clamp(t.jealousy - 28); s.prestige = clamp(s.prestige + 8); }
  } else if (data.kind === 'assassination') {
    const h = s.heroines[data.heroineId];
    if (choiceKey === 'overpower') { h.guard = clamp(h.guard - 20); h.trust = clamp(h.trust - 8); }
    else if (choiceKey === 'confront') { h.trust = clamp(h.trust + 14); h.desire = clamp(h.desire + 12); h.guard = clamp(h.guard - 24); }
    else { h.estranged = true; h.open = false; s.stability = clamp(s.stability + 8); }
  }
  s.modal = null; autoSave(s); return { ok: true };
}
