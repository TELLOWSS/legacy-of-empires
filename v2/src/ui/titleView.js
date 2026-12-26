// 제국의 혈통 V2 — 타이틀 및 6대 동등 주인공 세력 선택 화면
import { NATIONS } from '../data/world.js';
import { HEROINES } from '../data/heroines.js';
import { DIFFICULTIES } from '../data/events.js';
import { esc, listSaves } from '../engine/state.js';

export function renderTitleView(ui, ASSETS) {
  const n = NATIONS[ui.pickNation] || NATIONS[0];
  const h = HEROINES[ui.pickNation] || HEROINES[0];
  const saves = listSaves().filter((x) => !x.empty);

  return `
    <div class="title-wrap">
      <header class="title-hero" style="background-image:url('${ASSETS.title}')">
        <div class="fx-layer fx-embers" aria-hidden="true"></div>
        <div class="title-copy">
          <div class="title-badges">
            <span class="badge-19">19+ 성인 대하 전략</span>
            <span class="badge-clean">V2 전면 리빌딩 · 클린 원화</span>
          </div>
          <div class="eyebrow">LEGACY OF EMPIRES : THRONE &amp; DESIRE</div>
          <h1>제국의 혈통</h1>
          <p>낮에는 칼을 들어 성문을 부수고, 밤에는 등불을 끄고 적국의 여인과 권력을 거래하라.<br/>선택하는 세력이 곧 천하의 주인이 된다.</p>
          <div class="title-actions">
            <button class="btn-gold" data-action="scroll-select">새 왕조 개막 ↓</button>
            ${saves.length ? `<button class="btn-crimson" data-action="load-slot" data-key="${saves[0].key}">이어하기 (${esc(saves[0].nation)} · ${esc(saves[0].when)})</button>` : ''}
          </div>
        </div>
      </header>

      <section id="select-nation" class="select-section">
        <div class="section-head">
          <h2>01 · 주세력 선택 (6개국 동등 주인공)</h2>
          <span class="muted" style="font-size:13px;">어느 나라를 택해도 1184년 패권의 중심에서 시작합니다</span>
        </div>

        <div class="nation-grid">
          ${NATIONS.map((nat, i) => `
            <button class="nation-card ${i === ui.pickNation ? 'selected' : ''}" data-action="pick-nation" data-id="${i}">
              <div class="nation-card-img" style="background-image:url('${ASSETS.heroines[i]}')">
                <div class="nation-card-seal" style="color:${nat.color}">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${nat.sealPath}"/></svg>
                </div>
              </div>
              <div class="nation-card-body">
                <b>${esc(nat.name)}</b>
                <small style="color:${nat.color}">${esc(nat.doctrine)}</small>
                <small>인연: ${esc(HEROINES[i].name)} (${HEROINES[i].age}세)</small>
              </div>
            </button>
          `).join('')}
        </div>

        <div class="start-preview">
          <div class="preview-hero">
            <div class="preview-portrait" style="background-image:url('${ASSETS.heroines[n.id]}')"></div>
            <div>
              <div class="eyebrow" style="color:${n.color}">${esc(n.name)} · ${esc(n.rulerTitle)} 루트</div>
              <h3>${esc(n.fantasy)}</h3>
              <p>${esc(n.prologue)}</p>
              <div class="preview-stat-row">
                <span>특화: ${esc(n.bonusCmd)} +${Math.round((n.bonusMult - 1) * 100)}%</span>
                <span>초기 병력 ${n.startTroops.toLocaleString()}</span>
                <span>국고 ${n.startGold.toLocaleString()}</span>
                <span>대표 인연: ${esc(h.name)}</span>
              </div>
            </div>
          </div>

          <div class="start-controls">
            <div>
              <div class="eyebrow" style="margin-bottom:8px;">02 · 난이도</div>
              <div class="diff-grid">
                ${DIFFICULTIES.map((d) => `
                  <button class="diff-btn ${ui.pickDiff === d.id ? 'selected' : ''}" data-action="pick-diff" data-id="${d.id}">
                    <b>${esc(d.name)}</b>
                    <small>${esc(d.desc)}</small>
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="ruler-input-row">
              <label for="ruler-name-input">군주 이름</label>
              <input id="ruler-name-input" type="text" maxlength="14" value="${esc(ui.rulerName || n.defaultRuler)}" placeholder="${esc(n.defaultRuler)}" />
            </div>

            <button class="btn-gold" style="padding:14px;font-size:16px;" data-action="start-game">
              ${esc(n.name)} 왕조로 천하를 열다
            </button>
          </div>
        </div>

        ${saves.length ? `
          <div class="save-drawer">
            <span class="eyebrow">저장된 왕조:</span>
            ${saves.map((sv) => `<button class="save-pill" data-action="load-slot" data-key="${sv.key}">${esc(sv.label)} · ${esc(sv.nation)} 제${sv.era}대 (${esc(sv.when)})</button>`).join('')}
          </div>
        ` : ''}
      </section>
    </div>
  `;
}
