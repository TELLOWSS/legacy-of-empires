// 제국의 혈통 V3.0 — Canvas-First 줌·팬 대유라시아 전략 지도 (40거점 · 3단계 안개 · 출정 화살표)
import { NATIONS, CITIES, ROADS, MAP_W, MAP_H, TERRAIN_MOD } from '../data/world.js';
import { WONDER_BY_CITY } from '../data/wonders.js';
import { HEROINES } from '../data/heroines.js';
import { esc, getAttackableTargets, getOwnedCities } from '../engine/state.js';
import { canStartBattle } from '../engine/combat.js';
import { getExpectedRecruit } from '../engine/economy.js';
import { getActivePromiseSummary, getPendingHeroinePromise, HEROINE_PROMISE_SPECS } from '../engine/promises.js';
import { t, nationLabel } from '../data/i18n.js';
import { ico } from './icons.js';

export function renderMapView(s, vt = { zoom: 1, panX: 0, panY: 0 }, mobileInsOpen = false) {
  const pn = NATIONS[s.playerNation];
  const pnState = s.nations[s.playerNation];
  const sel = s.cities[s.selectedCity] || s.cities[0];
  const selOwner = NATIONS[sel.owner];
  const selOwnerState = s.nations[sel.owner];
  const isMine = sel.owner === s.playerNation;
  const westOpen = s.revealedRegions.includes('west');
  const targets = getAttackableTargets(s, s.playerNation);
  const targetMap = new Map(targets.map((x) => [x.city.id, x]));
  const canAtk = !isMine && targetMap.has(sel.id);
  const atkChk = canAtk ? canStartBattle(s, sel.id) : { ok: false, msg: '' };
  const ownedCount = getOwnedCities(s, s.playerNation).length;
  const expRec = getExpectedRecruit(s);
  const promSum = getActivePromiseSummary(s);
  const activeYeonProm = (s.promises || []).find((p) => p.kind === 'yeona_pow' && p.era === s.era && (p.status === 'offered' || p.status === 'refused'));
  const cityHProm = !activeYeonProm ? getPendingHeroinePromise(s, sel.origin) : null;
  const cityHPromSpec = cityHProm ? HEROINE_PROMISE_SPECS[sel.origin] : null;

  // 매끈한 앤틱 골드 교역로(점선 완전 폐기!) + 인접 출정 대상은 곡선 리본 화살표로 시각화!
  const roadSvg = ROADS.map(([a, b, kind]) => {
    const ca = CITIES[a], cb = CITIES[b];
    const hidden = !westOpen && (ca.region === 'west' && cb.region === 'west');
    if (hidden) return '';
    const isSea = kind === 'sea';
    return `<line x1="${ca.x}" y1="${ca.y}" x2="${cb.x}" y2="${cb.y}" class="map-road-shadow" />
      <line x1="${ca.x}" y1="${ca.y}" x2="${cb.x}" y2="${cb.y}" class="map-road ${isSea ? 'sea-route' : 'land-route'}" />`;
  }).join('');

  // 출정 가능 곡선 진군 화살표 (실선 리본 + 빛나는 화살촉 + 흐르는 전진 글로우!)
  const marchArrowSvg = targets.map(({ city, fromId }) => {
    if (!westOpen && city.region === 'west') return '';
    const fa = CITIES[fromId], tb = CITIES[city.id];
    const mx = (fa.x + tb.x) / 2, my = (fa.y + tb.y) / 2;
    const dx = tb.x - fa.x, dy = tb.y - fa.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    // 살짝 휘어진 우아한 곡선 (목표 원 바깥에서 화살촉 정지!)
    const pad = city.capital ? 19 : 15;
    const endX = tb.x - (dx / len) * pad, endY = tb.y - (dy / len) * pad;
    const startX = fa.x + (dx / len) * 14, startY = fa.y + (dy / len) * 14;
    const nx = -dy / len, ny = dx / len;
    const curve = Math.min(20, len * 0.14);
    const cx = mx + nx * curve, cy = my + ny * curve;
    const isSelTgt = city.id === sel.id;
    return `<path d="M${startX.toFixed(1)},${startY.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${endX.toFixed(1)},${endY.toFixed(1)}"
      class="march-ribbon ${isSelTgt ? 'active' : ''}" marker-end="url(#${isSelTgt ? 'marchHeadGold' : 'marchHeadRed'})" />`;
  }).join('');

  const haloSvg = s.cities.map((c) => {
    if (!westOpen && c.region === 'west') return '';
    const pos = CITIES[c.id];
    const owner = NATIONS[c.owner];
    return `<circle cx="${pos.x}" cy="${pos.y}" r="${c.capital ? 42 : 30}" fill="${owner.color}" fill-opacity="0.18" class="map-halo" />`;
  }).join('');

  const nodeSvg = s.cities.map((c) => {
    if (!westOpen && c.region === 'west') return '';
    const pos = CITIES[c.id];
    const owner = NATIONS[c.owner];
    const isSel = c.id === sel.id;
    const isAtk = targetMap.has(c.id);
    const r = c.capital ? 12.5 : 9;
    const lblW = Math.max(46, c.name.length * 11 + 14);
    return `
      <g class="map-node ${isSel ? 'sel' : ''} ${isAtk ? 'atk' : ''} ${c.owner === s.playerNation ? 'mine' : ''}"
         transform="translate(${pos.x},${pos.y})" data-act="select-city" data-id="${c.id}"
         data-tip="${esc(c.name)}|${esc(owner.name)}|${esc(c.terrain)}|성벽 ${c.wall}/${c.maxWall}|인구 ${(c.pop / 1000).toFixed(0)}k">
        ${isAtk ? `<circle r="${r + 7}" class="atk-halo-solid" stroke="${isSel ? '#f0d79a' : '#ff6b72'}" />` : ''}
        ${isSel ? `<circle r="${r + 11}" class="sel-ring-solid" />` : ''}
        ${WONDER_BY_CITY[c.id] ? `<polygon points="0,${-r - 10} 5,${-r - 4} 0,${-r - 1} -5,${-r - 4}" fill="#f5de9e" stroke="#18120a" stroke-width="0.9" />` : ''}
        <circle r="${r + 1.5}" fill="rgba(0,0,0,0.55)" />
        <circle r="${r}" fill="#14161f" stroke="${owner.color}" stroke-width="${c.capital ? 3.2 : 2.3}" />
        ${c.capital ? `<circle r="4.8" fill="${owner.color}" stroke="#f5de9e" stroke-width="0.8" />` : `<circle r="3" fill="${owner.color}" fill-opacity="0.92" />`}
        <rect x="${-lblW / 2}" y="${r + 3}" width="${lblW}" height="16" rx="4" fill="rgba(10,12,18,0.88)" stroke="${isSel ? '#f0d79a' : owner.color}" stroke-opacity="${isSel ? 0.9 : 0.45}" stroke-width="0.9" />
        <text y="${r + 14.5}" text-anchor="middle" class="node-lbl">${esc(c.name)}</text>
      </g>`;
  }).join('');

  const fogSvg = !westOpen ? `
    <g class="fog-west-layer">
      <defs>
        <linearGradient id="fogGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#0b0e16" stop-opacity="0.93"/>
          <stop offset="78%" stop-color="#0e121b" stop-opacity="0.86"/>
          <stop offset="100%" stop-color="#0e121b" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="560" height="${MAP_H}" fill="url(#fogGrad)" />
      <text x="235" y="255" text-anchor="middle" class="fog-title">미지의 서방 대륙</text>
      <text x="235" y="282" text-anchor="middle" class="fog-sub">러시아(루스) · 비잔티움 · 동유럽 · 서유럽 (16거점)</text>
      <text x="235" y="308" text-anchor="middle" class="fog-sub dim">비단길 돌파 또는 우측 상단 [서방 정찰] 버튼으로 해방</text>
    </g>` : '';

  const regionBadges = `
    <text x="1150" y="38" text-anchor="middle" class="reg-label">EAST ASIA · 동아시아</text>
    <text x="700" y="38" text-anchor="middle" class="reg-label">SILK ROAD · 비단길</text>
    ${westOpen ? `<text x="260" y="38" text-anchor="middle" class="reg-label">EUROPE &amp; RUS · 러시아·유럽</text>` : ''}
    <text x="1238" y="486" text-anchor="middle" class="sea-label">동해 · 남중국해</text>
    ${westOpen ? `<text x="285" y="424" text-anchor="middle" class="sea-label">지중해 · 흑해</text>` : ''}
    <g transform="translate(1332,520)" opacity="0.65" class="compass-rose">
      <circle r="22" fill="rgba(10,12,18,0.6)" stroke="#e2bd6d" stroke-width="1"/>
      <polygon points="0,-17 4,-3 0,0 -4,-3" fill="#e2bd6d"/>
      <polygon points="0,17 4,3 0,0 -4,3" fill="#9a8b6e"/>
      <text y="-24" text-anchor="middle" font-size="8" fill="#e2bd6d">N</text>
    </g>
    <g opacity="0.06" stroke="#e2bd6d" stroke-width="0.6" pointer-events="none">
      <line x1="0" y1="190" x2="${MAP_W}" y2="190"/>
      <line x1="0" y1="380" x2="${MAP_W}" y2="380"/>
      <line x1="466" y1="0" x2="466" y2="${MAP_H}"/>
      <line x1="933" y1="0" x2="933" y2="${MAP_H}"/>
    </g>
  `;

  return `
  <section class="map-view season-${s.t % 4}">
    <div class="map-stage" id="map-stage">
      <div class="map-pan-layer" id="map-pan-layer" style="transform:translate3d(${vt.panX}px,${vt.panY}px,0) scale(${vt.zoom})">
        <div class="map-canvas-box">
          <img class="map-bg-img" src="${window.ASSETS?.bg?.eurasia || window.ASSETS?.bg?.map || ''}" alt="유라시아 전략 지도" draggable="false" decoding="async" />
          <svg class="map-svg" viewBox="0 0 ${MAP_W} ${MAP_H}" preserveAspectRatio="xMidYMid meet">
            <defs>
              <marker id="marchHeadRed" viewBox="0 0 12 12" refX="8" refY="6" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
                <path d="M1,1 L11,6 L1,11 L3.5,6 Z" fill="#ff7070" stroke="#24090b" stroke-width="0.7" />
              </marker>
              <marker id="marchHeadGold" viewBox="0 0 12 12" refX="8" refY="6" markerWidth="15" markerHeight="15" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
                <path d="M1,1 L11,6 L1,11 L3.5,6 Z" fill="#f7dd97" stroke="#2c1d0a" stroke-width="0.7" />
              </marker>
            </defs>
            ${regionBadges}
            ${haloSvg}
            ${roadSvg}
            ${marchArrowSvg}
            ${fogSvg}
            ${nodeSvg}
          </svg>
        </div>
      </div>

      <div id="map-tooltip" class="map-tooltip glass-4" hidden></div>

      <div class="map-top-stack">
        <div class="map-top-left glass-3">
          <span class="dot" style="background:${pn.color}"></span>
          <strong>${esc(nationLabel(pn.id, pn.name))}</strong>
          <span class="conq-chip" title="패업 목표 22거점">${ownedCount}/40</span>
          <div class="conq-mini-bar desk-only"><div style="width:${Math.min(100, Math.round(ownedCount / 22 * 100))}%;background:${pn.color}"></div></div>
          <button class="btn ghost sm" data-act="open-diplo">${ico('scroll', 13)} ${esc(t('diploBtn'))}</button>
          ${!westOpen ? `<button class="btn gold sm" data-act="reveal-west">${ico('fog', 13)} ${esc(t('revealWest'))}</button>` : `<span class="badge-ok desk-only">${esc(t('allOpen'))}</span>`}
        </div>

        <div class="mob-ctrl-row">
          <div class="mobile-region-jump glass-3" aria-label="권역 빠른 이동">
            <button class="mrj-btn" data-act="jump-region" data-region="east">${esc(t('regionBtnEast'))}</button>
            <button class="mrj-btn" data-act="jump-region" data-region="silk">${esc(t('regionBtnSilk'))}</button>
            <button class="mrj-btn" data-act="jump-region" data-region="west" ${!westOpen ? 'disabled' : ''}>${esc(t('regionBtnWest'))}</button>
          </div>
          <div class="map-zoom-controls-mob glass-3">
            <button class="icon-btn mob-zoom-extra" data-act="map-zoom" data-dir="in" title="${esc(t('zoomIn'))}">${ico('zoomIn', 14)}</button>
            <span class="zoom-lbl mob-zoom-extra">${Math.round(vt.zoom * 100)}%</span>
            <button class="icon-btn mob-zoom-extra" data-act="map-zoom" data-dir="out" title="${esc(t('zoomOut'))}">${ico('zoomOut', 14)}</button>
            <button class="icon-btn" data-act="map-zoom" data-dir="fit" title="${esc(t('zoomFit'))}">${ico('fit', 14)}</button>
          </div>
        </div>

        ${targets.length ? `
          <div class="target-strip glass-2" aria-label="출정 후보 목록">
            <span class="ts-lbl">후보 ${targets.length}</span>
            ${targets.slice(0, 6).map(({ city }) => {
              const w = WONDER_BY_CITY[city.id];
              const hName = HEROINES[city.origin]?.name || '';
              const hint = w ? '◆' : hName;
              return `<button class="tgt-chip ${sel.id === city.id ? 'on' : ''}" data-act="select-city" data-id="${city.id}">${esc(city.name)} <small>${esc(hint)}</small></button>`;
            }).join('')}
          </div>
        ` : ''}

        ${s.raidAlert ? `
          <div class="raid-alert-bar glass-4">
            <span>${ico('skull', 13)} <strong>반격 예고</strong> · ${esc(s.raidAlert.cityName)} (${Math.max(0, s.raidAlert.dueAt - s.t)}턴)</span>
            <div class="ra-btns">
              <button class="mini-pill" data-act="raid-def" data-mode="fortify">수비(식320)</button>
              <button class="mini-pill" data-act="raid-def" data-mode="truce">정전(금520)</button>
              <button class="mini-pill" data-act="raid-def" data-mode="intel">첩보(금280)</button>
            </div>
          </div>
        ` : (promSum ? `<div class="promise-top-pill glass-3">${esc(promSum)}</div>` : (() => {
          const nextNight = s.heroines.find((h) => h.open && !h.estranged && h.desire >= 52 && h.intimacyCount === 0);
          const nearNight = s.heroines.filter((h) => h.open && !h.estranged && h.desire < 52).sort((a, b) => b.desire - a.desire)[0];
          const wonderTgt = targets.find((x) => WONDER_BY_CITY[x.city.id]);
          const goalTxt = wonderTgt
            ? `다음 목표 · ${wonderTgt.city.name} (${WONDER_BY_CITY[wonderTgt.city.id].name})`
            : nextNight
              ? `다음 목표 · 궁정 ${nextNight.name} 침전 19+ 해금!`
              : (ownedCount < 22
                ? `다음 목표 · 천하 패권까지 ${22 - ownedCount}거점`
                : (nearNight ? `다음 목표 · ${nearNight.name} 욕망 +${52 - nearNight.desire} 남음` : ''));
          return goalTxt ? `<div class="next-goal-chip glass-2">${ico('star', 12)} <span>${esc(goalTxt)}</span></div>` : '';
        })())}
      </div>

      <div class="map-zoom-controls glass-3 desk-only">
        <button class="icon-btn" data-act="map-zoom" data-dir="in" title="${esc(t('zoomIn'))}">${ico('zoomIn', 15)}</button>
        <span class="zoom-lbl">${Math.round(vt.zoom * 100)}%</span>
        <button class="icon-btn" data-act="map-zoom" data-dir="out" title="${esc(t('zoomOut'))}">${ico('zoomOut', 15)}</button>
        <button class="icon-btn" data-act="map-zoom" data-dir="fit" title="${esc(t('zoomFit'))}">${ico('fit', 15)}</button>
      </div>

      <div class="map-legend glass-2 desk-only" aria-label="지도 범례">
        <span><i class="lg-dot"></i> ${esc(t('legendNode'))}</span>
        <span><i class="lg-dia"></i> ${esc(t('legendWonder'))}</span>
        <span><i class="lg-arrow"></i> ${esc(t('legendArrow'))}</span>
      </div>

      <aside class="map-inspector glass-3 ${mobileInsOpen ? 'mob-open' : 'mob-compact'}" id="map-inspector">
        <div class="ins-head">
          <div class="ins-title-group">
            <span class="ins-owner" style="color:${selOwner.color}">${esc(nationLabel(selOwner.id, selOwner.name))} ${sel.capital ? '· 수도' : ''} · ${esc(sel.terrain)}</span>
            <h3>${esc(sel.name)} <small class="mob-only-meta">${esc(t('statWall'))} ${sel.wall}/${sel.maxWall}</small></h3>
          </div>
          <div class="ins-head-right">
            <span class="terrain-pill desk-only">${esc(sel.terrain)}</span>
            <button class="mini-pill mob-toggle-btn" data-act="toggle-ins">${mobileInsOpen ? '접기 ▼' : '상세 ▲'}</button>
          </div>
        </div>
        <div class="ins-detail-body">
          ${sel.revolt >= 70 ? `<div class="badge-warn">${ico('skull', 12)} 반란 위험 ${sel.revolt}% · ${sel.revoltDue != null ? Math.max(0, sel.revoltDue - s.t) : 2}계절 내 위무·저세율 필요!</div>` : ''}
          ${sel.taxHalted ? `<div class="badge-warn">세수 정지 중 (반격 무대응 패널티)</div>` : ''}
          ${activeYeonProm && sel.id === 10 ? `<div class="promise-inline"><strong>${esc(activeYeonProm.title)}</strong><div class="pi-btns"><button class="mini-pill" data-act="prom-act" data-path="return_pows">포로 송환(낮1)</button><button class="mini-pill" data-act="prom-act" data-path="give_to_seoyeon">서연 전달(낮1)</button><button class="mini-pill" data-act="prom-act" data-path="march_zhongdu">중도 강행</button></div></div>` : ''}
          ${cityHProm && cityHPromSpec ? `<div class="promise-inline"><strong>${esc(t('promiseTitle'))}: ${esc(cityHPromSpec.title)}</strong><div class="pi-btns">${cityHPromSpec.paths.map((opt) => `<button class="mini-pill" data-act="prom-h-act" data-hid="${sel.origin}" data-path="${opt.key}" ${opt.ap && s.dayAP < opt.ap ? 'disabled' : ''} title="${esc(opt.desc)}">${esc(opt.label)}</button>`).join('')}</div></div>` : ''}
          ${WONDER_BY_CITY[sel.id] ? `<div class="wonder-pill">${ico('trophy', 12)} <strong>${esc(WONDER_BY_CITY[sel.id].name)}</strong> · ${esc(WONDER_BY_CITY[sel.id].desc)}</div>` : ''}
          <p class="muted sm">${esc((TERRAIN_MOD[sel.terrain] || {}).desc || '')}</p>
          <div class="ins-stats">
            <div><span>${esc(t('statWall'))}</span><strong>${sel.wall} / ${sel.maxWall}</strong></div>
            <div><span>${esc(t('statEcon'))}</span><strong>${sel.econ}</strong></div>
            <div><span>${esc(t('statFarm'))}</span><strong>${sel.farm}</strong></div>
            <div><span>${esc(t('statLoyal'))}</span><strong>${sel.loyal}%</strong></div>
          </div>
          <div class="ins-stats two">
            <div><span>${esc(t('statTroops'))}</span><strong>${selOwnerState.troops.toLocaleString()}</strong></div>
            <div><span>${esc(t('statRelation'))}</span><strong>${isMine ? esc(t('allyLabel')) : `${selOwnerState.relation}${selOwnerState.ally ? ' (동맹)' : ''}`}</strong></div>
          </div>
        </div>

        <div class="ins-actions">
          ${isMine ? `
            <button class="btn gold sm" data-act="fortify" data-id="${sel.id}" ${s.dayAP <= 0 ? 'disabled' : ''}>${ico('shield', 14)} ${esc(t('fortifyCost'))}</button>
            ${sel.capital && (s.wonderLevels?.[sel.id] || 1) < 3 ? `<button class="btn ghost sm" data-act="upgrade-wonder" data-id="${sel.id}" ${s.dayAP <= 0 || s.gold < 2400 * ((s.wonderLevels?.[sel.id] || 1) + 1) ? 'disabled' : ''}>${ico('trophy', 13)} 불가사의 Lv.${(s.wonderLevels?.[sel.id] || 1) + 1} (${(2400 * ((s.wonderLevels?.[sel.id] || 1) + 1)).toLocaleString()})</button>` : ''}
            <button class="btn ghost sm" data-act="hire-merc" ${s.dayAP <= 0 || s.gold < 2200 || s.food < 600 ? 'disabled' : ''}>${ico('troops', 13)} ${esc(t('mercBtn'))}</button>
            ${sel.occupied ? `
              <div class="btn-row">
                <button class="btn ghost sm" data-act="pacify" data-id="${sel.id}" data-mode="1">수탈 (+520금)</button>
                <button class="btn ghost sm" data-act="pacify" data-id="${sel.id}" data-mode="2">위무 (-320금)</button>
              </div>
            ` : ''}
          ` : `
            ${canAtk ? `
              <button class="btn crimson" data-act="start-battle" data-id="${sel.id}" ${atkChk.ok ? '' : 'disabled'}>${ico('battle', 15)} ${esc(t('attackBtn'))} — ${esc(sel.name)}</button>
              ${!atkChk.ok ? `<span class="warn-xs">${esc(atkChk.msg)}</span>` : `<span class="muted xs">군량 850 · 낮 행동력 1 소모</span>`}
            ` : `<span class="muted xs">인접 거점을 확보하면 출정할 수 있습니다.</span>`}
            ${selOwnerState.alive ? `
              <div class="btn-row">
                <button class="btn ghost sm" data-act="envoy" data-id="${sel.owner}" ${s.dayAP <= 0 ? 'disabled' : ''}>${esc(t('envoyBtn'))}</button>
                ${selOwnerState.ally
                  ? `<button class="btn danger sm" data-act="break-ally" data-id="${sel.owner}">${esc(t('breakAllyBtn'))}</button>`
                  : `<button class="btn ghost sm" data-act="ally" data-id="${sel.owner}" ${selOwnerState.relation < 78 || s.dayAP <= 0 ? 'disabled' : ''}>${esc(t('allyBtn'))}</button>`}
              </div>
            ` : ''}
          `}
        </div>
        ${s.lastLedger ? `<div class="ledger-mini" title="직전 계절 결산"><span>세수 +${s.lastLedger.revenue.toLocaleString()}</span><span>수확 +${s.lastLedger.harvest.toLocaleString()}</span><span>유지 −${s.lastLedger.upkeep.toLocaleString()}</span><span>충원 +${s.lastLedger.recruits}</span></div>` : ''}
        ${s.log[0] ? `<div class="ins-log"><span class="muted xs">${ico('scroll', 12)} 최신 전령</span><p>${esc(s.log[0])}</p></div>` : ''}
      </aside>

      <div class="map-bottom-dock glass-4">
        <div class="dock-row-eco">
          <button class="dock-btn" data-act="recruit" title="금 480 · 식량 380 소모 → 병력 +${expRec}" ${s.dayAP <= 0 ? 'disabled' : ''}>${ico('troops', 14)}<span>${esc(t('recruit'))} <small class="dock-meta">+${expRec}</small></span></button>
          <button class="dock-btn" data-act="farm" title="금 300 소모" ${s.dayAP <= 0 ? 'disabled' : ''}>${ico('food', 14)}<span>${esc(t('farm'))}</span></button>
          <button class="dock-btn" data-act="trade" title="식량 500 소모" ${s.dayAP <= 0 ? 'disabled' : ''}>${ico('gold', 14)}<span>${esc(t('trade'))}</span></button>
          <div class="dock-tax">
            <span class="desk-only">${esc(t('tax'))}</span>
            <button class="mini-pill ${s.tax === 0 ? 'on' : ''}" data-act="tax" data-v="0">${esc(t('taxLow'))}</button>
            <button class="mini-pill ${s.tax === 1 ? 'on' : ''}" data-act="tax" data-v="1">${esc(t('taxMid'))}</button>
            <button class="mini-pill ${s.tax === 2 ? 'on' : ''}" data-act="tax" data-v="2">${esc(t('taxHigh'))}</button>
          </div>
        </div>
        <div class="dock-row-turn">
          <button class="dock-btn night-cta" data-act="go-tab" data-tab="court">${ico('night', 14)}<span>${esc(t('toCourt'))}</span></button>
          <button class="dock-btn gold-cta" data-act="next-season">${ico('day', 14)}<span>${esc(t('nextSeason'))}</span></button>
        </div>
      </div>
    </div>
  </section>`;
}
