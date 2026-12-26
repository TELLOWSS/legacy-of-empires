// 제국의 혈통 V3.5 — 통합 약속 · 계약 · 연화의 붉은 인장 (고려·금 첫 4계절 시제품)
import { clamp, pushLog, pushChronicle, autoSave } from './state.js';
import { addMemory } from './relationship.js';
import { sound } from './audio.js';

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
  return `약속 진행: 상경 확보까지 ${left}계절 (달성 시 중도 성벽 −25)`;
}
