// 제국의 혈통 V2.5 — 단일 통합 19+ 성인 관계·치정·밀회·질투·배신 엔진 (전 행동 반응형 시네마틱 반환!)
import { HEROINES, HEIR_NAMES, HEIR_TRAITS } from '../data/heroines.js';
import { clamp, pushLog, pushChronicle, getRulerBonus, unlockGallery, autoSave } from './state.js';
import { sound } from './audio.js';

export const BANTER_SCENES = {
  0: {
    talk: {
      setting: '개경 왕궁 · 등불 켜진 실록각',
      prompt: '서연이 펼쳐 두었던 실록을 조용히 덮으며 당신의 눈을 응시한다. “전하께서 오늘 밤 찾으신 건 나랏일입니까, 아니면… 저입니까?”',
      a: { label: '“오늘은 왕이 아니라 사내로 왔다.”', mood: '진심', reply: '서연의 동공이 미세하게 흔들렸다. 그녀가 천천히 시선을 내리며 옷깃을 살짝 고쳐 잡았다. “위험한 대답이네요. 사관들이 듣기 전에, 조금만 더 가까이 오십시오.”', d: { trust: 16, desire: 12, guard: -12 } },
      b: { label: '“네가 쥔 인장도, 너도 모두 내 것이다.”', mood: '도발', reply: '서연이 서늘하지만 붉게 물든 웃음을 지었다. “욕심이 크시군요. 허나 이 왕비의 마음을 가지려면, 칼보다 뜨거운 걸 보여 주셔야 할 겁니다.”', d: { trust: 6, desire: 20, guard: 4 } },
    },
    feast: {
      setting: '심야 내전 · 붉은 술상과 향로',
      prompt: '두 잔의 술이 오간 뒤, 서연이 소매를 걷어 잔을 건네다 손끝을 당신의 손바닥에 천천히 얹었다.',
      a: { label: '그녀의 손등에 입을 맞추며 시선을 묶는다', mood: '관능', reply: '뜨거운 숨이 비단 사이로 번진다. “전하… 문밖의 시녀들이 볼지 모릅니다.” 말과는 달리 그녀는 손을 빼지 않았다.', d: { desire: 24, trust: 10, guard: -10 } },
      b: { label: '빈 잔에 술을 가득 채워 도발하듯 권한다', mood: '야성', reply: '서연이 주저 없이 술을 들이켰다. 붉어진 뺨이 촛불보다 뜨거웠다. “이제 취하신 겁니까? 저는 아직 멀었습니다.”', d: { desire: 22, trust: 8, guard: -4 } },
    },
  },
  1: {
    talk: {
      setting: '초원 대본영 · 바람 잦아드는 모닥불 앞',
      prompt: '아르나가 활시위를 풀며 장난스럽고 도발적인 눈빛으로 당신을 훑어본다. “도시의 왕들은 말만 많던데. 넌 어때?”',
      a: { label: '말없이 그녀의 허리를 당겨 모닥불 옆에 앉힌다', mood: '야성', reply: '아르나가 터질 듯 웃으며 당신의 어깨를 쳤다. “하! 그래, 내 눈이 틀리지 않았네. 이 정도 배짱은 있어야 내 옆에 앉지.”', d: { desire: 20, trust: 12, guard: -14 } },
      b: { label: '“네 부족의 자유를 지킨다. 약속하지.”', mood: '신뢰', reply: '거칠던 눈동자가 한결 깊어졌다. “빈말이면 내 활로 심장을 뚫어 버릴 거야. 그래도… 이번엔 믿어 볼게.”', d: { trust: 20, desire: 9, guard: -16 } },
    },
    feast: {
      setting: '붉은 융단 게르 · 독한 마유주와 불티',
      prompt: '아르나가 늑대 모피를 걸친 어깨를 비스듬히 기울이며 술병을 내밀었다. “못 마시면 오늘 밤 내게 진 거다.”',
      a: { label: '그녀와 입술이 닿을 듯 술을 나눠 마신다', mood: '격정', reply: '독한 술내 사이로 아르나의 숨결이 목줄기에 닿았다. “미쳤군… 좋아, 나도 물러서지 않아.”', d: { desire: 26, trust: 10, guard: -8 } },
      b: { label: '술병을 치우고 모닥불 너머로 밤새 눈을 맞춘다', mood: '진심', reply: '그녀가 먼저 가죽끈을 풀고 당신의 품 가까이 기댔다. “이상하네. 싸우지도 않았는데 심장이 더 빨리 뛰어.”', d: { desire: 20, trust: 16, guard: -14 } },
    },
  },
  2: {
    talk: {
      setting: '금나라 전선 막사 · 화로와 붉은 인장',
      prompt: '연화가 붉은 인장을 손가락 사이에 굴리며 서늘하게 묻는다. “군인의 대화가 필요하신 겁니까, 아니면 여인의 침묵이 탐나시는 겁니까?”',
      a: { label: '“무장한 연화도, 그 안의 여인도 모두 존중한다.”', mood: '명예', reply: '날 서 있던 어깨가 미세하게 내려앉았다. “적에게서 그런 말을 들을 줄은… 오늘 밤만큼은 검을 탁자 아래 두겠습니다.”', d: { trust: 20, desire: 12, guard: -18 } },
      b: { label: '“갑옷을 벗고 내 앞에 설 배짱이 있나?”', mood: '도발', reply: '연화의 눈동자에 위험한 불꽃이 번졌다. “시험해 보시겠다는 겁니까? 후회할 쪽은 전하일 텐데요.”', d: { desire: 22, trust: 6, guard: 4 } },
    },
    feast: {
      setting: '전선 지휘 막사 · 붉은 휘장과 촛불',
      prompt: '연화가 붉은 철갑 장갑을 벗어 탁자에 던지며 독주 잔을 들었다. “오늘 밤, 이 승부는 누구의 것으로 끝날까요.”',
      a: { label: '그녀가 벗은 손등의 흉터에 천천히 입 맞춘다', mood: '애증', reply: '여장군의 숨이 멎은 듯 멈췄다. “치사한 수를 쓰시는군요… 이렇게 무너뜨릴 작정입니까?”', d: { desire: 25, trust: 14, guard: -16 } },
      b: { label: '탁자를 돌아 그녀의 턱을 들어 시선을 맞춘다', mood: '격정', reply: '연화가 피하지 않고 오히려 붉게 물든 눈으로 마주 노려봤다. “좋습니다. 이번엔 제가 먼저 베겠습니다.”', d: { desire: 26, trust: 8, guard: -4 } },
    },
  },
  3: {
    talk: {
      setting: '임안 수변 누각 · 빗소리와 등잔',
      prompt: '소란이 금서의 한 페이지를 접으며 미소 지었다. “이 구절엔 ‘권력을 탐한 자가 먼저 사랑에 진다’고 적혀 있네요.”',
      a: { label: '“그렇다면 내가 먼저 져 주겠다.”', mood: '풍류', reply: '소란의 장난기 어린 눈빛이 깊게 젖었다. “어머… 이렇게 솔직한 정복자는 책에서도 못 봤어요. 조금 위험해지네요.”', d: { desire: 18, trust: 16, guard: -12 } },
      b: { label: '“그 문장을 쓴 자보다 내가 더 뜨겁다는 걸 증명하지.”', mood: '유혹', reply: '그녀가 부채 뒤로 나른한 웃음을 삼켰다. “말뿐인지, 아니면 빗소리보다 큰 숨결인지 기대해 볼게요.”', d: { desire: 24, trust: 8, guard: -6 } },
    },
    feast: {
      setting: '빗물 떨어지는 연못 정자 · 매화주와 비단 휘장',
      prompt: '엎질러진 술 방울이 그녀의 쇄골 위 비단 자락에 번졌다. 소란이 눈을 가늘게 뜨며 당신을 올려다봤다.',
      a: { label: '소매로 닦는 대신 젖은 자락을 손끝으로 훑는다', mood: '농염', reply: '“아… 전하.” 매화주보다 진한 향기가 그녀의 떨리는 입술 사이로 번졌다.', d: { desire: 27, trust: 10, guard: -6 } },
      b: { label: '어깨에 흘러내린 비단을 조용히 여며 주고 눈 맞춘다', mood: '진심', reply: '소란이 놀란 듯 눈을 크게 뜨더니 이내 스스로 당신의 손등을 끌어 자신의 뺨에 얹었다. “지독하게 다정하시네요.”', d: { desire: 19, trust: 18, guard: -16 } },
    },
  },
  4: {
    talk: {
      setting: '교토 별채 툇마루 · 달빛 발과 단풍',
      prompt: '아야메가 발 너머에서 조용히 속삭였다. “당신의 이름만 떠올려도 비파 줄이 떨려요. 제 죄인가요, 전하의 탓인가요?”',
      a: { label: '대나무 발을 걷고 그녀의 볼에 손을 올린다', mood: '그리움', reply: '달빛 아래 그녀의 눈망울이 젖었다. “아… 이 발을 넘으셨으니 이제 제게서 돌아가실 수 없어요.”', d: { desire: 20, trust: 15, guard: -12 } },
      b: { label: '“죄라면 오늘 밤 함께 끝까지 치르자.”', mood: '집착', reply: '아야메가 옅게 떨리는 입술로 미소 지었다. “무서운 분… 허나 싫지 않아요, 전혀.”', d: { desire: 23, trust: 10, guard: -8 } },
    },
    feast: {
      setting: '안개 낀 달빛 정원 · 향초와 연지 잔',
      prompt: '아야메가 연지 묻은 찻잔을 천천히 돌려 당신의 입술 쪽으로 내밀었다. “제가 닿았던 자리 그대로… 드실 건가요?”',
      a: { label: '같은 자리에 입을 맞추며 눈을 떼지 않는다', mood: '관능', reply: '붉어진 그녀의 목덜미가 달빛을 머금었다. “온몸에 열이 오르는 것 같아요…”', d: { desire: 26, trust: 12, guard: -10 } },
      b: { label: '찻잔을 내려놓고 두 손으로 떨리는 손가락을 감싼다', mood: '진심', reply: '아야메가 조용히 당신의 가슴에 이마를 기댔다. “이 온기를 잃으면, 저 정말 무너질지도 몰라요.”', d: { desire: 19, trust: 19, guard: -14 } },
    },
  },
  5: {
    talk: {
      setting: '사마르칸트 아치 회랑 · 향로 연기와 별빛',
      prompt: '샤리아가 금팔찌를 흔들며 매혹적인 눈웃음을 지었다. “비밀 하나에 금화 천 냥이에요. 오늘 밤, 어떤 거래를 하실래요?”',
      a: { label: '“금화 대신 내 침전의 열쇠를 걸겠다.”', mood: '거래', reply: '샤리아가 짧게 숨을 삼키며 입술을 깨물었다. “오… 위험한 남자. 흥정할수록 손해 보는데 자꾸 응하고 싶잖아요.”', d: { desire: 22, trust: 12, guard: -12 } },
      b: { label: '“네 사람들과 상단의 안전을 먼저 보장하지.”', mood: '신뢰', reply: '셈 빠르던 미소가 부드럽게 누그러졌다. “계산 밖의 제안이네요. 좋아요, 이번엔 제가 먼저 빚진 셈 칠게요.”', d: { trust: 21, desire: 10, guard: -18 } },
    },
    feast: {
      setting: '청록 타일 내실 · 황금 등불과 장미 향유',
      prompt: '짙은 장미 향유가 손목에서 목선으로 번진다. 샤리아가 베일 끝으로 당신의 턱을 스치며 낮게 속삭였다.',
      a: { label: '향유 묻은 손목에 깊게 입 맞추며 끌어당긴다', mood: '농염', reply: '“하… 계산이 다 틀어졌어요.” 그녀의 베일이 소리 없이 바닥으로 흘렀다.', d: { desire: 26, trust: 11, guard: -10 } },
      b: { label: '허리에 손을 감고 귓가에 은밀한 맹세를 속삭인다', mood: '유혹', reply: '“거짓말이라도 좋아요.” 샤리아가 웃으며 당신의 목을 감아 왔다.', d: { desire: 24, trust: 14, guard: -12 } },
    },
  },
};

export function spendNightAP(s, goldCost = 0) {
  if (s.ended || s.battle) return { ok: false, msg: '전투 중에는 궁중에 들 수 없습니다.' };
  if (s.nightAP <= 0) return { ok: false, msg: '오늘 밤 행동력을 모두 썼습니다. 다음 계절로 넘어가세요.' };
  if (s.gold < goldCost) return { ok: false, msg: `국고가 부족합니다. (금 ${goldCost.toLocaleString()} 필요)` };
  s.nightAP--;
  s.gold -= goldCost;
  return { ok: true };
}

export function addMemory(h, s, text) {
  const y = 1184 + Math.floor(s.t / 4);
  const season = ['봄', '여름', '가을', '겨울'][s.t % 4];
  h.sceneNote = text;
  h.memories.unshift(`${y}년 ${season} · ${text}`);
  if (h.memories.length > 24) h.memories.length = 24;
}

export function resolveCapturePact(s, heroineId, choice) {
  const h = s.heroines[heroineId];
  const city = s.cities.find((c) => c.name === h.pactCity) || s.cities[s.selectedCity];
  if (!h) return;

  h.pactPromise = choice;
  h.pactStep = 3;

  if (choice === 'brutal') {
    s.gold += 600;
    s.prestige = clamp(s.prestige + 4);
    h.guard = clamp(h.guard + 24);
    h.trust = clamp(h.trust - 16);
    h.desire = clamp(h.desire + 8);
    if (city) { city.rule = 1; city.loyal = clamp(city.loyal - 12); city.revolt = clamp(city.revolt + 18); }
    addMemory(h, s, `${city?.name || '성'}을 군정으로 제압했다. 그녀의 눈빛에 차가운 불꽃이 남았다.`);
    pushLog(s, `냉혹한 군정 선택 · 금 +600. ${h.name}의 경계심이 치솟았다!`);
  } else if (choice === 'bargain') {
    s.gold += 250;
    h.trust = clamp(h.trust + 10);
    h.desire = clamp(h.desire + 16);
    h.guard = clamp(h.guard - 10);
    if (city) { city.rule = 2; city.loyal = clamp(city.loyal + 6); }
    addMemory(h, s, `가문의 인장을 담보로 위험한 밀약을 맺었다. 밤의 독대가 시작된다.`);
    pushLog(s, `권력 거래 성사 · ${h.name}의 욕망 +16, 경계 -10.`);
  } else {
    if (s.gold >= 300) s.gold -= 300;
    h.trust = clamp(h.trust + 22);
    h.desire = clamp(h.desire + 12);
    h.guard = clamp(h.guard - 22);
    if (city) { city.rule = 3; city.loyal = clamp(city.loyal + 22); city.revolt = 0; city.occupied = false; }
    addMemory(h, s, `정복자가 아닌 한 사람으로서 자존심을 지켜 주었다. 그녀가 먼저 시선을 붙잡았다.`);
    pushLog(s, `자존심의 약조 · ${h.name} 신뢰 +22, 경계 -22, 점령지 안정.`);
  }

  s.modal = null;
  s.selectedHeroine = heroineId;
  s.activeTab = 'court';
  sound.setScene('court');
  autoSave(s);
}

export function talkHeroine(s, id, openModal = true) {
  const h = s.heroines[id];
  if (!h || !h.open || h.estranged) return { ok: false, msg: '만날 수 없는 상태입니다.' };
  const res = spendNightAP(s, 0);
  if (!res.ok) return res;
  h.lastTalkSeason = s.t;
  if (!openModal) {
    h.trust = clamp(h.trust + 14);
    h.desire = clamp(h.desire + 9);
    h.guard = clamp(h.guard - 10);
    return { ok: true };
  }
  sound.sfx('silk');
  s.modal = { type: 'cine_banter', kind: 'talk', heroineId: id, step: 0 };
  autoSave(s);
  return { ok: true };
}

export function feastHeroine(s, id, openModal = true) {
  const h = s.heroines[id];
  if (!h || !h.open || h.estranged) return { ok: false, msg: '만날 수 없는 상태입니다.' };
  const res = spendNightAP(s, 350);
  if (!res.ok) return res;
  h.lastFeastSeason = s.t;
  const jealousNames = [];
  s.heroines.forEach((o) => {
    if (o.id !== id && (o.married || o.lover)) {
      o.jealousy = clamp(o.jealousy + 14);
      jealousNames.push(o.name);
    }
  });
  if (!openModal) {
    h.desire = clamp(h.desire + 19);
    h.trust = clamp(h.trust + 9);
    h.guard = clamp(h.guard - 8);
    return { ok: true };
  }
  sound.sfx('heartbeat');
  s.modal = { type: 'cine_banter', kind: 'feast', heroineId: id, step: 0, jealousNames };
  autoSave(s);
  return { ok: true };
}

export function resolveBanterChoice(s, heroineId, kind, pick) {
  const h = s.heroines[heroineId];
  const sc = BANTER_SCENES[heroineId]?.[kind];
  if (!h || !sc) return;
  const opt = pick === 'b' ? sc.b : sc.a;
  const bonus = getRulerBonus(s);

  const dDesire = Math.round((opt.d.desire || 0) * (1 + bonus.allure));
  const dTrust = Math.round((opt.d.trust || 0) * (1 + bonus.allure * 0.4));
  const dGuard = opt.d.guard || 0;

  h.desire = clamp(h.desire + dDesire);
  h.trust = clamp(h.trust + dTrust);
  h.guard = clamp(h.guard + dGuard);

  let loverUp = false;
  if (!h.lover && !h.married && h.desire >= 76 && h.trust >= 62) {
    h.lover = true;
    loverUp = true;
    pushChronicle(s, 'court', `${s.ruler.name}, ${h.name}와 깊은 정분을 맺고 연인이 되었다.`);
  }

  addMemory(h, s, opt.reply);
  pushLog(s, `${h.name} · ${kind === 'feast' ? '비밀 야연' : '사적 접견'} (욕망 ${dDesire >= 0 ? '+' : ''}${dDesire}, 신뢰 ${dTrust >= 0 ? '+' : ''}${dTrust}, 경계 ${dGuard >= 0 ? '+' : ''}${dGuard})`);
  sound.sfx(kind === 'feast' ? 'night' : 'silk');

  s.modal = {
    type: 'cine_banter',
    kind,
    heroineId,
    step: 1,
    pick,
    reply: opt.reply,
    mood: opt.mood,
    deltas: { desire: dDesire, trust: dTrust, guard: dGuard },
    jealousNames: s.modal?.jealousNames || [],
    loverUp,
  };
  autoSave(s);
}

export function bribeHeroine(s, id) {
  const h = s.heroines[id];
  if (!h || !h.open || h.estranged) return { ok: false, msg: '만날 수 없는 상태입니다.' };
  const res = spendNightAP(s, 550);
  if (!res.ok) return res;
  h.guard = clamp(h.guard - 24);
  h.trust = clamp(h.trust + 12);
  h.desire = clamp(h.desire + 10);
  h.jealousy = clamp(h.jealousy - 25);
  h.lastBribeSeason = s.t;
  addMemory(h, s, `막대한 황금과 가문의 특권으로 마음의 빗장을 풀었다. (경계 -24, 질투 -25)`);
  pushLog(s, `${h.name} 가문에 권력과 금화 제공 · 경계 -24, 질투 -25`);
  sound.sfx('seal');
  s.modal = {
    type: 'cine_moment',
    kind: 'bribe',
    heroineId: id,
    title: '황금과 붉은 밀약',
    setting: '심야 내당 · 봉인된 거래',
    text: `무거운 황금 상자와 가문 보증 문서를 밀어 넣자, ${h.name}의 시선이 차분히 가라앉았다. 붉은 인장이 찍히는 순간, 가문을 둘러싼 모든 방벽이 조용히 허물어진다. “이제… 제 밤에 찾아올 핑계 하나쯤은 생겼군요.”`,
    deltas: { desire: 10, trust: 12, guard: -24, jealousy: -25 },
    stamp: '밀약 성사',
  };
  autoSave(s);
  return { ok: true };
}

export function canEnterNightChamber(h) {
  return h.open && !h.estranged && h.desire >= 52;
}

export function enterNightChamber(s, id) {
  const h = s.heroines[id];
  if (!h || !canEnterNightChamber(h)) {
    return { ok: false, msg: '아직 등불을 끌 수 없습니다. (욕망 52 이상 필요)' };
  }
  const res = spendNightAP(s, 180);
  if (!res.ok) return res;

  if (h.guard >= 62 && h.trust < 42) {
    unlockGallery(s, 'dramaCgs', 'scandal');
    s.modal = { type: 'scandal', data: { kind: 'assassination', heroineId: id } };
    sound.sfx('scandal');
    return { ok: true, ambush: true };
  }

  unlockGallery(s, 'nightCgs', id);
  sound.sfx('heartbeat');
  sound.setScene('court');
  s.modal = { type: 'night', heroineId: id, step: 0 };
  return { ok: true };
}

export function chooseNightOutcome(s, heroineId, style) {
  const h = s.heroines[heroineId];
  const tpl = HEROINES[heroineId];
  if (!h || !tpl) return;

  h.lastNightSeason = s.t;
  h.intimacyCount++;

  const deltas = style === 'wild'
    ? { desire: 20, trust: 6, guard: 6, heat: 26 }
    : { desire: 13, trust: 16, guard: -12, heat: 14 };

  h.desire = clamp(h.desire + deltas.desire);
  h.trust = clamp(h.trust + deltas.trust);
  h.guard = clamp(h.guard + deltas.guard);
  s.scandalHeat = clamp(s.scandalHeat + deltas.heat);
  addMemory(h, s, (style === 'wild' ? tpl.nightScene.wildText : tpl.nightScene.tenderText).slice(0, 120) + '…');

  const rivals = [];
  s.heroines.forEach((o) => {
    if (o.id !== heroineId && (o.married || o.lover)) {
      o.jealousy = clamp(o.jealousy + (style === 'wild' ? 24 : 15));
      rivals.push(o.name);
    }
  });

  let loverUp = false;
  if (!h.lover && !h.married && h.desire >= 72 && h.trust >= 58) {
    h.lover = true;
    loverUp = true;
    pushChronicle(s, 'court', `${s.ruler.name}, ${h.name}와 밤의 밀약을 넘어 연인이 되었다.`);
    pushLog(s, `금지된 연인 성사! ${h.name}가 당신의 밤을 선택했다.`);
  } else {
    pushLog(s, `${h.name}와의 비밀 침전 · 소문 ${s.scandalHeat}/100${rivals.length ? ` · ${rivals.join('·')} 질투 급증!` : ''}`);
  }

  sound.sfx('silk');
  s.modal = { type: 'night', heroineId, step: 1, style, deltas, rivals, loverUp };
  autoSave(s);
}

export function marryHeroine(s, id) {
  const h = s.heroines[id];
  if (!h || !h.open || h.estranged || h.married) return { ok: false, msg: '혼인할 수 없는 상태입니다.' };
  if (h.desire < 75 || h.trust < 70) return { ok: false, msg: '혼인에는 욕망 75 · 신뢰 70 이상이 필요합니다.' };
  const res = spendNightAP(s, 500);
  if (!res.ok) return res;
  h.married = true;
  h.lover = true;
  h.guard = clamp(h.guard - 20);
  s.prestige = clamp(s.prestige + 12);
  const rivals = [];
  s.heroines.forEach((o) => {
    if (o.id !== id && o.married) {
      o.jealousy = clamp(o.jealousy + 32);
      rivals.push(o.name);
    }
  });
  addMemory(h, s, `백관의 시선 아래 혼서에 이름을 나란히 올렸다. “이제 누구도 날 지울 수 없어요.”`);
  pushChronicle(s, 'court', `${s.ruler.name}, ${h.name}와 정식 왕실 혼인을 올리다.`);
  pushLog(s, `${h.name}와 혼인 성사! 명성 +12, 왕조의 혈통이 시작된다.`);
  sound.sfx('seal');
  sound.sfx('bell');
  s.modal = {
    type: 'cine_moment',
    kind: 'marry',
    heroineId: id,
    title: `${h.name}, 정실 왕후로 책봉되다`,
    setting: '대정전 · 붉은 혼례 휘장과 종소리',
    text: `붉은 꽃잎이 황금 가마 위로 쏟아진다. 백관이 엎드린 가운데 ${h.name}가 당신의 손을 굳게 잡았다. “오늘 이 순간부터, 제국의 밤과 낮을 모두 저와 함께 나누셔야 합니다.”`,
    deltas: { guard: -20, prestige: 12 },
    jealousNames: rivals,
    stamp: '정실 책봉',
  };
  autoSave(s);
  return { ok: true };
}

export function conceiveHeir(s, id) {
  const h = s.heroines[id];
  if (!h || !h.open || h.estranged || (!h.married && !h.lover)) {
    return { ok: false, msg: '연인 또는 배우자와만 후계자를 잉태할 수 있습니다.' };
  }
  if (h.hasChildWithEra) return { ok: false, msg: '이번 세대에 이미 함께 얻은 후계자가 있습니다.' };
  const res = spendNightAP(s, 0);
  if (!res.ok) return res;

  h.hasChildWithEra = true;
  const pool = HEIR_NAMES[h.origin] || HEIR_NAMES[0];
  const kidName = pool[(s.nextKidId + s.era) % pool.length];
  const trait = HEIR_TRAITS[(s.nextKidId + id) % HEIR_TRAITS.length].key;
  const legitimate = !!h.married;

  const kid = {
    id: s.nextKidId++,
    name: kidName,
    motherId: h.id,
    motherName: h.name,
    motherNation: h.origin,
    era: s.era,
    age: 0,
    claim: legitimate ? 78 : 42,
    support: legitimate ? 58 : 34,
    skill: 35 + Math.floor(Math.random() * 16),
    trait,
    legitimate,
    appointed: false,
  };
  s.kids.push(kid);
  if (!legitimate) s.scandalHeat = clamp(s.scandalHeat + 28);

  const msg = legitimate
    ? `새벽종이 울린다! ${h.name}의 품에서 적통 후계자 [${kidName}](${trait})이(가) 태어났다.`
    : `비밀리에 [${kidName}](${trait})이(가) 태어났다! 사생아의 출생이 훗날 피의 왕좌를 부를지도 모른다.`;
  addMemory(h, s, HEROINES[id].childPrompt);
  pushChronicle(s, 'dynasty', msg);
  pushLog(s, msg);
  sound.sfx('bell');
  s.modal = {
    type: 'cine_moment',
    kind: legitimate ? 'child' : 'bastard',
    heroineId: id,
    title: legitimate ? `적통 후계자 「${kidName}」 탄생` : `금지된 혈통 「${kidName}」 출생`,
    setting: legitimate ? '동틀 녘 산실 · 울려 퍼지는 대종' : '어두운 별채 · 비밀스러운 첫 울음',
    text: `${HEROINES[id].childPrompt} — 물려받은 특질: [${trait}] · 정통성 ${kid.claim} · 지지 ${kid.support}`,
    deltas: legitimate ? { prestige: 8 } : { scandal: 28 },
    stamp: legitimate ? '적통 혈통' : '비밀 사생아',
  };
  autoSave(s);
  return { ok: true, kid };
}

export function tickRelationships(s) {
  s.scandalHeat = Math.max(0, s.scandalHeat - 8);
  for (const h of s.heroines) {
    h.age += 0.25;
    if (h.jealousy > 0) h.jealousy = Math.max(0, h.jealousy - 4);
    if (h.jealousy >= 70) {
      s.stability = clamp(s.stability - 4);
    }
  }
}

export function checkNightDramaTrigger(s) {
  const jealous = s.heroines.filter((h) => h.open && !h.estranged && h.jealousy >= 55 && (h.married || h.lover));
  if (jealous.length >= 1) {
    const rival = jealous.sort((a, b) => b.jealousy - a.jealousy)[0];
    const target = s.heroines.find((h) => h.id !== rival.id && h.open && !h.estranged && (h.intimacyCount > 0 || h.desire >= 55));
    if (target) return { kind: 'jealousy', rivalId: rival.id, targetId: target.id };
  }
  if (s.scandalHeat >= 50) {
    const recent = s.heroines.filter((h) => h.open && !h.estranged && h.lastNightSeason >= s.t - 3).sort((a, b) => b.lastNightSeason - a.lastNightSeason)[0];
    if (recent) return { kind: 'rumor', heroineId: recent.id };
  }
  return null;
}

export function resolveScandal(s, data, choiceKey) {
  if (data.kind === 'rumor') {
    const h = s.heroines[data.heroineId];
    if (choiceKey === 'public') {
      h.desire = clamp(h.desire + 10);
      h.trust = clamp(h.trust + 10);
      s.stability = clamp(s.stability - 12);
      s.scandalHeat = 0;
      pushChronicle(s, 'scandal', `${s.ruler.name}, ${h.name}와의 밀회를 만천하에 인정했다!`);
      pushLog(s, `관계 공개! 궁정이 들썩이지만 ${h.name}의 신뢰·욕망이 급상승했다.`);
    } else if (choiceKey === 'bribe') {
      if (s.gold < 450) return { ok: false, msg: '금 450이 필요합니다.' };
      s.gold -= 450;
      s.scandalHeat = Math.max(0, s.scandalHeat - 45);
      pushLog(s, '황금으로 목격자의 입을 막았다. (금 -450)');
    } else {
      h.trust = clamp(h.trust - 15);
      h.guard = clamp(h.guard + 16);
      s.stability = clamp(s.stability + 6);
      s.scandalHeat = Math.max(0, s.scandalHeat - 25);
      pushLog(s, '냉정하게 부인해 안정은 지켰으나, 그녀의 마음에 금이 갔다.');
    }
  } else if (data.kind === 'jealousy') {
    const r = s.heroines[data.rivalId];
    const t = s.heroines[data.targetId];
    if (choiceKey === 'pick_rival') {
      r.jealousy = clamp(r.jealousy - 30);
      r.trust = clamp(r.trust + 10);
      t.jealousy = clamp(t.jealousy + 25);
      t.guard = clamp(t.guard + 14);
      pushLog(s, `${r.name}의 손을 들어 주었다. ${t.name}의 눈빛이 차갑게 식었다.`);
    } else if (choiceKey === 'pick_target') {
      t.desire = clamp(t.desire + 12);
      t.trust = clamp(t.trust + 10);
      r.jealousy = clamp(r.jealousy + 28);
      r.guard = clamp(r.guard + 18);
      pushLog(s, `${t.name}의 편에 섰다. ${r.name}의 질투가 칼날처럼 벼려졌다.`);
    } else {
      if (s.gold < 600) return { ok: false, msg: '금 600이 필요합니다.' };
      s.gold -= 600;
      r.jealousy = clamp(r.jealousy - 20);
      t.jealousy = clamp(t.jealousy - 20);
      s.prestige = clamp(s.prestige + 8);
      pushLog(s, '막대한 황금과 패왕의 위압으로 궁중 수라장을 잠재웠다!');
    }
  } else if (data.kind === 'assassination') {
    const h = s.heroines[data.heroineId];
    if (choiceKey === 'overpower') {
      h.guard = clamp(h.guard - 20);
      h.trust = clamp(h.trust - 8);
      pushChronicle(s, 'scandal', `${h.name}의 독잔 암살 시도를 제압했다!`);
      pushLog(s, `단숨에 손목을 꺾어 독잔을 엎었다! 위험천만한 밤이었다.`);
    } else if (choiceKey === 'confront') {
      h.trust = clamp(h.trust + 14);
      h.desire = clamp(h.desire + 12);
      h.guard = clamp(h.guard - 24);
      s.stability = clamp(s.stability - 6);
      pushChronicle(s, 'scandal', `독잔 앞에서 ${h.name}와 목숨 건 진심을 나누었다.`);
      pushLog(s, `당신의 담력에 ${h.name}가 독잔을 던지며 무너졌다! (신뢰 +14, 욕망 +12)`);
    } else {
      h.estranged = true;
      h.open = false;
      s.stability = clamp(s.stability + 8);
      s.nations[h.origin].relation = clamp(s.nations[h.origin].relation - 24);
      pushChronicle(s, 'scandal', `${h.name}를 냉혹하게 유폐했다.`);
      pushLog(s, `${h.name}를 유폐했다. 안정 +8, 해당 세력 분노.`);
    }
  }
  s.modal = null;
  autoSave(s);
  return { ok: true };
}
