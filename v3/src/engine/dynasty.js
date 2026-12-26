// 제국의 혈통 V3.0 — 혈통 가계도 · 후계자 교육 · 왕조 가보 상속 · 피의 왕좌 내전 엔진
import { HEROINES, HEIR_NAMES } from '../data/heroines.js';
import { clamp, pushLog, pushChronicle, grantAchievement, autoSave, pushRollbackSnapshot } from './state.js';
import { getHeirloomBonus } from './relics.js';
import { spendDayAP, nextSeason } from './economy.js';
import { sound } from './audio.js';

export function tickHeirs(s) {
  for (const k of s.kids) {
    k.age += 0.25;
    if (k.age < 18) k.skill = Math.min(100, k.skill + 0.8);
  }
}

export function getYouthEventData(ageMark, kidName, motherName) {
  if (ageMark === 6) return {
    title: `${kidName}의 여섯 번째 봄`,
    body: `여섯 살이 된 ${kidName}이(가) 궁정 회랑에서 목검과 죽간을 번갈아 집어 들었다. 어떤 교육을 먼저 시키시겠습니까?`,
    a: { label: '명유 스승 초빙 (−200금)', desc: '역량 +12 · 정통성 +6' },
    b: { label: '근위대와 승마 훈련', desc: '역량 +9 · 병력 +260' },
    c: { label: `${motherName}의 내당 교육`, desc: '지지 +16 · 모친 신뢰 +10' },
  };
  if (ageMark === 12) return {
    title: `${kidName}의 첫 검술 · 열두 살`,
    body: `원로 대신들이 ${kidName}의 기개를 시험하려 한다. 전선 유학으로 이름을 떨칠까, 궁정 파벌을 다질까?`,
    a: { label: '서방 국경 유학 파견', desc: '역량 +14 · 명성 +6' },
    b: { label: '귀족 자제들과 결속 연회 (−350금)', desc: '지지 +20 · 정통성 +8' },
    c: { label: `${motherName}에게 후견 전권 부여`, desc: '모친 욕망·신뢰 +10 · 지지 +12' },
  };
  return {
    title: `${kidName}, 성년 전야의 선택`,
    body: `곧 만 18세 성년을 앞둔 ${kidName}이(가) 어좌를 향한 야망을 드러냈다. 마지막 축복을 내리십시오.`,
    a: { label: '친위 기병대 하사 (−450금)', desc: '역량 +12 · 병력 +480 · 정통 +10' },
    b: { label: '제국 율법과 외교 전수', desc: '정통성 +14 · 지지 +14' },
    c: { label: '엄격한 시련으로 자질 검증', desc: '역량 +18 · 안정 −4' },
  };
}

export function checkHeirYouthEvent(s) {
  for (const k of s.kids) {
    k.youthEvents = k.youthEvents || [];
    for (const mark of [6, 12, 16]) {
      if (k.age >= mark && k.age < mark + 2 && !k.youthEvents.includes(mark)) {
        return { kidId: k.id, ageMark: mark, kidName: k.name, motherName: k.motherName };
      }
    }
  }
  return null;
}

export function resolveHeirYouthEvent(s, kidId, ageMark, pick) {
  const k = s.kids.find((x) => x.id === kidId);
  if (!k) { s.modal = null; return { ok: false }; }
  k.youthEvents = k.youthEvents || [];
  if (!k.youthEvents.includes(ageMark)) k.youthEvents.push(ageMark);
  const mom = s.heroines[k.motherId];
  if (pick === 'a') {
    const cost = ageMark === 6 ? 200 : ageMark === 16 ? 450 : 0;
    if (s.gold >= cost) s.gold -= cost;
    k.skill = Math.min(100, k.skill + (ageMark === 12 ? 14 : 12));
    k.claim = clamp(k.claim + (ageMark === 16 ? 10 : 6));
    if (ageMark === 16) s.nations[s.playerNation].troops += 480;
    if (ageMark === 12) s.prestige = clamp(s.prestige + 6);
  } else if (pick === 'b') {
    if (ageMark === 12 && s.gold >= 350) s.gold -= 350;
    k.skill = Math.min(100, k.skill + (ageMark === 6 ? 9 : 4));
    k.support = clamp(k.support + (ageMark === 12 ? 20 : ageMark === 16 ? 14 : 6));
    k.claim = clamp(k.claim + (ageMark === 16 ? 14 : 8));
    if (ageMark === 6) s.nations[s.playerNation].troops += 260;
  } else {
    k.support = clamp(k.support + (ageMark === 6 ? 16 : 12));
    if (ageMark === 16) { k.skill = Math.min(100, k.skill + 18); s.stability = clamp(s.stability - 4); }
    else if (mom) { mom.trust = clamp(mom.trust + 10); if (ageMark === 12) mom.desire = clamp(mom.desire + 10); }
  }
  pushChronicle(s, 'dynasty', `후계자 ${k.name} (${ageMark}세) 유년기 결단 완료.`);
  pushLog(s, `${k.name}(${ageMark}세) 성장 이벤트 반영 · 역량 ${Math.round(k.skill)} / 지지 ${k.support}`);
  s.modal = null; sound.sfx('chime'); autoSave(s);
  return { ok: true };
}

export function educateHeir(s, kidId, trait) {
  const k = s.kids.find((x) => x.id === kidId);
  if (!k || k.age >= 18) return { ok: false, msg: '성년 이전 후계자만 교육할 수 있습니다.' };
  const res = spendDayAP(s, 240, 0);
  if (!res.ok) return res;
  k.trait = trait; k.skill = Math.min(100, k.skill + 10); k.support = clamp(k.support + 7);
  pushLog(s, `후계자 ${k.name} · [${trait}] 교육 완료 (역량 ${Math.round(k.skill)})`);
  sound.sfx('click'); autoSave(s);
  return { ok: true };
}

export function sponsorHeir(s, kidId) {
  const k = s.kids.find((x) => x.id === kidId);
  if (!k) return { ok: false };
  const res = spendDayAP(s, 360, 0);
  if (!res.ok) return res;
  k.support = clamp(k.support + 18); k.claim = clamp(k.claim + 6);
  pushLog(s, `${k.name} 파벌 후원 · 지지 +18, 정통성 +6`);
  sound.sfx('coin'); autoSave(s);
  return { ok: true };
}

export function appointHeir(s, kidId) {
  const k = s.kids.find((x) => x.id === kidId);
  if (!k || k.age < 12) return { ok: false, msg: '12세 이상부터 지명할 수 있습니다.' };
  s.kids.forEach((x) => { x.appointed = x.id === kidId; });
  s.heirId = kidId; k.support = clamp(k.support + 12);
  pushChronicle(s, 'dynasty', `${k.name} 공식 후계자 지명.`);
  pushLog(s, `[${k.name}] 후계자 지명 완료!`);
  sound.sfx('bell'); autoSave(s);
  return { ok: true };
}

export function checkSuccessionTrigger(s) {
  if (s.ruler.age < 58) return null;
  const adults = s.kids.filter((k) => k.age >= 18);
  if (!adults.length) return s.ruler.age >= 68 ? { kind: 'emergency', heir: null, rival: null } : null;
  const heir = adults.find((k) => k.id === s.heirId) || adults[0];
  const rival = adults.filter((k) => k.id !== heir.id).sort((a, b) => (b.support + b.claim) - (a.support + a.claim))[0] || null;
  return { kind: 'crisis', heir, rival };
}

export function triggerManualSuccession(s) {
  const adults = s.kids.filter((k) => k.age >= 18);
  if (!adults.length) return { ok: false, msg: '18세 이상 성년 후계자가 있어야 양위할 수 있습니다.' };
  const heir = adults.find((k) => k.id === s.heirId) || adults[0];
  const rival = adults.filter((k) => k.id !== heir.id).sort((a, b) => (b.support + b.claim) - (a.support + a.claim))[0] || null;
  s.modal = { type: 'throne', data: { kind: 'crisis', heir, rival } };
  sound.sfx('scandal');
  autoSave(s);
  return { ok: true };
}

export function executeSuccession(s, mode, heirId, rivalId) {
  pushRollbackSnapshot(s);
  const prevRuler = s.ruler.name;
  const chosen = s.kids.find((k) => k.id === heirId && k.age >= 18) || s.kids.filter((k) => k.age >= 18)[0] || null;
  if (heirId && !chosen && s.kids.some((k) => k.id === heirId)) {
    return { ok: false, msg: '만 18세 성년 후계자만 즉위할 수 있습니다.' };
  }
  const rival = s.kids.find((k) => k.id === rivalId);
  const hl = getHeirloomBonus(s);

  // 선대 서약·결말 기록을 별도 아카이브에 보존
  s.pastEraRecords = s.pastEraRecords || [];
  s.pastEraRecords.push({
    era: s.era, ruler: prevRuler,
    spouses: s.heroines.filter((h) => h.married || h.lover).map((h) => `${h.name}(${h.married ? '정실' : '연인'}${h.arcDone ? '·완결' : ''})`),
    promises: (s.promises || []).filter((p) => p.era === s.era).map((p) => `${p.title}:${p.status}`),
  });

  if (mode === 'peace' && rival) {
    if (s.gold < 750) return { ok: false, msg: '분봉에는 금 750이 필요합니다.' };
    s.gold -= 750; s.stability = clamp(s.stability + 8);
    pushChronicle(s, 'dynasty', `${rival.name}에게 영지를 분봉해 내전을 피했다.`);
  } else if (mode === 'purge' && rival) {
    s.stability = clamp(s.stability - 14); s.prestige = clamp(s.prestige - 6);
    pushChronicle(s, 'dynasty', `즉위 전야 ${rival.name} 파벌을 숙청했다!`);
  } else if (mode === 'civilwar' && rival) {
    const hPow = (chosen?.skill || 50) + (chosen?.support || 50) + (chosen?.claim || 50) + hl.claim;
    const rPow = rival.skill + rival.support + rival.claim;
    const loss = Math.min(s.nations[s.playerNation].troops - 500, Math.round(s.nations[s.playerNation].troops * (rPow > hPow ? 0.28 : 0.14)));
    if (loss > 0) s.nations[s.playerNation].troops -= loss;
    s.stability = clamp(s.stability - 20);
    pushChronicle(s, 'dynasty', `피의 왕좌 내전 발발! 병력 ${loss} 손실 끝에 등극.`);
  }

  s.era++;
  if (s.era >= 3) grantAchievement(s, 'ACH_GEN3');
  const newName = chosen ? chosen.name : HEIR_NAMES[s.playerNation][s.era % HEIR_NAMES[s.playerNation].length];
  const newTrait = chosen ? chosen.trait : '무략';
  s.ruler = { name: newName, age: chosen ? Math.max(20, Math.floor(chosen.age)) : 24, trait: newTrait, scarred: mode === 'civilwar', generation: s.era };
  s.bloodlineHistory.push({ era: s.era, name: newName, spouse: chosen?.motherName || '방계', trait: newTrait });

  // 왕조 가보(heirloom) 영구 상속 + 새 세대 인물 상태 완전 초기화 (P0-3!)
  s.kids = []; s.heirId = null; s.scandalHeat = 0;
  s.promises = []; s.raidAlert = null;
  s.heroines.forEach((h, i) => {
    const tpl = HEROINES[i];
    const pool = HEIR_NAMES[tpl.nation];
    h.era = s.era;
    h.uid = `g${s.era}_h${i}`;
    h.name = pool[(s.era * 3 + i) % pool.length];
    h.title = `제${s.era}대 · ${tpl.title}`;
    h.age = 24 + (i % 6);
    h.open = (tpl.nation === s.playerNation) || s.nations[tpl.nation].relation >= 60;
    h.capturedFrom = false; h.pactCity = null; h.pactStep = 0;
    h.act = 1; h.arcDone = false; h.ambushSeen = false; h.pickedBanter = [];
    h.desire = h.open ? 36 : 20; h.trust = h.open ? 42 : 24; h.guard = h.open ? 28 : 48;
    h.jealousy = 0; h.married = false; h.lover = false; h.estranged = false; h.hasChildWithEra = false;
    h.intimacyCount = 0; h.lastNightSeason = -1; h.sceneNote = '';
    h.memories = [`제${s.era}대 ${newName} 즉위와 함께 새 인연이 열렸다.`];
  });

  pushChronicle(s, 'era', `제${s.era}대 ${newName} 즉위 (선대 ${prevRuler} 계승 · 가보 정통성 +${hl.claim})`);
  pushLog(s, `제${s.era}대 ${newName} 등극! 선대의 대륙과 가보가 영원히 이어진다.`);
  s.modal = null; s.activeTab = 'dynasty';
  sound.sfx('bell'); autoSave(s);
  return { ok: true };
}

// P1-4: 다음 주요 사건(경보·약속·교육·성년·스캔들·계절 사건)까지 동일 nextSeason()으로 스마트 자동 진행!
export function fastForwardToEvent(s, maxSteps = 12) {
  let stepped = 0;
  let reason = '12계절 경과';
  for (let i = 0; i < maxSteps; i++) {
    if (s.ended || s.battle || s.modal) { reason = '사건 발생'; break; }
    const preAdults = new Set(s.kids.filter((k) => k.age >= 18).map((k) => k.id));
    const preAppoint = new Set(s.kids.filter((k) => k.age >= 12).map((k) => k.id));
    const r = nextSeason(s);
    if (!r.ok) { reason = '중단'; break; }
    stepped++;
    if (s.modal) { reason = '중요 사건 발생'; break; }
    if (s.raidAlert) { reason = `반격 경보: ${s.raidAlert.cityName}`; break; }
    if (s.cities.some((c) => c.owner === s.playerNation && c.revolt >= 70)) { reason = '반란 위험 경보'; break; }
    if ((s.promises || []).some((p) => p.era === s.era && (p.status === 'active' || p.status === 'offered') && p.dueAt - s.t <= 1)) { reason = '약속 기한 임박'; break; }
    if (s.kids.some((k) => k.age >= 18 && !preAdults.has(k.id))) { reason = '후계자 성년 도달!'; break; }
    if (s.kids.some((k) => k.age >= 12 && !preAppoint.has(k.id))) { reason = '후계자 지명 가능(12세)!'; break; }
  }
  pushLog(s, `왕조 도약 ${stepped}계절 진행 · 정지 사유: ${reason}`);
  autoSave(s);
  return { ok: true, stepped, reason };
}
