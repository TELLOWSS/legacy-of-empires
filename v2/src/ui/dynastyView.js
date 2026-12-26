// 제국의 혈통 V2 — 4번 핵심 화면: 왕좌 · 혈통 · 후계자 경쟁 · 연대기
import { NATIONS } from '../data/world.js';
import { HEIR_TRAITS } from '../data/heroines.js';
import { ERA_GOALS } from '../data/events.js';
import { esc, yearSeason, getOwnedCities } from '../engine/state.js';
import { canVoluntaryAbdicate } from '../engine/dynasty.js';

export function renderDynastyView(s, ui, ASSETS) {
  const pn = NATIONS[s.playerNation];
  const owned = getOwnedCities(s, s.playerNation).length;
  const lovers = s.heroines.filter((h) => h.married || h.lover).length;

  const progress = [
    [owned, 16, `${owned} / 16 거점`],
    [s.goldenStreak, 4, `${s.goldenStreak} / 4계절 (금15k·식12k·안정85)`],
    [lovers, 4, `${lovers} / 4명 연인·정실`],
    [s.era, 3, `제${s.era}대 / 3대`],
  ];

  const ageLabel = s.ruler.age < 36 ? '청년 패자' : s.ruler.age < 52 ? '전성기 군주' : '노련한 대제';

  return `
    <div class="dyn-hero" style="background-image:url('${ASSETS.title}')">
      <div class="eyebrow">${esc(pn.name)} 제${s.era}대 ${esc(pn.rulerTitle)} · ${esc(ageLabel)}</div>
      <h2>${esc(s.ruler.name)} (${Math.floor(s.ruler.age)}세) · [${esc(s.ruler.trait)}]</h2>
      <p style="max-width:600px;font-size:14px;line-height:1.65;color:#e4d5ba;margin:0 0 14px;">
        선대가 정복한 땅과 사랑한 여인의 피는 다음 세대로 이어집니다.
        58세에 계승 위기가 찾아오며, 성년 후계자(18세+)가 있으면 스스로 왕위를 넘겨 피의 내전과 새 인연을 열 수 있습니다.
      </p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn-gold" data-action="go-tab" data-tab="court">후궁에서 후계자 얻기</button>
        <button class="btn-crimson" data-action="manual-succession" ${canVoluntaryAbdicate(s) ? '' : 'disabled'}>
          👑 자발적 양위 · 제${s.era + 1}대 개막
        </button>
      </div>
    </div>

    <div class="section-head"><h2>4대 왕조 대업</h2><span class="muted" style="font-size:12px;">하나를 달성해도 계속 정복할 수 있습니다</span></div>
    <div class="goal-grid">
      ${ERA_GOALS.map((g, i) => {
        const done = s.awards.includes(i);
        const [val, max, label] = progress[i];
        return `<div class="goal-card ${done ? 'done' : ''}">
          <b>${done ? '★ ' : ''}${esc(g.title)}</b>
          <small>${esc(g.desc)}</small>
          <div style="font-size:11px;color:var(--gold);margin-bottom:4px;">${done ? '대업 달성!' : esc(label)}</div>
          <progress value="${Math.min(max, val)}" max="${max}"></progress>
        </div>`;
      }).join('')}
    </div>

    <div class="section-head"><h2>왕실 후계자 (${s.kids.length})</h2><span class="muted" style="font-size:12px;">12세+ 지명 · 18세+ 즉위 가능 · 교육/후원 낮 AP 1</span></div>
    ${s.kids.length ? `
      <div class="heir-grid" style="margin-bottom:22px;">
        ${s.kids.map((k) => {
          const isHeir = s.heirId === k.id;
          return `<div class="heir-card ${isHeir ? 'appointed' : ''}">
            <div style="margin-bottom:6px;">
              <span class="heir-badge ${k.legitimate ? '' : 'bastard'}">${k.legitimate ? '적통' : '사생아'}</span>
              <span class="heir-badge">${esc(k.trait)}</span>
              ${isHeir ? '<span class="heir-badge" style="background:#a37d39;color:#111;">★ 지명됨</span>' : ''}
            </div>
            <h3 style="font-family:var(--serif);margin:2px 0 4px;color:#fff0d0;">${esc(k.name)} <small class="muted" style="font-size:13px;">${Math.floor(k.age)}세</small></h3>
            <div class="muted" style="font-size:12px;margin-bottom:8px;">어머니: ${esc(k.motherName)} (${NATIONS[k.motherNation].name})</div>
            <div class="kv-grid">
              <div class="kv"><span>역량</span><b>${Math.round(k.skill)}</b></div>
              <div class="kv"><span>지지 / 정통성</span><b>${k.support} / ${k.claim}</b></div>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px;">
              ${k.age < 18 ? HEIR_TRAITS.map((tr) => `<button style="font-size:11px;padding:5px 8px;" data-action="edu-heir" data-id="${k.id}" data-trait="${tr.key}" ${s.dayAP <= 0 || s.gold < 240 ? 'disabled' : ''}>${tr.key} 교육</button>`).join('') : ''}
              <button style="font-size:11px;padding:5px 8px;" class="btn-ghost" data-action="sponsor-heir" data-id="${k.id}" ${s.dayAP <= 0 || s.gold < 360 ? 'disabled' : ''}>파벌 후원 (금 360)</button>
              <button style="font-size:11px;padding:5px 8px;" class="btn-gold" data-action="appoint-heir" data-id="${k.id}" ${k.age < 12 || isHeir ? 'disabled' : ''}>후계자 지명</button>
            </div>
          </div>`;
        }).join('')}
      </div>
    ` : `<div class="side-card" style="margin-bottom:22px;"><p class="muted" style="margin:0;font-size:13px;">아직 태어난 후계자가 없습니다. <b>[후궁 · 밀회]</b>에서 연인 또는 정실과 동침해 혈통을 이으십시오.</p></div>`}

    <div class="section-head"><h2>왕조 연대기 (${s.chronicle.length})</h2></div>
    <div class="chronicle-list">
      ${s.chronicle.map((c) => `<div class="chron-item ${esc(c.kind)}"><span class="muted" style="margin-right:10px;font-size:11px;">${yearSeason(c.t)}</span>${esc(c.text)}</div>`).join('')}
    </div>
  `;
}
