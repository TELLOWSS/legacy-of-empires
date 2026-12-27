// 제국의 혈통 V3.0 — 풀블리드 VN 궁정 · 4축 SVG 긴장도 다이아몬드 · 선물 서랍 · 19+ 밀회
import { HEROINES } from '../data/heroines.js';
import { NATIONS } from '../data/world.js';
import { RELIC_BY_ID, RARITY_META } from '../data/relics.js';
import { esc } from '../engine/state.js';
import { canEnterNightChamber } from '../engine/relationship.js';
import { getActivePromiseSummary, getPendingHeroinePromise, HEROINE_PROMISE_SPECS } from '../engine/promises.js';
import { t, nationLabel, heroineLabel } from '../data/i18n.js';
import { ico } from './icons.js';

function renderTensionDiamond(h, accent) {
  // 4축: 상=욕망, 우=신뢰, 하=경계, 좌=질투 (SVG 정밀 좌표, 라벨 잘림 방지 여유폭)
  const cx = 106, cy = 74, R = 44;
  const pt = (ang, val) => {
    const r = Math.max(8, (val / 100) * R);
    return `${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r).toFixed(1)}`;
  };
  const poly = [
    pt(-Math.PI / 2, h.desire),
    pt(0, h.trust),
    pt(Math.PI / 2, h.guard),
    pt(Math.PI, h.jealousy),
  ].join(' ');
  const outer = `${cx},${cy - R} ${cx + R},${cy} ${cx},${cy + R} ${cx - R},${cy}`;
  const mid = `${cx},${cy - R / 2} ${cx + R / 2},${cy} ${cx},${cy + R / 2} ${cx - R / 2},${cy}`;
  return `
    <svg class="tension-diamond" viewBox="0 0 212 152" width="206" height="148" aria-label="관계 긴장도 4축">
      <polygon points="${outer}" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>
      <polygon points="${mid}" fill="none" stroke="rgba(255,255,255,0.09)" stroke-dasharray="3 3"/>
      <line x1="${cx}" y1="${cy - R}" x2="${cx}" y2="${cy + R}" stroke="rgba(255,255,255,0.1)"/>
      <line x1="${cx - R}" y1="${cy}" x2="${cx + R}" y2="${cy}" stroke="rgba(255,255,255,0.1)"/>
      <polygon points="${poly}" fill="${accent}" fill-opacity="0.34" stroke="${accent}" stroke-width="2"/>
      <text x="${cx}" y="${cy - R - 8}" text-anchor="middle" class="td-lbl">${esc(t('axisDesire'))} ${h.desire}</text>
      <text x="${cx + R + 8}" y="${cy + 4}" text-anchor="start" class="td-lbl">${esc(t('axisTrust'))} ${h.trust}</text>
      <text x="${cx}" y="${cy + R + 16}" text-anchor="middle" class="td-lbl">${esc(t('axisGuard'))} ${h.guard}</text>
      <text x="${cx - R - 8}" y="${cy + 4}" text-anchor="end" class="td-lbl">${esc(t('axisJealousy'))} ${h.jealousy}</text>
    </svg>`;
}

export function renderCourtView(s) {
  const h = s.heroines[s.selectedHeroine] || s.heroines[s.playerNation];
  const tpl = HEROINES[h.id];
  const nation = NATIONS[tpl.nation];
  const nightReady = canEnterNightChamber(h);
  const canMarry = h.open && !h.estranged && !h.married && h.desire >= 75 && h.trust >= 70;
  const canConceive = h.open && !h.estranged && (h.married || h.lover) && !h.hasChildWithEra;
  const hasCgReplay = s.gallery.nightCgs.includes(h.id);
  const isDanger = h.guard >= 62 && h.trust < 42;
  const curAct = h.act || 1;
  const nextAct = curAct + 1;
  const arcReady = h.open && !h.estranged && !h.arcDone && ((nextAct === 2 && h.desire >= 48 && h.trust >= 42) || (nextAct === 3 && h.desire >= 72 && h.trust >= 64));

  // 보유 선물 집계
  const giftCounts = new Map();
  for (const id of s.relics) {
    const r = RELIC_BY_ID[id];
    if (r?.cat === 'gift') giftCounts.set(id, (giftCounts.get(id) || 0) + 1);
  }
  const ownedGifts = [...giftCounts.entries()].map(([id, cnt]) => ({ relic: RELIC_BY_ID[id], cnt }));

  const auraClass = h.jealousy >= 50 ? 'aura-jealous' : h.desire >= 70 ? 'aura-desire' : '';
  const promSum = getActivePromiseSummary(s);
  const yeonProm = (h.id === 2 || h.id === 0)
    ? (s.promises || []).find((p) => p.kind === 'yeona_pow' && p.era === s.era && (p.status === 'offered' || p.status === 'refused'))
    : null;
  const hProm = !yeonProm ? getPendingHeroinePromise(s, h.id) : null;
  const hPromSpec = hProm ? HEROINE_PROMISE_SPECS[h.id] : null;

  return `
  <section class="court-view ${auraClass}" style="--h-accent:${tpl.accent}">
    <div class="court-bg ken-burns-slow" style="background-image:url('${window.ASSETS?.cgs?.[h.id] || window.ASSETS?.bg?.night || ''}')"></div>
    <div class="court-ambient"></div>

    <aside class="court-roster glass-3">
      <div class="roster-head">
        <span>${esc(t('rosterHead'))}</span>
        <span class="muted xs">밤 AP ${s.nightAP}</span>
      </div>
      <div class="roster-strip">
        ${s.heroines.map((item) => {
          const t = HEROINES[item.id];
          const n = NATIONS[t.nation];
          const st = item.estranged ? '단절' : item.married ? '정실' : item.lover ? '연인' : item.open ? '교류' : '봉인';
          return `
            <button class="roster-card ${item.id === h.id ? 'on' : ''} ${item.open ? '' : 'locked'}" data-act="select-heroine" data-id="${item.id}">
              <img src="${window.ASSETS?.heroines?.[item.id] || ''}" alt="${esc(item.name)}" decoding="async" />
              <div class="rc-info">
                <strong>${esc(item.name)}</strong>
                <span>${esc(n.name)} · ${st}</span>
              </div>
              ${item.jealousy >= 50 ? `<span class="jeal-dot" title="질투 위험"></span>` : ''}
            </button>`;
        }).join('')}
      </div>
    </aside>

    <div class="court-stage">
      <div class="portrait-col">
        <div class="portrait-wrap" id="court-portrait">
          <img src="${window.ASSETS?.heroines?.[h.id] || ''}" alt="${esc(h.name)}" decoding="async" />
          <div class="portrait-glow"></div>
          <span class="motif-chip">${esc(tpl.motif)}</span>
          ${!h.open ? `<div class="portrait-lock glass-4">${ico('lock', 26)}<strong>아직 만나지 못한 인연</strong><span>${esc(nation.name)} 거점 정복 또는 외교 60+ 달성 시 개방</span></div>` : ''}
        </div>
      </div>

      <div class="court-panel glass-3">
        <div class="cp-head">
          <div>
            <span class="cp-origin" style="color:${nation.color}">${esc(nation.name)} · ${esc(tpl.archetype)}</span>
            <h2>${esc(h.name)} <small>${Math.floor(h.age)}세 · ${esc(h.title)}</small></h2>
          </div>
          <div class="cp-badges">
            <span class="arc-badge">${h.arcDone ? '전막 완결' : `서사 제${curAct}/3막`}</span>
            ${h.married ? `<span class="badge-gold">정실 왕후</span>` : h.lover ? `<span class="badge-rose">금지된 연인</span>` : ''}
            ${h.capturedFrom ? `<span class="badge-soft">포로 밀약</span>` : ''}
            ${isDanger && h.open ? `<span class="badge-warn">${ico('skull', 12)} 독잔 경계!</span>` : ''}
          </div>
        </div>

        <div class="cp-top-grid">
          <div class="diamond-box glass-2">${renderTensionDiamond(h, tpl.accent)}</div>
          <div class="cp-quote-box">
            <p class="cp-quote">${esc((h.sceneNote || (h.capturedFrom ? tpl.firstCaptured : h.open ? tpl.firstHome : tpl.firstDiplomatic)))}</p>
            <div class="cp-meta-line">
              <span>궁정 소문 <b>${s.scandalHeat}%</b></span>
              <span>밀회 횟수 <b>${h.intimacyCount}회</b></span>
              <span>최애 보물 <b>${esc((RELIC_BY_ID[tpl.favGift] || {}).name || '—')}</b></span>
            </div>
            <div class="milestone-strip">
              <div class="ms-item ${h.desire >= 52 ? 'ok' : ''}">
                <strong>침전 19+ (${Math.min(52, h.desire)}/52)</strong>
                <div class="ms-bar"><div style="width:${Math.min(100, Math.round(h.desire / 52 * 100))}%"></div></div>
              </div>
              <div class="ms-item ${h.desire >= 75 && h.trust >= 70 ? 'ok' : ''}">
                <strong>정실 (${h.desire}/75 · ${h.trust}/70)</strong>
                <div class="ms-bar"><div style="width:${Math.min(100, Math.round(((Math.min(75, h.desire) / 75) + (Math.min(70, h.trust) / 70)) * 50))}%"></div></div>
              </div>
              <div class="ms-item ${h.arcDone || arcReady ? 'ok' : ''}">
                <strong>${h.arcDone ? '전막 완결' : `제${nextAct}막 (${nextAct === 2 ? '48/42' : '72/64'})`}</strong>
                <div class="ms-bar"><div style="width:${h.arcDone ? 100 : Math.min(100, Math.round(((Math.min(nextAct === 2 ? 48 : 72, h.desire) / (nextAct === 2 ? 48 : 72)) + (Math.min(nextAct === 2 ? 42 : 64, h.trust) / (nextAct === 2 ? 42 : 64))) * 50))}%"></div></div>
              </div>
            </div>
            <div class="cp-arc-row">
              ${!h.arcDone ? `<button class="btn ${arcReady ? 'gold pulse-btn' : 'ghost'} sm" data-act="start-arc" data-id="${h.id}" ${!arcReady || s.nightAP <= 0 ? 'disabled' : ''}>${ico('scroll', 13)} 제${nextAct}막 서사 ${arcReady ? '진행!' : (nextAct === 2 ? '(욕48·신42)' : '(욕72·신64)')}</button>` : `<span class="badge-ok">운명 서사 완결</span>`}
              ${hasCgReplay ? `<button class="btn ghost sm" data-act="replay-cg" data-id="${h.id}">${ico('night', 13)} 19+ 침전 CG 다시 보기</button>` : ''}
              <button class="btn ghost sm" data-act="grand-banquet" ${s.dayAP <= 0 || s.gold < 1800 ? 'disabled' : ''}>${ico('flame', 13)} 황실 대연회 (1,800금)</button>
              <button class="btn gold sm" data-act="next-season">${ico('day', 13)} 다음 계절 (낮${s.dayAP}·밤${s.nightAP})</button>
            </div>
            ${promSum ? `<div class="promise-inline">${esc(promSum)}</div>` : ''}
            ${yeonProm ? `
              <div class="promise-inline">
                <strong>${esc(yeonProm.title)}</strong>
                <p class="xs muted">${esc(yeonProm.note)}</p>
                <div class="pi-btns">
                  <button class="mini-pill" data-act="prom-act" data-path="return_pows" ${s.dayAP <= 0 ? 'disabled' : ''}>병사 송환(낮1 · 상경 시 성벽−25)</button>
                  <button class="mini-pill" data-act="prom-act" data-path="give_to_seoyeon" ${s.dayAP <= 0 ? 'disabled' : ''}>서연에게 전달(낮1 · 반격 취소)</button>
                  <button class="mini-pill" data-act="prom-act" data-path="march_zhongdu">곧장 중도 진군</button>
                </div>
              </div>
            ` : (hProm && hPromSpec ? `
              <div class="promise-inline">
                <strong>${esc(t('promiseTitle'))}: ${esc(hPromSpec.title)}</strong>
                <p class="xs muted">${esc(hPromSpec.note)}</p>
                <div class="pi-btns">
                  ${hPromSpec.paths.map((opt) => `<button class="mini-pill" data-act="prom-h-act" data-hid="${h.id}" data-path="${opt.key}" ${opt.ap && s.dayAP < opt.ap ? 'disabled' : ''} title="${esc(opt.desc)}">${esc(opt.label)}</button>`).join('')}
                </div>
              </div>
            ` : '')}
          </div>
        </div>

        <div class="court-actions">
          <button class="btn ghost" data-act="talk" data-id="${h.id}" ${!h.open || h.estranged || s.nightAP <= 0 ? 'disabled' : ''}>${ico('court', 15)} ${esc(t('talk'))}</button>
          <button class="btn ghost" data-act="feast" data-id="${h.id}" ${!h.open || h.estranged || s.nightAP <= 0 ? 'disabled' : ''}>${ico('flame', 15)} ${esc(t('feast'))} (350)</button>
          <button class="btn ghost" data-act="bribe" data-id="${h.id}" ${!h.open || h.estranged || s.nightAP <= 0 ? 'disabled' : ''}>${ico('gold', 15)} ${esc(t('bribe'))} (550)</button>
          <button class="btn crimson ${nightReady ? 'pulse-btn' : ''}" data-act="night" data-id="${h.id}" ${!nightReady || s.nightAP <= 0 ? 'disabled' : ''}>${ico('night', 15)} ${esc(t('night'))} ${nightReady ? '(180)' : '(52+)'}</button>
          <button class="btn gold" data-act="marry" data-id="${h.id}" ${!canMarry || s.nightAP <= 0 ? 'disabled' : ''}>${ico('dynasty', 15)} ${h.married ? '정실 책봉됨' : `${esc(t('marry'))} (500)`}</button>
          <button class="btn ghost" data-act="conceive" data-id="${h.id}" ${!canConceive || s.nightAP <= 0 ? 'disabled' : ''}>${ico('star', 15)} ${h.hasChildWithEra ? '잉태 완료' : esc(t('conceive'))}</button>
        </div>

        <div class="gift-drawer glass-2">
          <div class="gd-head"><strong>${ico('gift', 14)} ${esc(t('giftHead'))}</strong><span class="muted xs">최애 선물 전달 시 욕망·신뢰 1.8배 상승!</span></div>
          ${ownedGifts.length ? `
            <div class="gift-list">
              ${ownedGifts.map(({ relic, cnt }) => {
                const fav = relic.favFor === h.id;
                const rm = RARITY_META[relic.rarity];
                const gIco = window.ASSETS?.relics?.[relic.id];
                return `<button class="gift-chip ${fav ? 'fav' : ''}" style="--rc:${rm.color}" data-act="gift" data-hid="${h.id}" data-rid="${relic.id}" ${!h.open || h.estranged ? 'disabled' : ''}>
                  ${gIco ? `<img class="wp-mini-ico" src="${gIco}" alt="${esc(relic.name)}" loading="lazy" decoding="async" />` : ''}
                  <span>${esc(relic.name)} ×${cnt}</span>
                  ${fav ? `<b class="fav-tag">취향 저격!</b>` : `<small>${rm.label}</small>`}
                </button>`;
              }).join('')}
            </div>
          ` : `<p class="muted xs">보유 중인 선물이 없습니다. 적 거점을 함락하면 전리품 보물 상자가 열립니다!</p>`}
        </div>

        <div class="memories-box">
          <h4>${ico('scroll', 14)} ${esc(t('memHead'))}</h4>
          <ul>
            ${h.memories.slice(0, 4).map((m) => `<li>${esc(m)}</li>`).join('')}
          </ul>
        </div>
      </div>
    </div>
  </section>`;
}
