// 제국의 혈통 V3.0 — 혈통 가계도(SVG) · 전리품/보물창고 · 5대 대업 · Steam 도전과제
import { RELIC_BY_ID, RARITY_META } from '../data/relics.js';
import { ERA_GOALS, STEAM_ACHIEVEMENTS } from '../data/events.js';
import { HEIR_TRAITS } from '../data/heroines.js';
import { WONDERS, computeWonderBonuses } from '../data/wonders.js';
import { esc, getOwnedCities } from '../engine/state.js';
import { getHeirloomBonus } from '../engine/relics.js';
import { ico } from './icons.js';

function renderBloodlineTree(s) {
  const hist = s.bloodlineHistory || [];
  const kids = s.kids || [];
  const nodeW = 148, gap = 36, startX = 24, topY = 26;
  const totalW = Math.max(540, startX * 2 + Math.max(hist.length, kids.length) * (nodeW + gap));
  const svgH = kids.length ? 228 : 118;

  const rulerNodes = hist.map((r, i) => {
    const x = startX + i * (nodeW + gap);
    const nextLine = i < hist.length - 1 ? `<line x1="${x + nodeW}" y1="${topY + 28}" x2="${x + nodeW + gap}" y2="${topY + 28}" stroke="#e2bd6d" stroke-width="2.5" />` : '';
    return `
      ${nextLine}
      <g transform="translate(${x},${topY})">
        <rect width="${nodeW}" height="58" rx="10" fill="rgba(20,22,28,0.92)" stroke="#e2bd6d" stroke-width="1.8"/>
        <text x="12" y="21" class="bt-era">제${r.era}대 군주 · ${esc(r.trait)}</text>
        <text x="12" y="42" class="bt-name">${esc(r.name)}</text>
      </g>`;
  }).join('');

  const curIdx = Math.max(0, hist.length - 1);
  const parentCX = startX + curIdx * (nodeW + gap) + nodeW / 2;
  const parentBY = topY + 58;

  const kidNodes = kids.map((k, i) => {
    const x = startX + i * (nodeW + gap);
    const y = 132;
    const stroke = k.legitimate ? '#e2bd6d' : '#c95c63';
    const dash = k.legitimate ? '' : 'stroke-dasharray="5 4"';
    return `
      <path d="M${parentCX},${parentBY} C${parentCX},${parentBY + 36} ${x + nodeW / 2},${y - 36} ${x + nodeW / 2},${y}" fill="none" stroke="${stroke}" stroke-width="2" ${dash}/>
      <g transform="translate(${x},${y})">
        <rect width="${nodeW}" height="68" rx="10" fill="rgba(16,18,24,0.9)" stroke="${k.appointed ? '#5ec9a7' : stroke}" stroke-width="${k.appointed ? 2.4 : 1.5}"/>
        <text x="12" y="20" class="bt-era" fill="${stroke}">${k.legitimate ? '적통' : '사생아'} · ${esc(k.trait)} · ${Math.floor(k.age)}세</text>
        <text x="12" y="40" class="bt-name">${esc(k.name)} ${k.appointed ? '★' : ''}</text>
        <text x="12" y="57" class="bt-sub">모친 ${esc(k.motherName)} · 지지 ${k.support}</text>
      </g>`;
  }).join('');

  return `<div class="tree-scroll"><svg class="bloodline-svg" viewBox="0 0 ${totalW} ${svgH}" width="${totalW}" height="${svgH}">${rulerNodes}${kidNodes}</svg></div>`;
}

export function renderDynastyView(s) {
  const hl = getHeirloomBonus(s);
  const wb = computeWonderBonuses(s);
  const adults = s.kids.filter((k) => k.age >= 18);
  const ownedCities = getOwnedCities(s, s.playerNation).length;
  const lovers = s.heroines.filter((h) => h.married || h.lover).length;

  // 창고 아이템 그룹화
  const countMap = new Map();
  for (const id of s.relics) countMap.set(id, (countMap.get(id) || 0) + 1);
  const grouped = { weapon: [], heirloom: [], tool: [], gift: [] };
  for (const [id, cnt] of countMap.entries()) {
    const r = RELIC_BY_ID[id];
    if (r && grouped[r.cat]) grouped[r.cat].push({ r, cnt });
  }

  return `
  <section class="dynasty-view">
    <div class="panel-card glass-2">
      <div class="panel-head-row">
        <div class="dyn-ruler-head">
          ${window.ASSETS?.rulers?.[s.playerNation] ? `<img class="ruler-crest-img" src="${window.ASSETS.rulers[s.playerNation]}" alt="${esc(s.ruler.name)}" loading="lazy" decoding="async" />` : ''}
          <h3>${ico('dynasty', 17)} 황실 혈통 가계도 (제${s.era}대 · ${esc(s.ruler.name)} ${Math.floor(s.ruler.age)}세)</h3>
        </div>
        <div class="ph-right">
          <span class="pill-soft">가보 정통성 +${hl.claim} / 세수 +${Math.round(hl.tax * 100)}%</span>
          <button class="btn ghost sm" data-act="fast-forward">${ico('arrow', 13)} 다음 사건까지 도약</button>
          <button class="btn crimson sm" data-act="manual-throne" ${adults.length ? '' : 'disabled'}>${ico('dynasty', 13)} 양위 · 계승 개시</button>
        </div>
      </div>
      ${renderBloodlineTree(s)}
      ${s.kids.length ? `
        <div class="kids-grid">
          ${s.kids.map((k) => `
            <div class="kid-card glass-3 ${k.appointed ? 'appointed' : ''}">
              <div class="kc-top">
                <strong>${esc(k.name)}</strong>
                <span class="pill-soft">${k.legitimate ? '적통' : '사생아'} · ${esc(k.trait)}</span>
              </div>
              <p class="muted sm">나이 ${Math.floor(k.age)}세 · 역량 ${Math.round(k.skill)} · 지지 ${k.support} · 정통 ${k.claim}</p>
              <div class="kc-btns">
                ${k.age < 18 ? HEIR_TRAITS.map((tr) => `<button class="mini-pill" data-act="educate" data-kid="${k.id}" data-trait="${tr.key}" ${s.dayAP <= 0 ? 'disabled' : ''}>${tr.key} 교육</button>`).join('') : ''}
                <button class="btn ghost sm" data-act="sponsor" data-kid="${k.id}" ${s.dayAP <= 0 ? 'disabled' : ''}>후원 (360)</button>
                <button class="btn gold sm" data-act="appoint" data-kid="${k.id}" ${k.age < 12 || k.appointed ? 'disabled' : ''}>${k.appointed ? '지명됨' : '후계자 지명'}</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `<p class="muted sm">아직 태어난 후계자가 없습니다. 궁정 탭에서 연인·정실과 [후계자 잉태]를 진행하십시오.</p>`}
    </div>

    <div class="dyn-two-col">
      <div class="panel-card glass-2">
        <h3>${ico('chest', 17)} 왕실 보물창고 (${s.collectedRelics.length}/24 도감 수집)</h3>
        <div class="vault-section">
          <h4>병기 · 명마 (전장 장착)</h4>
          <div class="vault-grid">
            ${grouped.weapon.length ? grouped.weapon.map(({ r }) => {
              const rm = RARITY_META[r.rarity]; const eq = s.equippedWeapon === r.id;
              const icoUrl = window.ASSETS?.relics?.[r.id];
              return `<div class="vault-item ${eq ? 'eq' : ''}" style="--rc:${rm.color}">
                <div class="vault-item-main">${icoUrl ? `<img class="relic-thumb" src="${icoUrl}" alt="${esc(r.name)}" />` : ''}<div><strong>${esc(r.name)}</strong><span class="muted xs">${esc(r.desc)}</span></div></div>
                <button class="btn ${eq ? 'gold' : 'ghost'} sm" data-act="equip-weapon" data-id="${r.id}">${eq ? '장착 중' : '장착'}</button>
              </div>`;
            }).join('') : `<p class="muted xs">거점을 함락해 병기를 획득하십시오.</p>`}
          </div>
        </div>
        <div class="vault-section">
          <h4>왕조 가보 (세대 영구 상속)</h4>
          <div class="vault-grid">
            ${grouped.heirloom.length ? grouped.heirloom.map(({ r }) => {
              const icoUrl = window.ASSETS?.relics?.[r.id];
              return `<div class="vault-item" style="--rc:${RARITY_META[r.rarity].color}"><div class="vault-item-main">${icoUrl ? `<img class="relic-thumb" src="${icoUrl}" alt="${esc(r.name)}" loading="lazy" decoding="async" />` : ''}<div><strong>${esc(r.name)}</strong><span class="muted xs">${esc(r.desc)}</span></div></div><span class="badge-gold">영구</span></div>`;
            }).join('') : `<p class="muted xs">가보가 없습니다.</p>`}
          </div>
        </div>
        <div class="vault-section">
          <h4>암투 비기 · 도구</h4>
          <div class="vault-grid">
            ${grouped.tool.length ? grouped.tool.map(({ r, cnt }) => {
              const icoUrl = window.ASSETS?.relics?.[r.id];
              return `<div class="vault-item" style="--rc:${RARITY_META[r.rarity].color}">
              <div class="vault-item-main">${icoUrl ? `<img class="relic-thumb" src="${icoUrl}" alt="${esc(r.name)}" loading="lazy" decoding="async" />` : ''}<div><strong>${esc(r.name)} ×${cnt}</strong><span class="muted xs">${esc(r.desc)}</span></div></div>
              ${r.id === 'tl_antidote' ? `<span class="badge-ok">자동 발동</span>` : `<button class="btn ghost sm" data-act="use-tool" data-id="${r.id}">사용</button>`}
            </div>`;
            }).join('') : `<p class="muted xs">보유한 도구가 없습니다.</p>`}
          </div>
        </div>
      </div>

      <div class="panel-card glass-2">
        <h3>${ico('trophy', 17)} 5대 대업 &amp; Steam 도전과제</h3>
        <div class="goals-list">
          ${ERA_GOALS.map((g) => {
            const done = s.awards.includes(g.id);
            const prog = g.id === 0 ? `${ownedCities}/22` : g.id === 2 ? `${lovers}/5` : g.id === 3 ? `제${s.era}대/3` : g.id === 4 ? `${s.collectedRelics.length}/10` : `${s.goldenStreak}/4`;
            return `<div class="goal-row ${done ? 'done' : ''}"><div><strong>${done ? ico('check', 13) + ' ' : ''}${esc(g.title)}</strong><span class="muted xs">${esc(g.desc)}</span></div><span class="pill-soft">${done ? '달성' : prog}</span></div>`;
          }).join('')}
        </div>
        <hr class="hairline" />
        <div class="ach-grid">
          ${STEAM_ACHIEVEMENTS.map((a) => {
            const ok = s.achievements.includes(a.id);
            return `<div class="ach-chip ${ok ? 'ok' : ''}" title="${esc(a.desc)}">${ico(ok ? 'trophy' : 'lock', 12)} <span>${esc(a.name)}</span></div>`;
          }).join('')}
        </div>
      </div>
    </div>

    <div class="panel-card glass-2">
      <div class="panel-head-row">
        <h3>${ico('trophy', 17)} 대유라시아 10대 불가사의 (${wb.owned.length}/10 지배)</h3>
        <span class="pill-soft">등용 명장 ${s.recruitedGenerals?.length || 0}명 (공격 +${(s.recruitedGenerals?.length || 0) * 4}%)</span>
      </div>
      <div class="wonders-grid">
        ${WONDERS.map((w) => {
          const owned = s.cities[w.cityId]?.owner === s.playerNation;
          const lv = s.wonderLevels?.[w.cityId] || 1;
          const cost = 2400 * (lv + 1);
          return `<div class="wonder-card ${owned ? 'owned' : ''}">
            <strong>${owned ? ico('check', 12) + ' ' : ''}${esc(w.name)}${owned ? ` <small>Lv.${lv}/3</small>` : ''}</strong>
            <span class="muted xs">${esc(w.desc)}</span>
            ${owned && lv < 3 ? `<button class="mini-pill" data-act="upgrade-wonder" data-id="${w.cityId}" ${s.dayAP <= 0 || s.gold < cost ? 'disabled' : ''}>증축 Lv.${lv + 1} (${cost.toLocaleString()}금)</button>` : ''}
          </div>`;
        }).join('')}
      </div>
      ${s.recruitedGenerals?.length ? `<p class="sm">포로 등용 명장단: <b>${s.recruitedGenerals.map(esc).join(', ')}</b></p>` : ''}
    </div>

    <div class="panel-card glass-2">
      <h3>${ico('battle', 16)} ${esc(t('rivalsHead'))}</h3>
      ${(() => {
        const rivals = Object.entries(s.generalEncounters || {}).sort((a, b) => (b[1].count || 0) - (a[1].count || 0));
        const vows = (s.promises || []).filter((p) => p.era === s.era);
        const stLbl = { offered: '대기', refused: '거절', active: '진행', fulfilled: '이행', broken: '결렬', expired: '만료' };
        return `
          <div class="dyn-two-col">
            <div>
              ${rivals.length ? `<div class="past-era-box">${rivals.map(([name, info]) => {
                const isRival = (info.count || 0) >= 2;
                const tag = (s.recruitedGenerals || []).includes(name) ? '등용' : (s.executedGenerals || []).includes(name) ? '처형' : `${info.count}회 교전`;
                return `<span class="${isRival ? 'badge-warn' : 'pill-soft'}">${esc(name)}${isRival ? ` · ${esc(t('rivalBadge'))}` : ''} (${esc(tag)})</span>`;
              }).join('')}</div>` : `<p class="muted xs">${esc(t('noRivals'))}</p>`}
            </div>
            <div>
              ${vows.length ? `<ul class="chronicle-list">${vows.map((p) => `<li><span class="ch-tag">${esc(stLbl[p.status] || p.status)}</span> <strong>${esc(p.title)}</strong> — ${esc(p.note || '')}</li>`).join('')}</ul>` : `<p class="muted xs">${esc(t('noPromises'))}</p>`}
            </div>
          </div>`;
      })()}
    </div>

    <div class="panel-card glass-2">
      <h3>${ico('scroll', 16)} 제국 실록 (연대기)${(s.pastEraRecords || []).length ? ` · 선대 기록 ${s.pastEraRecords.length}대` : ''}</h3>
      ${(s.pastEraRecords || []).length ? `<div class="past-era-box">${s.pastEraRecords.map((pe) => `<span class="pill-soft">제${pe.era}대 ${esc(pe.ruler)}: ${esc(pe.spouses.join(', ') || '기록 없음')}</span>`).join('')}</div>` : ''}
      <ul class="chronicle-list">
        ${s.chronicle.slice(0, 14).map((c) => `<li><span class="ch-tag">${esc(c.kind)}</span> ${esc(c.text)}</li>`).join('')}
      </ul>
    </div>
  </section>`;
}
