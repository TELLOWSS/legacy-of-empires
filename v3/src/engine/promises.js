// 제국의 혈통 V3.5 — 통합 약속 · 계약 · 연화의 붉은 인장 (고려·금 첫 4계절 시제품)
import { clamp, pushLog, pushChronicle, autoSave } from './state.js';
import { addMemory } from './relationship.js';
import { sound } from './audio.js';

// 나머지 9인 여인 고유 서사 약속 스펙 (연화 yeona_pow와 동일한 3갈래 파급 구조!)
export const HEROINE_PROMISE_SPECS = {
  0: {
    kind: 'seoyeon_archive',
    title: '서연의 봉인 실록 — 비밀 사관의 맹세',
    note: '서연이 “선대 왕조의 치부가 담긴 실록을 공개할지 봉인할지 전하께서 결단하십시오”라고 청했다.',
    paths: [
      { key: 'a', label: '실록 공개·개혁 단행(낮1)', desc: '영구 세수 +4% · 신뢰 +16 · 안정 −4', ap: 1, taxPerm: 0.04, trust: 16, desire: 12, guard: -14, stab: -4 },
      { key: 'b', label: '황실 금고에 영구 봉인(낮1)', desc: '안정 +10 · 명성 +6 · 욕망 +14', ap: 1, stab: 10, pres: 6, desire: 14, trust: 10, guard: -8 },
      { key: 'c', label: '결단을 미루고 방치', desc: '서연 경계 +16 · 신뢰 −10', ap: 0, guard: 16, trust: -10, status: 'broken' },
    ],
  },
  1: {
    kind: 'arna_steeds',
    title: '아르나의 초원 맹약 — 백마 300필',
    note: '아르나가 “초원의 명마 떼를 제국 기병에 편입시키려면 먼저 족장들의 깃발을 인정하라”고 요구했다.',
    paths: [
      { key: 'a', label: '초원 깃발 인정·백마 편입(낮1)', desc: '병력 +950 · 신뢰 +16 · 욕망 +14', ap: 1, troops: 950, trust: 16, desire: 14, guard: -16 },
      { key: 'b', label: '부족 깃발 압수·강제 복속', desc: '명성 +10 · 금 +600 · 경계 +18', ap: 0, pres: 10, gold: 600, guard: 18, trust: -8, raidCityFromOrigin: 1 },
      { key: 'c', label: '협상 결렬·진격 강행', desc: '아르나 경계 +16 · 반격 위험', ap: 0, guard: 16, trust: -10, status: 'broken', raidCityFromOrigin: 1 },
    ],
  },
  3: {
    kind: 'soran_library',
    title: '소란의 강남 금서 — 은밀한 거래',
    note: '소란이 “남송 대서고의 금서와 상인 장부를 지켜 주신다면 제국의 세수를 열어 드리죠”라며 미소 지었다.',
    paths: [
      { key: 'a', label: '대서고 보호·장부 협약(낮1)', desc: '금 +1,100 · 영구 세수 +3% · 신뢰 +18', ap: 1, gold: 1100, taxPerm: 0.03, trust: 18, desire: 14, guard: -14 },
      { key: 'b', label: '상단 재산 몰수·금서 소각', desc: '금 +1,600 · 안정 −8 · 경계 +16', ap: 0, gold: 1600, stab: -8, guard: 16, trust: -10 },
      { key: 'c', label: '결정 유보·감시 강화', desc: '소란 경계 +14', ap: 0, guard: 14, status: 'broken' },
    ],
  },
  4: {
    kind: 'ayame_onsen',
    title: '아야메의 월영 밀서 — 교토의 맹세',
    note: '아야메가 “신사와 온천의 정전을 보장해 주시면… 그 밤의 답장을 먼저 드리겠습니다”라고 속삭였다.',
    paths: [
      { key: 'a', label: '월영 정전·밀약 수락(낮1)', desc: '욕망 +18 · 신뢰 +16 · 안정 +6', ap: 1, desire: 18, trust: 16, guard: -18, stab: 6 },
      { key: 'b', label: '신사 보물 압수(강경)', desc: '금 +950 · 명성 +6 · 경계 +16', ap: 0, gold: 950, pres: 6, guard: 16, trust: -8 },
      { key: 'c', label: '답장을 찢고 진격', desc: '아야메 경계 +18 · 반격 위험', ap: 0, guard: 18, trust: -12, status: 'broken', raidCityFromOrigin: 4 },
    ],
  },
  5: {
    kind: 'sharia_caravan',
    title: '샤리아의 향료 대상단 — 비단길 계약',
    note: '샤리아가 “사막 대상단을 호위해 주면 제국의 국고와 군량을 모두 채워 드리죠”라고 제안했다.',
    paths: [
      { key: 'a', label: '대상단 호위·이익 분배(낮1)', desc: '금 +1,200 · 식량 +900 · 신뢰 +16', ap: 1, gold: 1200, food: 900, trust: 16, desire: 14, guard: -14 },
      { key: 'b', label: '고율 통행세 징수', desc: '금 +2,000 · 안정 −6 · 경계 +18', ap: 0, gold: 2000, stab: -6, guard: 18, trust: -10 },
      { key: 'c', label: '거래 파기·사막 방치', desc: '샤리아 경계 +14', ap: 0, guard: 14, status: 'broken' },
    ],
  },
  6: {
    kind: 'yelena_chalice',
    title: '옐레나의 은성배 — 백야 성당의 서약',
    note: '옐레나가 “얼어붙은 성당의 은성배를 돌려주신다면, 북방의 겨울을 버틸 비책을 나누겠습니다”라고 말했다.',
    paths: [
      { key: 'a', label: '은성배 반환·겨울 협정(낮1)', desc: '식량 +1,400 · 신뢰 +18 · 욕망 +14', ap: 1, food: 1400, trust: 18, desire: 14, guard: -18 },
      { key: 'b', label: '은성배 용해·군자금 환수', desc: '금 +1,500 · 경계 +20 · 안정 −4', ap: 0, gold: 1500, guard: 20, stab: -4, trust: -12 },
      { key: 'c', label: '묵살·철군 명령', desc: '옐레나 경계 +16 · 반격 위험', ap: 0, guard: 16, status: 'broken', raidCityFromOrigin: 6 },
    ],
  },
  7: {
    kind: 'theodora_key',
    title: '테오도라의 황금 열쇠 — 해협의 주권',
    note: '테오도라가 “여제의 이름을 지켜 주신다면… 그리스의 불 비방과 황금 해협을 내어 드리죠”라고 도발했다.',
    paths: [
      { key: 'a', label: '여제 예우·해협 동맹(낮1)', desc: '명성 +12 · 신뢰 +18 · 욕망 +16', ap: 1, pres: 12, trust: 18, desire: 16, guard: -18, taxPerm: 0.03 },
      { key: 'b', label: '화염 병기고 강제 접수', desc: '금 +1,600 · 그리스의 불 획득 가능', ap: 0, gold: 1600, grantRelic: 'wp_greekfire', guard: 18, trust: -10 },
      { key: 'c', label: '열쇠 거부·포위 지속', desc: '테오도라 경계 +18 · 반격 위험', ap: 0, guard: 18, status: 'broken', raidCityFromOrigin: 7 },
    ],
  },
  8: {
    kind: 'valeria_knights',
    title: '발레리아의 검은 탑 — 기사의 서약',
    note: '발레리아가 “사로잡은 기사들에게 칼을 돌려줄 배포가 있다면, 나 역시 당신 편에 서겠어”라고 웃었다.',
    paths: [
      { key: 'a', label: '기사단 서약·휘하 편입(낮1)', desc: '병력 +1,100 · 신뢰 +16 · 욕망 +14', ap: 1, troops: 1100, trust: 16, desire: 14, guard: -16 },
      { key: 'b', label: '기사 몸값 일괄 징수', desc: '금 +1,700 · 경계 +16 · 명성 +4', ap: 0, gold: 1700, pres: 4, guard: 16, trust: -8 },
      { key: 'c', label: '탑 봉쇄·무기 몰수', desc: '발레리아 경계 +16 · 반격 위험', ap: 0, guard: 16, status: 'broken', raidCityFromOrigin: 8 },
    ],
  },
  9: {
    kind: 'camilla_rose',
    title: '카밀라의 장미창 — 금지된 전언',
    note: '카밀라가 “대성당의 밤 종이 울리기 전… 제 이름을 왕조에 새겨 주시겠습니까?”라고 물었다.',
    paths: [
      { key: 'a', label: '성당 서약·비밀 맹세(낮1)', desc: '명성 +12 · 욕망 +18 · 신뢰 +16', ap: 1, pres: 12, desire: 18, trust: 16, guard: -18 },
      { key: 'b', label: '왕실 십일조 국고 귀속', desc: '금 +1,800 · 안정 −6 · 경계 +14', ap: 0, gold: 1800, stab: -6, guard: 14, trust: -8 },
      { key: 'c', label: '서신 반송·거리 두기', desc: '카밀라 경계 +14', ap: 0, guard: 14, status: 'broken' },
    ],
  },
};

export function offerHeroinePromise(s, heroineId, pactChoice = 'bargain') {
  const spec = HEROINE_PROMISE_SPECS[heroineId];
  if (!spec) return null;
  const pid = `g${s.era}_h${heroineId}_prom`;
  const exists = s.promises.find((p) => p.id === pid);
  if (exists) return exists;
  const status = pactChoice === 'brutal' ? 'refused' : 'offered';
  const p = {
    id: pid,
    kind: spec.kind,
    heroineId,
    era: s.era,
    title: spec.title,
    note: spec.note,
    createdAt: s.t,
    dueAt: s.t + 3,
    chosenPath: null,
    status,
    rewardClaimed: false,
  };
  s.promises.push(p);
  pushChronicle(s, 'court', `[서약] ${spec.title} (${status === 'refused' ? '거절' : '결단 대기'})`);
  return p;
}

export function getPendingHeroinePromise(s, heroineId) {
  if (!s || !Array.isArray(s.promises)) return null;
  return s.promises.find((p) => p.heroineId === heroineId && p.era === s.era && !p.rewardClaimed && (p.status === 'offered' || p.status === 'refused')) || null;
}

export function resolveHeroinePromise(s, heroineId, pathKey) {
  if (heroineId === 2) {
    return resolveYeonhwaPromise(s, pathKey === 'a' ? 'return_pows' : pathKey === 'b' ? 'give_to_seoyeon' : 'march_zhongdu');
  }
  const spec = HEROINE_PROMISE_SPECS[heroineId];
  const p = getPendingHeroinePromise(s, heroineId);
  if (!spec || !p) return { ok: false, msg: '진행 중인 서약이 없습니다.' };
  const opt = spec.paths.find((x) => x.key === pathKey);
  if (!opt) return { ok: false, msg: '알 수 없는 선택입니다.' };
  if (opt.ap && s.dayAP < opt.ap) return { ok: false, msg: `낮 행동력 ${opt.ap}이 필요합니다.` };
  if (opt.ap) s.dayAP -= opt.ap;

  const h = s.heroines[heroineId];
  if (opt.gold) s.gold = Math.max(0, s.gold + opt.gold);
  if (opt.food) s.food = Math.max(0, s.food + opt.food);
  if (opt.troops) s.nations[s.playerNation].troops += opt.troops;
  if (opt.pres) s.prestige = clamp(s.prestige + opt.pres);
  if (opt.stab) s.stability = clamp(s.stability + opt.stab);
  if (opt.taxPerm) s.permanentTaxBonus = (s.permanentTaxBonus || 0) + opt.taxPerm;
  if (opt.grantRelic && !s.relics.includes(opt.grantRelic)) {
    s.relics.push(opt.grantRelic);
    if (!s.collectedRelics.includes(opt.grantRelic)) s.collectedRelics.push(opt.grantRelic);
  }
  if (h) {
    if (opt.trust) h.trust = clamp(h.trust + opt.trust);
    if (opt.desire) h.desire = clamp(h.desire + opt.desire);
    if (opt.guard) h.guard = clamp(h.guard + opt.guard);
    addMemory(h, s, `[${spec.title}] ${opt.label}`);
  }
  if (opt.raidCityFromOrigin != null && !s.raidAlert) {
    const foeId = opt.raidCityFromOrigin;
    const foeCity = s.cities.find((c) => c.owner === s.playerNation && c.origin === foeId);
    if (foeCity && s.nations[foeId]?.alive && !s.nations[foeId].ally && s.nations[foeId].truceUntil <= s.t) {
      s.raidAlert = { cityId: foeCity.id, cityName: foeCity.name, attackerId: foeId, stage: 0, issuedAt: s.t, dueAt: s.t + 2, reason: '서약 결렬로 반격 예고 발령!' };
    }
  }
  p.chosenPath = pathKey;
  p.status = opt.status || 'fulfilled';
  p.rewardClaimed = true;
  p.note = `완료: ${opt.label} (${opt.desc})`;
  pushChronicle(s, 'court', `[서약 완료] ${spec.title} → ${opt.label}`);
  pushLog(s, `${spec.title} · ${opt.label}`);
  sound.sfx(p.status === 'broken' ? 'horn' : 'seal');
  autoSave(s);
  return { ok: true, promise: p };
}

export function offerYeonhwaPowPromise(s, pactChoice) {
  // 중복 방지: 같은 세대에 이미 생성되어 있으면 재발급 금지
  const exists = s.promises.find((p) => p.id === `g${s.era}_yeona_pow`);
  if (exists) return exists;
  const status = pactChoice === 'brutal' ? 'refused' : 'offered';
  const note = pactChoice === 'honor'
    ? '연화가 “요양에서 사라진 내 기병 30명의 명부를 먼저 돌려 달라”고 청했다.'
    : pactChoice === 'bargain'
      ? '연화의 명부를 두고 서연도 사본을 요구했다. 두 여인의 시선이 교차한다.'
      : '수탈에 분노한 연화가 협상을 거절했다. 포로를 돌려보내야만 회담이 열린다.';
  const p = {
    id: `g${s.era}_yeona_pow`,
    kind: 'yeona_pow',
    heroineId: 2,
    rivalHeroineId: 0,
    era: s.era,
    cityId: 10, // 요양
    targetCityId: 8, // 중도
    bonusCityId: 9, // 상경
    title: '연화의 붉은 인장 — 요양 포로 명부',
    note,
    createdAt: s.t,
    dueAt: s.t + 2,
    requiredAction: 'return_pows',
    chosenPath: null,
    status,
    rewardClaimed: false,
  };
  s.promises.push(p);
  pushChronicle(s, 'court', `[약속] ${p.title} (${status === 'refused' ? '협상 거절' : '응답 대기'})`);
  return p;
}

// 3갈래 선택: 'return_pows' | 'give_to_seoyeon' | 'march_zhongdu'
export function resolveYeonhwaPromise(s, pathKey) {
  const p = s.promises.find((x) => x.kind === 'yeona_pow' && x.era === s.era && !x.rewardClaimed);
  if (!p) return { ok: false, msg: '진행 중인 포로 명부 약속이 없습니다.' };
  const yeon = s.heroines[2];
  const seoy = s.heroines[0];

  if (pathKey === 'return_pows') {
    if (s.dayAP <= 0) return { ok: false, msg: '낮 행동력 1이 필요합니다.' };
    s.dayAP--;
    p.chosenPath = 'return_pows';
    p.status = 'active';
    p.dueAt = s.t + 2;
    yeon.trust = clamp(yeon.trust + 16);
    yeon.desire = clamp(yeon.desire + 14);
    yeon.guard = clamp(yeon.guard - 18);
    // 상경을 이미 보유 중이면 즉시 수문 해금!
    if (s.cities[9]?.owner === s.playerNation) {
      applyWatergateReward(s, p);
    } else {
      p.note = '포로 송환 개시! 2계절 안에 상경을 확보하면 중도 수문(성벽 −25)을 연다.';
      pushLog(s, '연화의 기병 30명 송환 시작 · 상경 확보 시 중도 성벽 −25 해금!');
      addMemory(yeon, s, '“약속을 지키기 시작하셨군요. 상경을 확보하시면 중도의 수문을 열겠습니다.”');
    }
    sound.sfx('seal');
  } else if (pathKey === 'give_to_seoyeon') {
    if (s.dayAP <= 0) return { ok: false, msg: '낮 행동력 1이 필요합니다.' };
    s.dayAP--;
    p.chosenPath = 'give_to_seoyeon';
    p.status = 'fulfilled';
    p.rewardClaimed = true;
    seoy.trust = clamp(seoy.trust + 16);
    seoy.desire = clamp(seoy.desire + 12);
    yeon.guard = clamp(yeon.guard + 12);
    if (s.raidAlert && s.raidAlert.cityId === 10) s.raidAlert = null;
    p.note = '첩자 적발 완료! 요양 반격 경보가 취소됐다. 연화는 사본 공개를 조건으로 재협상을 요구한다.';
    addMemory(seoy, s, '“실록에 이 진실을 남길지… 전하의 뜻을 따르겠습니다.”');
    addMemory(yeon, s, '명부가 서연에게 넘어간 사실을 알고 차갑게 물러났다.');
    pushChronicle(s, 'court', '요양 포로 명부를 서연에게 넘겨 첩자를 적발하고 요양 반격을 차단.');
    pushLog(s, '서연에게 명부 전달 · 첩자 적발로 요양 반격 취소! (중도 성벽 유지)');
    sound.sfx('silk');
  } else if (pathKey === 'march_zhongdu') {
    p.chosenPath = 'march_zhongdu';
    p.status = 'broken';
    p.rewardClaimed = true;
    yeon.guard = clamp(yeon.guard + 20);
    yeon.trust = clamp(yeon.trust - 12);
    seoy.trust = clamp(seoy.trust + 6);
    // 다음 계절 요양에 반격 예고 배치 (정전/동맹 시 제외)
    if (s.nations[2]?.alive && !s.nations[2].ally && s.nations[2].truceUntil <= s.t) {
      s.raidAlert = {
        cityId: 10, cityName: '요양', attackerId: 2,
        stage: 0, issuedAt: s.t, dueAt: s.t + 2,
        reason: '중도 강행 진군으로 배후가 노출됐다!',
      };
    }
    p.note = '연화 협상 중단 · 즉시 중도 출정 가능 (요양에 금나라 반격 예고 발생!).';
    pushChronicle(s, 'war', '포로 명부 약속을 미루고 중도 강행 진군을 택함. 요양 방어 경고!');
    pushLog(s, '곧장 중도로 진군 가능! 단, 요양에 반격 경보가 발령되었습니다.');
    sound.sfx('horn');
  } else {
    return { ok: false, msg: '알 수 없는 선택입니다.' };
  }

  autoSave(s);
  return { ok: true, promise: p };
}

function applyWatergateReward(s, p) {
  if (p.rewardClaimed) return;
  p.rewardClaimed = true;
  p.status = 'fulfilled';
  const yeon = s.heroines[2];
  const zhongdu = s.cities[8];
  if (zhongdu && zhongdu.owner === 2) {
    s.citySiegeBonus = s.citySiegeBonus || {};
    s.citySiegeBonus[8] = 25;
    p.note = '병사 서른이 돌아왔다! 연화가 중도 수문 위치를 전해 다음 공성에 한해 성벽 −25 적용!';
    addMemory(yeon, s, '“병사 서른이 모두 돌아왔습니다. 오늘은 갑옷을 두고 오겠습니다.” (중도 수문 해금)');
    pushChronicle(s, 'war', '연화의 붉은 인장 이행! 중도 수문 해금(다음 공성 성벽 −25).');
    pushLog(s, '연화의 편지 도착: 중도 수문 해금(다음 공성 성벽 −25) 및 궁정 초대!');
  } else {
    // 예외 처리: 중도가 제3국 소유이거나 이미 점령됨 → 요양 수비 정보로 치환!
    const yoyang = s.cities[10];
    if (yoyang && yoyang.owner === s.playerNation) {
      yoyang.loyal = clamp(yoyang.loyal + 20);
      yoyang.wall = Math.min(yoyang.maxWall, yoyang.wall + 20);
    }
    p.note = '중도가 이미 변했기에 연화가 요양 수비 정보를 넘겼다. (요양 성벽·충성 +20)';
    pushChronicle(s, 'war', '연화의 붉은 인장 이행(예외 치환): 요양 수비 정보 획득!');
    pushLog(s, '연화의 보답: 요양 수비 강화(성벽 +20 · 충성 +20)!');
  }
  yeon.desire = clamp(yeon.desire + 14);
  yeon.trust = clamp(yeon.trust + 12);
  sound.sfx('chime');
}

export function tickPromises(s) {
  if (!Array.isArray(s.promises)) return;
  for (const p of s.promises) {
    if (p.era !== s.era || p.rewardClaimed) continue;
    if (p.kind === 'yeona_pow') {
      if (p.status === 'active' && s.cities[9]?.owner === s.playerNation) {
        applyWatergateReward(s, p);
      } else if ((p.status === 'active' || p.status === 'offered') && s.t >= p.dueAt) {
        p.status = 'expired';
        p.note = '기한 만료: 약속이 이행되지 않아 연화의 수문 제안이 철회됐다.';
        pushLog(s, `[약속 만료] ${p.title}`);
      }
    } else if ((p.status === 'offered' || p.status === 'refused') && s.t >= p.dueAt) {
      p.status = 'expired';
      p.note = '기한 만료: 서약 응답 시한이 지나 철회됐다.';
      pushLog(s, `[서약 만료] ${p.title}`);
    }
  }
}

export function getActivePromiseSummary(s) {
  if (!s) return '';
  if (s.raidAlert) {
    const left = Math.max(0, s.raidAlert.dueAt - s.t);
    return `⚠ 반격 예고: ${s.raidAlert.cityName} (${left}계절 내 수비·정전·첩보 대응!)`;
  }
  const reb = s.cities.find((c) => c.owner === s.playerNation && c.revolt >= 70);
  if (reb) {
    const left = reb.revoltDue != null ? Math.max(0, reb.revoltDue - s.t) : 2;
    return `⚠ 반란 위험: ${reb.name} (${left}계절 내 위무·저세율 필요)`;
  }
  const p = (s.promises || []).find((x) => x.era === s.era && (x.status === 'offered' || x.status === 'active' || x.status === 'refused'));
  if (!p) return '';
  if (p.status === 'offered' || p.status === 'refused') return `약속 대기: ${p.title} — 궁정·지도에서 선택`;
  const left = Math.max(0, p.dueAt - s.t);
  return p.kind === 'yeona_pow'
    ? `약속 진행: 상경 확보까지 ${left}계절 (달성 시 중도 성벽 −25)`
    : `약속 진행: ${p.title} (${left}계절 남음)`;
}
