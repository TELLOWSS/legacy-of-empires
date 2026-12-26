// 제국의 혈통 V2 — 혈통 · 후계자 교육 · 피의 왕좌 계승 내전 엔진 (1대 → 5대+)
import { HEROINES, HEIR_NAMES, DESCENDANT_TITLES } from '../data/heroines.js';
import { clamp, pushLog, pushChronicle, autoSave, unlockGallery } from './state.js';
import { spendDayAP } from './economy.js';
import { sound } from './audio.js';

export function tickHeirs(s) {
  for (const k of s.kids) {
    k.age += 0.25;
    if (k.age < 18) {
      k.skill = Math.min(100, k.skill + 0.75);
    }
  }
}

export function educateHeir(s, kidId, trait) {
  const k = s.kids.find((x) => x.id === kidId);
  if (!k) return { ok: false, msg: '후계자를 찾을 수 없습니다.' };
  if (k.age >= 18) return { ok: false, msg: '이미 성년입니다.' };
  const res = spendDayAP(s, 240, 0);
  if (!res.ok) return res;
  k.trait = trait;
  k.skill = Math.min(100, k.skill + 9);
  k.support = clamp(k.support + 7);
  pushLog(s, `후계자 ${k.name} · [${trait}] 교육 완료 (역량 ${Math.round(k.skill)}, 지지 +7)`);
  sound.sfx('click');
  autoSave(s);
  return { ok: true };
}

export function sponsorHeir(s, kidId) {
  const k = s.kids.find((x) => x.id === kidId);
  if (!k) return { ok: false, msg: '후계자를 찾을 수 없습니다.' };
  const res = spendDayAP(s, 360, 0);
  if (!res.ok) return res;
  k.support = clamp(k.support + 18);
  k.claim = clamp(k.claim + 6);
  pushLog(s, `${k.name} 파벌 후원 · 지지 +18, 정통성 +6`);
  sound.sfx('click');
  autoSave(s);
  return { ok: true };
}

export function appointHeir(s, kidId) {
  const k = s.kids.find((x) => x.id === kidId);
  if (!k) return { ok: false, msg: '후계자를 찾을 수 없습니다.' };
  if (k.age < 12) return { ok: false, msg: '12세 이상부터 공식 후계자로 지명할 수 있습니다.' };
  s.kids.forEach((x) => { x.appointed = (x.id === kidId); });
  s.heirId = kidId;
  k.support = clamp(k.support + 12);
  pushChronicle(s, 'dynasty', `${k.name}(을)를 공식 후계자로 지명했다.`);
  pushLog(s, `[${k.name}](${k.trait}) 후계자 지명 완료!`);
  sound.sfx('bell');
  autoSave(s);
  return { ok: true };
}

export function canVoluntaryAbdicate(s) {
  return s.kids.some((k) => k.age >= 18);
}

export function checkSuccessionTrigger(s) {
  if (s.ruler.age < 58) return null;
  const adults = s.kids.filter((k) => k.age >= 18);
  if (!adults.length) {
    // 성년 자녀 없으면 68세에 방계 계승 위기
    if (s.ruler.age >= 68) {
      return { kind: 'emergency', heir: null, rival: null };
    }
    return null;
  }
  const heir = adults.find((k) => k.id === s.heirId) || adults[0];
  const rival = adults.filter((k) => k.id !== heir.id).sort((a, b) => (b.support + b.claim) - (a.support + a.claim))[0] || null;
  return { kind: 'crisis', heir, rival };
}

export function triggerManualSuccession(s) {
  const adults = s.kids.filter((k) => k.age >= 18);
  if (!adults.length) return { ok: false, msg: '18세 이상의 성년 후계자가 있어야 양위할 수 있습니다.' };
  const heir = adults.find((k) => k.id === s.heirId) || adults[0];
  const rival = adults.filter((k) => k.id !== heir.id).sort((a, b) => (b.support + b.claim) - (a.support + a.claim))[0] || null;
  unlockGallery(s, 'dramaCgs', 'throne');
  s.modal = { type: 'throne', data: { kind: 'crisis', heir, rival } };
  sound.sfx('scandal');
  return { ok: true };
}

export function executeSuccession(s, mode, heirId, rivalId) {
  const prevRuler = s.ruler.name;
  const chosen = s.kids.find((k) => k.id === heirId) || s.kids.filter((k) => k.age >= 18)[0];
  const rival = s.kids.find((k) => k.id === rivalId);

  if (mode === 'peace' && rival) {
    if (s.gold < 750) return { ok: false, msg: '분봉과 타협에는 금 750이 필요합니다.' };
    s.gold -= 750;
    s.stability = clamp(s.stability + 8);
    pushChronicle(s, 'dynasty', `${rival.name}에게 막대한 영지를 분봉해 피의 내전을 막았다.`);
  } else if (mode === 'purge' && rival) {
    s.stability = clamp(s.stability - 14);
    s.prestige = clamp(s.prestige - 6);
    pushChronicle(s, 'dynasty', `즉위 전야, 경쟁자 ${rival.name}의 파벌을 냉혹하게 숙청했다!`);
  } else if (mode === 'civilwar' && rival) {
    const hPower = (chosen?.skill || 50) + (chosen?.support || 50) + (chosen?.claim || 50);
    const rPower = rival.skill + rival.support + rival.claim;
    const lossRate = rPower > hPower ? 0.30 : 0.14;
    const loss = Math.min(s.nations[s.playerNation].troops - 500, Math.round(s.nations[s.playerNation].troops * lossRate));
    if (loss > 0) s.nations[s.playerNation].troops -= loss;
    s.stability = clamp(s.stability - 20);
    pushChronicle(s, 'dynasty', `피의 왕좌 내전 발발! 병력 ${loss} 손실 끝에 새 군주가 등극했다.`);
  }

  s.era++;
  s.ruler = {
    name: chosen ? chosen.name : HEIR_NAMES[s.playerNation][s.era % HEIR_NAMES[s.playerNation].length],
    age: chosen ? Math.max(20, Math.floor(chosen.age)) : 24,
    trait: chosen ? chosen.trait : '무략',
    scarred: mode === 'civilwar',
    wounded: false,
    generation: s.era,
  };
  s.kids = [];
  s.heirId = null;
  s.scandalHeat = 0;

  // 차세대 왕실 인물들 갱신 (실루엣 X — 고유의 이름·칭호·초상 유지 + 선대의 업보 일부 승계!)
  s.heroines.forEach((h, i) => {
    const tpl = HEROINES[i];
    const pool = HEIR_NAMES[tpl.nation];
    const wasCaptured = h.capturedFrom;
    const prevTrust = h.trust;
    h.era = s.era;
    h.name = pool[(s.era * 3 + i) % pool.length];
    h.title = `${s.era}대 · ${DESCENDANT_TITLES[(s.era + i) % DESCENDANT_TITLES.length]}`;
    h.age = 24 + (i % 6);
    h.open = (tpl.nation === s.playerNation) || wasCaptured || s.nations[tpl.nation].relation >= 60;
    h.pactStep = 0;
    h.pactCity = null;
    h.desire = h.open ? 34 + (s.era % 2) * 6 : 20;
    h.trust = h.open ? Math.min(55, Math.round(prevTrust * 0.6) + 18) : 24;
    h.guard = wasCaptured ? 48 : 30;
    h.jealousy = 0;
    h.married = false;
    h.lover = false;
    h.estranged = false;
    h.hasChildWithEra = false;
    h.intimacyCount = 0;
    h.lastNightSeason = -1;
    h.lastTalkSeason = -1;
    h.lastFeastSeason = -1;
    h.lastBribeSeason = -1;
    h.sceneNote = '';
    h.memories = [`제${s.era}대 군주 ${s.ruler.name}의 즉위와 함께 새 인연이 시작되었다.`];
  });

  pushChronicle(s, 'era', `제${s.era}대 ${s.ruler.name} 즉위 (선대 ${prevRuler} 계승 완료)!`);
  pushLog(s, `제${s.era}대 ${s.ruler.name}이(가) 왕좌에 올랐다! 선대의 땅과 업보가 새로운 세대로 이어진다.`);
  s.modal = null;
  s.activeTab = 'dynasty';
  sound.sfx('bell');
  autoSave(s);
  return { ok: true };
}
