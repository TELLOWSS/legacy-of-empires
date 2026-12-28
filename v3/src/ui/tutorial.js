// 제국의 혈통 V7.3 — 비차단 인터랙티브 튜토리얼 (6단계 하이라이트 워크스루 + 30초 그림 요약 모달)
import { getAttackableTargets } from '../engine/state.js';
import { ico } from './icons.js';

export const TUT_TOTAL = 6;

export function ensureTutState(s) {
  if (!s) return null;
  if (!s.tut || typeof s.tut !== 'object') {
    s.tut = { active: false, step: 0, done: true, rewarded: false, recruited: false, talked: false, wallBroken: false };
  }
  return s.tut;
}

export function resetTutorial(s, active = true) {
  if (!s) return;
  s.tut = { active, step: 0, done: !active, rewarded: !!s.tut?.rewarded, recruited: false, talked: false, wallBroken: false };
  s.coachStep = active ? 0 : 3;
}

function finishTutorial(s) {
  const t = ensureTutState(s);
  if (!t || t.done) return '';
  t.done = true;
  t.active = false;
  t.step = TUT_TOTAL;
  s.coachStep = 3;
  if (!t.rewarded) {
    t.rewarded = true;
    s.gold += 400;
    s.food += 400;
    return '입문 6단계 완료! 지원 보상 금 +400 · 군량 +400 지급!';
  }
  return '입문 가이드를 마쳤습니다. 자유롭게 정복을 이어가십시오!';
}

// 실제 플레이어 행동에 반응해 단계 자동 진행 (클릭 차단 없음!)
export function onTutAction(s, act, extra = {}) {
  const t = ensureTutState(s);
  if (!t || !t.active || t.done) return '';

  if (act === 'recruit' || act === 'recruit-unit') {
    t.recruited = true;
    if (t.step === 0) {
      const targets = getAttackableTargets(s, s.playerNation);
      const isAtkSel = targets.some((x) => x.city.id === s.selectedCity);
      t.step = isAtkSel ? 2 : 1;
    }
    return '';
  }
  if (act === 'select-city') {
    const targets = getAttackableTargets(s, s.playerNation);
    if (t.step <= 1 && targets.some((x) => x.city.id === s.selectedCity)) {
      t.step = 2;
    }
    return '';
  }
  if (act === 'start-battle') {
    if (t.step <= 2) {
      t.step = 3;
      s.coachStep = Math.max(s.coachStep || 0, 1);
    }
    return '';
  }
  if (act === 'tactic' && s.battle) {
    if (s.battle.mode === 'field' || s.battle.wall <= 45) t.wallBroken = true;
    return '';
  }
  if (act === 'battle-end' || act === 'capture-pact' || act === 'retreat' || act === 'close-report') {
    if (t.step <= 3) {
      t.step = 4;
      s.coachStep = Math.max(s.coachStep || 0, 2);
    }
    return '';
  }
  if (act === 'go-tab' && extra.tab === 'court' && t.step >= 3 && t.step <= 4) {
    t.step = 5;
    s.coachStep = Math.max(s.coachStep || 0, 2);
    return '';
  }
  if (act === 'report-heroine' && t.step <= 4) {
    t.step = 5;
    s.coachStep = Math.max(s.coachStep || 0, 2);
    return '';
  }
  if (act === 'talk' || act === 'feast' || act === 'bribe' || act === 'gift') {
    t.talked = true;
    if (t.step >= 4) return finishTutorial(s);
  }
  if (act === 'next-season' && (t.step >= 4 || t.talked)) {
    return finishTutorial(s);
  }
  return '';
}

export function getTutorialGuide(s) {
  const t = ensureTutState(s);
  if (!t || !t.active || t.done || s.autopilot?.mode !== 'manual') return null;

  const targets = getAttackableTargets(s, s.playerNation);
  const isAtkSel = targets.some((x) => x.city.id === s.selectedCity);
  const step = (t.step === 1 && isAtkSel) ? 2 : (t.step === 4 && s.activeTab === 'court') ? 5 : t.step;

  if (step === 0) {
    return {
      step: 0, badge: '1 / 6 내정',
      title: '징병으로 병력 준비',
      body: '하단 [징병]을 눌러 병력을 먼저 늘려 보십시오.',
      selector: '[data-act="recruit"]',
    };
  }
  if (step === 1) {
    if (s.activeTab !== 'map') {
      return {
        step: 1, badge: '2 / 6 지도',
        title: '지도로 이동',
        body: '[지도] 탭으로 돌아와 적 거점을 고르십시오.',
        selector: '[data-act="go-tab"][data-tab="map"]',
      };
    }
    return {
      step: 1, badge: '2 / 6 목표',
      title: '공격할 적 거점 선택',
      body: '지도 상단 [출정 후보] 또는 붉은 화살표 거점을 눌러 보십시오.',
      selector: '.target-strip .tgt-chip',
    };
  }
  if (step === 2) {
    if (s.activeTab !== 'map') {
      return {
        step: 2, badge: '3 / 6 출정',
        title: '지도로 이동',
        body: '[지도] 탭에서 고른 적 거점으로 출정할 수 있습니다.',
        selector: '[data-act="go-tab"][data-tab="map"]',
      };
    }
    if (!isAtkSel) {
      return {
        step: 2, badge: '3 / 6 목표',
        title: '인접 적 거점 선택',
        body: '먼저 [출정 후보]에서 공격할 적 거점을 하나 선택하십시오.',
        selector: '.target-strip .tgt-chip',
      };
    }
    return {
      step: 2, badge: '3 / 6 출정',
      title: '첫 출정 시작!',
      body: '붉은 [출정] 버튼을 눌러 전투를 시작하십시오.',
      selector: '[data-act="start-battle"]',
    };
  }
  if (step === 3) {
    if (s.activeTab !== 'battle' || !s.battle) {
      if (s.battle) {
        return {
          step: 3, badge: '4 / 6 전투',
          title: '전장으로 복귀',
          body: '[전투] 탭으로 돌아와 교전을 이어가십시오.',
          selector: '[data-act="go-tab"][data-tab="battle"]',
        };
      }
      return {
        step: 4, badge: '5 / 6 궁정',
        title: '밤의 궁정으로 이동',
        body: '[밤의 궁정]을 눌러 여인을 만나 보십시오.',
        selector: s.activeTab === 'map' ? '.night-cta' : '[data-act="go-tab"][data-tab="court"]',
      };
    }
    const b = s.battle;
    const isField = b.mode === 'field' || !b.maxWall || b.wall <= 0;
    if (!isField && b.wall > 40) {
      return {
        step: 3, badge: '4 / 6 공성',
        title: `성벽(${b.wall})을 먼저 허무십시오`,
        body: '[화공·공성 (R)]으로 성벽을 40 이하로 낮추면 피해가 크게 늘어납니다.',
        selector: '[data-act="tactic"][data-cmd="공성"]',
      };
    }
    if (!b.ultUsed && (b.spirit || 0) >= 100) {
      return {
        step: 3, badge: '4 / 6 필살',
        title: '투지 100% — 필살기 해방!',
        body: '빛나는 [필살기 (V)] 버튼으로 전황을 가르십시오!',
        selector: '[data-act="tactic"][data-cmd="필살기"]',
      };
    }
    return {
      step: 3, badge: isField ? '4 / 6 야전' : '4 / 6 상성',
      title: `적 예고 [${b.nextIntent?.cmd || '방어'}] 대응`,
      body: '[유리▲] 전술을 고르거나 3열 진형을 조정해 싸워 보십시오.',
      selector: '.tactic-btn.t-win',
      fallbackSelector: '[data-act="tactic"][data-cmd="화살"]',
    };
  }
  if (step === 4) {
    return {
      step: 4, badge: '5 / 6 궁정',
      title: '밤의 궁정으로 이동',
      body: '[궁정]을 눌러 여인과 접견하면 입문 보상(금+400·군량+400)!',
      selector: s.activeTab === 'map' ? '.night-cta' : '[data-act="go-tab"][data-tab="court"]',
    };
  }
  if (s.activeTab !== 'court') {
    return {
      step: 5, badge: '6 / 6 인연',
      title: '궁정 탭 열기',
      body: '[궁정] 탭에서 여인을 만나 입문 보상을 받아 보십시오.',
      selector: '[data-act="go-tab"][data-tab="court"]',
    };
  }
  const selH = s.heroines[s.selectedHeroine];
  if (!selH?.open || selH.estranged) {
    return {
      step: 5, badge: '6 / 6 인연',
      title: '열린 여인 선택',
      body: '목록에서 봉인되지 않은 여인을 먼저 눌러 보십시오.',
      selector: '.roster-card:not(.locked)',
    };
  }
  if (s.nightAP <= 0) {
    return {
      step: 5, badge: '6 / 6 계절',
      title: '다음 계절로 넘기기',
      body: '오늘 밤 행동력을 썼습니다. [다음 계절]로 넘기면 입문이 완료됩니다!',
      selector: '[data-act="next-season"]',
    };
  }
  return {
    step: 5, badge: '6 / 6 인연',
    title: `${selH.name}에게 심야 접견`,
    body: '[심야 접견]으로 욕망·신뢰를 올리면 19+ 침전이 열립니다. (보상 금+400·군량+400)',
    selector: '[data-act="talk"]',
  };
}

export function renderTutorialStrip(s) {
  const g = getTutorialGuide(s);
  if (!g) return '';
  const dots = Array.from({ length: TUT_TOTAL }, (_, i) => (
    `<i class="tut-dot ${i < g.step ? 'done' : i === g.step ? 'now' : ''}"></i>`
  )).join('');
  return `
    <div class="tut-strip" role="region" aria-label="입문 튜토리얼 안내">
      <div class="tut-left">
        <span class="tut-badge">${g.badge}</span>
        <div class="tut-copy">
          <strong>${g.title}</strong>
          <span>${g.body}</span>
        </div>
      </div>
      <div class="tut-right">
        <div class="tut-dots" aria-hidden="true">${dots}</div>
        <button class="mini-pill" data-act="tut-locate" title="강조된 버튼으로 이동">위치</button>
        <button class="mini-pill" data-act="open-tut-guide">요약</button>
        <button class="mini-pill dim" data-act="skip-tut">건너뛰기</button>
      </div>
    </div>`;
}

export function applyTutorialSpotlight(s) {
  document.querySelectorAll('.tut-target-glow').forEach((el) => {
    el.classList.remove('tut-target-glow');
  });
  if (!s || s.modal) return;
  const g = getTutorialGuide(s);
  if (!g || !g.selector) return;
  const target = document.querySelector(g.selector) || (g.fallbackSelector ? document.querySelector(g.fallbackSelector) : null);
  if (target && !target.disabled) {
    target.classList.add('tut-target-glow');
  }
}

export function locateTutorialTarget(s) {
  const g = getTutorialGuide(s);
  if (!g) return false;
  const target = document.querySelector(g.selector) || (g.fallbackSelector ? document.querySelector(g.fallbackSelector) : null);
  if (!target) return false;
  target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
  target.classList.remove('tut-target-glow');
  void target.offsetWidth;
  target.classList.add('tut-target-glow');
  return true;
}

export function renderQuickGuideModal(isTitle = false) {
  return `
  <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="30초 빠른 입문 가이드">
    <div class="cine-modal glass-4 quick-guide-modal">
      <div class="mg-head">
        <div>
          <span class="cm-kicker">${ico('compass', 13)} 처음 오신 군주님을 위한 핵심 요약</span>
          <h2>30초 만에 익히는 제국의 혈통</h2>
        </div>
        <button class="btn ghost sm" data-act="close-tut-guide">${ico('close', 14)} 닫기</button>
      </div>

      <div class="qg-grid">
        <article class="qg-card">
          <div class="qg-num">01</div>
          <h3>낮 · 영토 정복</h3>
          <p class="qg-lead">돈·식량으로 군사를 모아 대륙을 넓힙니다.</p>
          <ol>
            <li><strong>징병</strong>·도시 <strong>특화</strong>로 병력을 키웁니다.</li>
            <li>붉은 화살표(<strong>출정 후보</strong>) 거점을 눌러 <strong>출정</strong>합니다.</li>
            <li>공성전은 <strong>공성(R)</strong>으로 성벽을 40 이하로 허문 뒤 <strong>유리▲</strong>·<strong>3열 진형</strong>·<strong>필살기(V)</strong>를 씁니다.</li>
          </ol>
        </article>

        <article class="qg-card rose">
          <div class="qg-num">02</div>
          <h3>밤 · 궁정과 19+ 인연</h3>
          <p class="qg-lead">정복한 나라의 여인과 밤의 밀회를 즐깁니다.</p>
          <ol>
            <li><strong>심야 접견·선물</strong>로 <strong>욕망·신뢰</strong>를 올리고 <strong>경계</strong>를 낮춥니다.</li>
            <li>최애 선물은 효과 <strong>1.8배</strong>, 조건 달성 시 <strong>제2/3막 서사·19+ 침전</strong>이 열립니다.</li>
            <li>혼인·연인 관계에서 <strong>후계자</strong>를 얻어 왕조를 잇습니다.</li>
          </ol>
        </article>

        <article class="qg-card gold">
          <div class="qg-num">03</div>
          <h3>성장 · 칙령 오토</h3>
          <p class="qg-lead">깊은 전략과 두 손 놓는 감상을 함께 지원합니다.</p>
          <ol>
            <li>전투 승리로 <strong>교리(Doctrine)</strong>·<strong>장수 Lv.1~5</strong>·<strong>권역 패권 세트</strong>가 해금됩니다.</li>
            <li>상단 <strong>[칙령]</strong>(<code>P</code>)을 켜면 내정·전투가 반자동으로 돌아갑니다.</li>
            <li><strong>수도 함락·19+ 침전·위기</strong> 순간에만 멈춰 직접 선택할 수 있습니다!</li>
          </ol>
        </article>
      </div>

      <div class="qg-tip">
        <strong>한눈에 보는 상단 자원</strong> ·
        <span><b>금</b>: 징병·보수·선물</span> ·
        <span><b>식량</b>: 출정·병력 유지</span> ·
        <span><b>행동력</b>: 낮(전쟁·내정) / 밤(궁정)</span>
      </div>

      <div class="qg-actions">
        ${isTitle
          ? `<button class="btn gold lg pulse-btn" data-act="start-tut-walk">${ico('battle', 15)} 직접 따라하기 시작 (보상 금+400·군량+400)</button>
             <button class="btn ghost lg" data-act="close-tut-guide">타이틀로 돌아가기</button>`
          : `<button class="btn gold lg" data-act="restart-tut">${ico('compass', 15)} 단계별 하이라이트 다시 시작</button>
             <button class="btn ghost lg" data-act="close-tut-guide">바로 계속 플레이</button>`}
      </div>
    </div>
  </div>`;
}
