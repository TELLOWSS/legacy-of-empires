// 제국의 혈통 V2.5 — 3번 핵심 화면: 후궁 · 밀회 (라이브 감정 조명 · 인물별 파티클 · 3D 패럴랙스 · 반응형 시네마틱 진입)
import { NATIONS } from '../data/world.js';
import { HEROINES } from '../data/heroines.js';
import { esc } from '../engine/state.js';
import { canEnterNightChamber } from '../engine/relationship.js';

const MOTIF_FX = {
  0: 'fx-dust',     // 서연: 서고 금빛 먼지
  1: 'fx-embers',   // 아르나: 모닥불 불티
  2: 'fx-sparks',   // 연화: 전장의 붉은 불꽃
  3: 'fx-rain',     // 소란: 빗소리 누각
  4: 'fx-petals',   // 아야메: 동백·자줏빛 꽃잎
  5: 'fx-incense',  // 샤리아: 향로 연기
};

function getMoodInfo(sel) {
  if (sel.estranged) return { cls: 'mood-cold', label: '얼어붙은 침묵' };
  if (sel.jealousy >= 55) return { cls: 'mood-jealous', label: '칼날 같은 질투' };
  if (sel.desire >= 72) return { cls: 'mood-burning', label: '타오르는 욕망' };
  if (sel.guard >= 60) return { cls: 'mood-cold', label: '차가운 경계' };
  if (sel.desire >= 52) return { cls: 'mood-warm', label: '흔들리는 숨결' };
  if (sel.married || sel.lover) return { cls: 'mood-bonded', label: '깊어진 인연' };
  return { cls: 'mood-neutral', label: '탐색과 긴장' };
}

export function renderCourtView(s, ui, ASSETS) {
  const sel = s.heroines[s.selectedHeroine] || s.heroines[s.playerNation];
  const tpl = HEROINES[sel.id];
  const n = NATIONS[sel.origin];
  const portrait = ASSETS.heroines[sel.id];
  const nightReady = canEnterNightChamber(sel);
  const canMarry = sel.open && !sel.estranged && !sel.married && sel.desire >= 75 && sel.trust >= 70;
  const canChild = sel.open && !sel.estranged && (sel.married || sel.lover) && !sel.hasChildWithEra;
  const mood = getMoodInfo(sel);
  const fxClass = MOTIF_FX[sel.id] || 'fx-dust';

  const statusTag = sel.estranged ? '유폐됨'
    : sel.married ? '정실 배우자'
    : sel.lover ? '금지된 연인'
    : sel.capturedFrom && sel.pactStep < 3 ? '전후 회담'
    : sel.open ? '교류 가능'
    : '잠김';

  const currentQuote = sel.estranged
    ? '차가운 철창 너머로 그녀는 끝내 시선을 돌리지 않았다.'
    : !sel.open
      ? `${n.name}의 거점을 함락하거나 외교 관계를 60 이상으로 높이면 ${sel.name}와 마주할 수 있습니다.`
      : sel.sceneNote
        ? sel.sceneNote
        : sel.jealousy >= 55
          ? tpl.jealousyLine
          : sel.capturedFrom
            ? tpl.firstCaptured
            : sel.origin === s.playerNation
              ? tpl.firstHome
              : tpl.firstDiplomatic;

  return `
    <div class="heroine-strip">
      ${s.heroines.map((h) => {
        const tag = h.estranged ? '유폐' : h.married ? '정실' : h.lover ? '연인' : h.open ? `${NATIONS[h.origin].name}` : '잠김';
        const alertDot = h.jealousy >= 55 ? ' ⚠' : '';
        const hotDot = !alertDot && h.open && canEnterNightChamber(h) ? ' 🔥' : '';
        return `<button class="h-chip ${h.id === sel.id ? 'active' : ''} ${h.open ? '' : 'locked'}" data-action="select-heroine" data-id="${h.id}">
          <div class="h-chip-thumb" style="background-image:url('${ASSETS.heroines[h.id]}')"></div>
          <div>
            <b>${esc(h.name)}${alertDot}${hotDot}</b>
            <small>${esc(tag)} · ${Math.floor(h.age)}세</small>
          </div>
        </button>`;
      }).join('')}
    </div>

    <div class="court-stage ${mood.cls}" style="--accent:${tpl.accent};">
      <div class="fx-layer ${fxClass}" aria-hidden="true"></div>

      <div class="court-portrait-wrap parallax-card ${sel.era > 1 ? 'era-tinted' : ''} ${mood.cls}" data-era="${sel.era}">
        <img class="court-portrait" src="${portrait}" alt="${esc(sel.name)} 초상화" />
        <div class="mood-aura" aria-hidden="true"></div>
        <div class="mood-pill">${esc(mood.label)}</div>
        <div class="court-portrait-caption">
          <b>${esc(sel.name)}</b>
          <span>${esc(n.name)} · ${Math.floor(sel.age)}세 · ${esc(statusTag)}</span>
        </div>
      </div>

      <div class="court-body">
        <div>
          <div class="eyebrow" style="color:${tpl.accent};">${esc(sel.title)} &nbsp;·&nbsp; ${esc(tpl.archetype)}</div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:4px;flex-wrap:wrap;">
            <span class="muted" style="font-size:12px;">제${sel.era}대 인연 · 밤의 행동력 <b style="color:#ff9f94;">${s.nightAP} / 1</b> · 궁정 소문 <b class="danger-text">${s.scandalHeat}/100</b></span>
            <span class="motif-chip">${esc(tpl.motif)}</span>
          </div>
        </div>

        <blockquote class="court-quote anim-quote">${esc(currentQuote)}</blockquote>

        <div class="meter-grid">
          <div class="meter-box desire"><div><span>욕망</span><b>${sel.desire}</b></div><progress max="100" value="${sel.desire}"></progress></div>
          <div class="meter-box trust"><div><span>신뢰</span><b>${sel.trust}</b></div><progress max="100" value="${sel.trust}"></progress></div>
          <div class="meter-box guard"><div><span>경계</span><b>${sel.guard}</b></div><progress max="100" value="${sel.guard}"></progress></div>
          <div class="meter-box jealousy"><div><span>질투</span><b>${sel.jealousy}</b></div><progress max="100" value="${sel.jealousy}"></progress></div>
        </div>

        ${!sel.open || sel.estranged ? `
          <div class="side-card" style="margin:0;">
            <p class="muted" style="margin:0 0 10px;font-size:13px;">
              ${sel.estranged ? '유폐된 인물입니다. 다음 세대 계승 시 새 가문의 인물로 다시 등장합니다.' : `${n.name}의 성을 정복하거나, 지도 화면에서 사절을 보내 관계 60을 달성하세요. (현재 ${s.nations[sel.origin].relation}/60)`}
            </p>
            ${!sel.estranged ? `<button class="btn-gold" data-action="go-tab" data-tab="map">대륙 지도에서 외교 / 출정하기</button>` : ''}
          </div>
        ` : `
          <div class="court-actions">
            <button class="btn-ghost action-rich" data-action="heroine-talk" data-id="${sel.id}" ${s.nightAP <= 0 ? 'disabled' : ''}>
              <b>🕯 사적 접견 · 밀당 장면</b>
              <small>2분기 대화 컷신 · 신뢰/욕망 선택</small>
            </button>
            <button class="btn-ghost action-rich" data-action="heroine-feast" data-id="${sel.id}" ${s.nightAP <= 0 || s.gold < 350 ? 'disabled' : ''}>
              <b>🍷 비밀 야연 · 술자리 컷신 (금 350)</b>
              <small>2분기 관능 연출 · 욕망↑↑ · 타 배우자 질투</small>
            </button>
            <button class="btn-ghost action-rich" data-action="heroine-bribe" data-id="${sel.id}" ${s.nightAP <= 0 || s.gold < 550 ? 'disabled' : ''}>
              <b>💎 황금과 붉은 밀약 (금 550)</b>
              <small>옥새 인장 컷신 · 경계 -24 · 질투 -25</small>
            </button>
            <button class="btn-crimson action-rich ${nightReady && s.nightAP > 0 && s.gold >= 180 ? 'pulse-ready' : ''}" data-action="heroine-night" data-id="${sel.id}" ${s.nightAP <= 0 || s.gold < 180 || !nightReady ? 'disabled' : ''}>
              <b>🔥 등불을 끈다 · 비밀 침전 (금 180)</b>
              <small>${sel.guard >= 62 && sel.trust < 42 ? '⚠ 경계 극심! 독잔·배신 위험' : nightReady ? '19+ 풀스크린 씬 · 욕망↑↑ 소문↑' : '욕망 52 이상 필요'}</small>
            </button>
            <button class="btn-gold action-rich" data-action="heroine-marry" data-id="${sel.id}" ${s.nightAP <= 0 || s.gold < 500 || !canMarry ? 'disabled' : ''}>
              <b>👑 정실 혼인 책봉 (금 500)</b>
              <small>${sel.married ? '이미 정실 배우자입니다' : canMarry ? '혼례 컷신 · 명성 +12 · 정실 질투 +32' : '욕망 75 · 신뢰 70 이상 필요'}</small>
            </button>
            <button class="btn-gold action-rich" data-action="heroine-child" data-id="${sel.id}" ${s.nightAP <= 0 || !canChild ? 'disabled' : ''}>
              <b>🌙 후계자 잉태 (동침)</b>
              <small>${sel.hasChildWithEra ? '이번 세대 후계자 출생 완료' : (!sel.married && !sel.lover) ? '연인 또는 정실 필요' : sel.married ? '적통 탄생 컷신' : '⚠ 비밀 사생아 컷신 (소문 +28)'}</small>
            </button>
          </div>
          <div style="font-size:12px;color:#c7b2a6;">
            모든 행동이 <b>전용 반응형 시네마틱 컷신</b>으로 재생됩니다. 소문 <b>50+</b> 또는 질투 <b>55+</b> 시 심야 치정 위기 발동!
          </div>
        `}

        <div class="court-memories">
          <div class="eyebrow" style="margin-bottom:6px;">남겨진 밀서와 기억 (${sel.memories.length})</div>
          ${sel.memories.map((m) => `<div>• ${esc(m)}</div>`).join('')}
        </div>
      </div>
    </div>
  `;
}
