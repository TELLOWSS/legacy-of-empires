// 제국의 혈통 V7.4 — 초보자 눈높이 스포트라이트 튜토리얼 (실제 화면 어둡게 + 구멍 스포트라이트 + 화살표 말풍선!)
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
    return '입문 완료! 축하 지원금 금 +400 · 군량 +400 지급!';
  }
  return '입문 가이드를 마쳤습니다. 이제 자유롭게 정복해 보세요!';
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
      step: 0, badge: '1 / 6',
      short: '병사 모으기',
      cta: '여기 눌러 병사를 모으세요',
      why: '병사가 많아야 첫 싸움에서 쉽게 이깁니다. (금·식량 써서 즉시 충원)',
      selector: '[data-act="recruit"]',
    };
  }
  if (step === 1) {
    if (s.activeTab !== 'map') {
      return {
        step: 1, badge: '2 / 6',
        short: '지도로 돌아가기',
        cta: '[지도] 버튼을 눌러 주세요',
        why: '지도 화면에서 공격할 적 성을 고를 수 있어요.',
        selector: '[data-act="go-tab"][data-tab="map"]',
      };
    }
    return {
      step: 1, badge: '2 / 6',
      short: '공격할 성 고르기',
      cta: '이 적 성 버튼을 눌러 보세요',
      why: '내 땅과 바로 붙어 있어 지금 바로 쳐들어갈 수 있는 곳입니다.',
      selector: '.target-strip .tgt-chip',
    };
  }
  if (step === 2) {
    if (s.activeTab !== 'map') {
      return {
        step: 2, badge: '3 / 6',
        short: '지도로 돌아가기',
        cta: '[지도] 버튼을 눌러 주세요',
        why: '방금 고른 적 성으로 공격하러 갑니다.',
        selector: '[data-act="go-tab"][data-tab="map"]',
      };
    }
    if (!isAtkSel) {
      return {
        step: 2, badge: '3 / 6',
        short: '적 성 고르기',
        cta: '먼저 이 적 성을 누르세요',
        why: '공격할 성을 하나 골라야 출정 버튼이 열립니다.',
        selector: '.target-strip .tgt-chip',
      };
    }
    return {
      step: 2, badge: '3 / 6',
      short: '첫 공격 시작',
      cta: '붉은 [출정] 버튼 클릭!',
      why: '누르면 바로 전투 화면으로 넘어갑니다.',
      selector: '[data-act="start-battle"]',
    };
  }
  if (step === 3) {
    if (s.activeTab !== 'battle' || !s.battle) {
      if (s.battle) {
        return {
          step: 3, badge: '4 / 6',
          short: '전투로 돌아가기',
          cta: '[전투] 탭을 눌러 주세요',
          why: '아직 진행 중인 싸움이 있어요.',
          selector: '[data-act="go-tab"][data-tab="battle"]',
        };
      }
      return {
        step: 4, badge: '5 / 6',
        short: '여인 만나러 가기',
        cta: '[궁정] 버튼을 눌러 보세요',
        why: '낮의 싸움이 끝났어요! 밤에는 여인과 만나 관계를 키울 수 있습니다.',
        selector: s.activeTab === 'map' ? '.night-cta' : '[data-act="go-tab"][data-tab="court"]',
      };
    }
    const b = s.battle;
    const isField = b.mode === 'field' || !b.maxWall || b.wall <= 0;
    if (!isField && b.wall > 40) {
      return {
        step: 3, badge: '4 / 6',
        short: '성벽부터 부수기',
        cta: '[공성]으로 벽부터 부수세요',
        why: `지금 성벽이 단단해요(${b.wall}). 40 아래로 깎아야 적에게 큰 피해가 들어갑니다.`,
        selector: '[data-act="tactic"][data-cmd="공성"]',
      };
    }
    if (!b.ultUsed && (b.spirit || 0) >= 100) {
      return {
        step: 3, badge: '4 / 6',
        short: '필살기 쓰기',
        cta: '필살기 게이지 꽉 참! 클릭!',
        why: '가장 강한 기술입니다. 적 병사와 사기를 한 번에 크게 깎아요.',
        selector: '[data-act="tactic"][data-cmd="필살기"]',
      };
    }
    return {
      step: 3, badge: '4 / 6',
      short: isField ? '유리한 전술 선택' : '상성 공격',
      cta: '이 버튼이 적에게 유리해요!',
      why: '초록 표시된 기술은 적의 다음 행동을 이겨 더 큰 피해를 줍니다.',
      selector: '.tactic-btn.t-win',
      fallbackSelector: '[data-act="tactic"][data-cmd="화살"]',
    };
  }
  if (step === 4) {
    return {
      step: 4, badge: '5 / 6',
      short: '여인 만나러 가기',
      cta: '이 [궁정] 버튼을 누르세요',
      why: '전쟁만 있는 게 아니에요! 여인과 친해지면 19+ 밤 장면과 후계자가 열립니다.',
      selector: s.activeTab === 'map' ? '.night-cta' : '[data-act="go-tab"][data-tab="court"]',
    };
  }
  if (s.activeTab !== 'court') {
    return {
      step: 5, badge: '6 / 6',
      short: '궁정 열기',
      cta: '[궁정] 버튼을 눌러 주세요',
      why: '마지막 단계예요! 여인에게 말을 걸면 입문 보상을 드립니다.',
      selector: '[data-act="go-tab"][data-tab="court"]',
    };
  }
  const selH = s.heroines[s.selectedHeroine];
  if (!selH?.open || selH.estranged) {
    return {
      step: 5, badge: '6 / 6',
      short: '열린 여인 선택',
      cta: '이 여인 카드를 먼저 누르세요',
      why: '자물쇠가 없는 여인부터 대화를 나눌 수 있어요.',
      selector: '.roster-card:not(.locked)',
    };
  }
  if (s.nightAP <= 0) {
    return {
      step: 5, badge: '6 / 6',
      short: '다음 계절로',
      cta: '[다음 계절]로 넘겨 보세요',
      why: '오늘 밤 행동력을 다 썼어요. 넘기면 입문 완료 보상(금+400·군량+400)!',
      selector: '[data-act="next-season"]',
    };
  }
  return {
    step: 5, badge: '6 / 6',
    short: '첫 대화 나누기',
    cta: '여기 눌러 첫 대화를 나눠 보세요!',
    why: '대화·선물로 욕망과 신뢰를 높이면 19+ 침전이 열립니다. (완료 보상 금+400·군량+400)',
    selector: '[data-act="talk"]',
  };
}

// 상단 얇은 진행 표시줄 (중복 설명 없이 단계·점·버튼만 간결하게!)
export function renderTutorialStrip(s) {
  const g = getTutorialGuide(s);
  if (!g) return '';
  const dots = Array.from({ length: TUT_TOTAL }, (_, i) => (
    `<i class="tut-dot ${i < g.step ? 'done' : i === g.step ? 'now' : ''}"></i>`
  )).join('');
  return `
    <div class="tut-strip" role="region" aria-label="입문 튜토리얼 진행">
      <div class="tut-left">
        <span class="tut-badge">${g.badge}</span>
        <strong>${g.short}</strong>
        <span class="tut-hint-chip">빛나는 버튼을 눌러 진행하세요</span>
      </div>
      <div class="tut-right">
        <div class="tut-dots" aria-hidden="true">${dots}</div>
        <button class="mini-pill" data-act="tut-locate" title="강조된 버튼 위치로 이동">어디?</button>
        <button class="mini-pill" data-act="open-tut-guide">30초 요약</button>
        <button class="mini-pill dim" data-act="skip-tut">그만 보기</button>
      </div>
    </div>`;
}

function getOverlayRoot() {
  let host = document.getElementById('tut-overlay');
  if (!host) {
    host = document.createElement('div');
    host.id = 'tut-overlay';
    host.className = 'tut-overlay';
    host.setAttribute('aria-live', 'polite');
    document.body.appendChild(host);
  }
  return host;
}

export function clearTutorialOverlay() {
  const host = document.getElementById('tut-overlay');
  if (host) host.innerHTML = '';
  document.querySelectorAll('.tut-target-glow').forEach((el) => el.classList.remove('tut-target-glow'));
}

let activeTutState = null;
let boundResize = false;

function positionOverlay(s) {
  const host = document.getElementById('tut-overlay');
  if (!s || s.modal) { if (host) host.innerHTML = ''; return; }
  const g = getTutorialGuide(s);
  if (!g || !g.selector) { if (host) host.innerHTML = ''; return; }

  const target = document.querySelector(g.selector) || (g.fallbackSelector ? document.querySelector(g.fallbackSelector) : null);
  if (!target || target.disabled) { if (host) host.innerHTML = ''; return; }

  document.querySelectorAll('.tut-target-glow').forEach((el) => el.classList.remove('tut-target-glow'));
  target.classList.add('tut-target-glow');

  const rect = target.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) { if (host) host.innerHTML = ''; return; }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = 6;
  const sx = Math.max(0, rect.left - pad);
  const sy = Math.max(0, rect.top - pad);
  const sw = Math.min(vw - sx, rect.width + pad * 2);
  const sh = Math.min(vh - sy, rect.height + pad * 2);

  const root = getOverlayRoot();
  root.innerHTML = `
    <div class="tut-spot-ring" style="left:${sx.toFixed(1)}px;top:${sy.toFixed(1)}px;width:${sw.toFixed(1)}px;height:${sh.toFixed(1)}px"></div>
    <div class="tut-bubble" id="tut-bubble" role="status">
      <div class="tut-b-arrow" id="tut-b-arrow"></div>
      <div class="tut-b-top">
        <span class="tut-b-step">${g.badge}</span>
        <strong class="tut-b-cta">${g.cta}</strong>
      </div>
      <p class="tut-b-why">${g.why}</p>
    </div>
  `;

  const bubble = document.getElementById('tut-bubble');
  const arrow = document.getElementById('tut-b-arrow');
  if (!bubble || !arrow) return;

  const bw = Math.min(296, vw - 24);
  bubble.style.width = bw + 'px';
  const bh = bubble.offsetHeight || 86;

  const centerX = rect.left + rect.width / 2;
  const spaceAbove = rect.top;
  const spaceBelow = vh - rect.bottom;
  // 타깃이 화면 아래쪽이면 위쪽에, 위쪽이면 아래쪽에 배치 (항상 타깃을 절대 가리지 않음!)
  const placeAbove = spaceAbove >= bh + 22 && (spaceAbove >= spaceBelow || spaceBelow < bh + 22);
  const bLeft = Math.max(12, Math.min(vw - bw - 12, centerX - bw / 2));
  const bTop = placeAbove
    ? Math.max(12, sy - bh - 16)
    : Math.min(vh - bh - 12, sy + sh + 16);

  bubble.style.left = bLeft.toFixed(1) + 'px';
  bubble.style.top = bTop.toFixed(1) + 'px';
  bubble.classList.add(placeAbove ? 'dir-down' : 'dir-up');

  const arrowX = Math.max(18, Math.min(bw - 18, centerX - bLeft));
  arrow.style.left = arrowX.toFixed(1) + 'px';
}

export function applyTutorialSpotlight(s) {
  activeTutState = s;
  if (!boundResize) {
    boundResize = true;
    const sync = () => { if (activeTutState) positionOverlay(activeTutState); };
    window.addEventListener('resize', sync, { passive: true });
    window.addEventListener('scroll', sync, { passive: true, capture: true });
  }
  if (!s || s.modal || !getTutorialGuide(s)) {
    clearTutorialOverlay();
    return;
  }
  positionOverlay(s);
  requestAnimationFrame(() => { if (activeTutState === s) positionOverlay(s); });
  setTimeout(() => { if (activeTutState === s) positionOverlay(s); }, 220);
}

export function locateTutorialTarget(s) {
  const g = getTutorialGuide(s);
  if (!g) return false;
  const target = document.querySelector(g.selector) || (g.fallbackSelector ? document.querySelector(g.fallbackSelector) : null);
  if (!target) return false;
  target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
  setTimeout(() => positionOverlay(s), 260);
  return true;
}

export function renderQuickGuideModal(isTitle = false) {
  return `
  <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="30초 빠른 입문 가이드">
    <div class="cine-modal glass-4 quick-guide-modal">
      <div class="mg-head">
        <div>
          <span class="cm-kicker">${ico('compass', 13)} 처음 오신 군주님을 위한 쉬운 설명</span>
          <h2>딱 3가지만 아시면 됩니다!</h2>
        </div>
        <button class="btn ghost sm" data-act="close-tut-guide">${ico('close', 14)} 닫기</button>
      </div>

      <div class="qg-grid">
        <article class="qg-card">
          <div class="qg-num">01</div>
          <h3>낮 · 땅 넓히기 (전쟁)</h3>
          <p class="qg-lead">병사를 모아 옆 나라 성을 빼앗습니다.</p>
          <ol>
            <li><strong>[징병]</strong>으로 병사 수를 늘립니다.</li>
            <li><strong>붉은 화살표</strong>가 가리키는 적 성을 골라 <strong>[출정]</strong>합니다.</li>
            <li>싸울 땐 <strong>성벽부터 [공성]으로 부수고</strong>, 초록 <strong>유리▲</strong> 기술을 누릅니다.</li>
          </ol>
        </article>

        <article class="qg-card rose">
          <div class="qg-num">02</div>
          <h3>밤 · 여인과 친해지기 (19+)</h3>
          <p class="qg-lead">정복한 나라의 여인과 밤 시간을 보냅니다.</p>
          <ol>
            <li><strong>[궁정]</strong>에서 <strong>대화·선물</strong>로 호감(욕망·신뢰)을 올립니다.</li>
            <li>좋아하는 선물은 효과가 <strong>1.8배</strong>! 호감이 차면 <strong>19+ 침전</strong>이 열립니다.</li>
            <li>혼인·연인 관계로 <strong>후계자</strong>를 얻어 왕조를 잇습니다.</li>
          </ol>
        </article>

        <article class="qg-card gold">
          <div class="qg-num">03</div>
          <h3>복잡하면 · 자동 맡기기</h3>
          <p class="qg-lead">두 손 놓고 편하게 보면서 즐길 수 있어요.</p>
          <ol>
            <li>위쪽 <strong>[칙령]</strong> 버튼(<code>P</code>)을 누릅니다.</li>
            <li><strong>칙령 반자동</strong>을 켜면 내정·전투를 알아서 굴려 줍니다.</li>
            <li><strong>수도 함락·19+ 장면·위기</strong> 때만 멈춰서 직접 고르시면 됩니다!</li>
          </ol>
        </article>
      </div>

      <div class="qg-tip">
        <strong>상단 숫자 뜻</strong> ·
        <span><b>금</b>: 돈 (병사·선물)</span> ·
        <span><b>식량</b>: 밥 (출정·유지비)</span> ·
        <span><b>행동력</b>: 오늘 할 수 있는 횟수 (낮 / 밤)</span>
      </div>

      <div class="qg-actions">
        ${isTitle
          ? `<button class="btn gold lg pulse-btn" data-act="start-tut-walk">${ico('battle', 15)} 화살표 따라 해보기 (보상 금+400·군량+400)</button>
             <button class="btn ghost lg" data-act="close-tut-guide">타이틀로 돌아가기</button>`
          : `<button class="btn gold lg" data-act="restart-tut">${ico('compass', 15)} 화살표 안내 처음부터 다시 보기</button>
             <button class="btn ghost lg" data-act="close-tut-guide">계속 플레이하기</button>`}
      </div>
    </div>
  </div>`;
}
