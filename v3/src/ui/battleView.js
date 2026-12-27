// 제국의 혈통 V3.0 — 키네틱 전술 전투 UI (적 의도 텔레그래프 · 12블록 붕괴 성벽 · 그리스의 불 초록 VFX!)
import { NATIONS, TERRAIN_MOD } from '../data/world.js';
import { RELIC_BY_ID } from '../data/relics.js';
import { TACTICS, FACTION_ULTS, FORMATIONS } from '../engine/combat.js';
import { getGeneralTrait, getGeneralVet, getAvailableGambits, getFactionGimmick } from '../engine/v6.js';
import { esc } from '../engine/state.js';
import { t } from '../data/i18n.js';
import { ico } from './icons.js';

const ORDER_LABEL = { advance: '돌격', flank: '우회', volley: '사격', siege: '공성', hold: '방진' };

function renderCastleFortressSvg(wall, maxWall, enemyColor, isCrumbled) {
  const ratio = Math.max(0, Math.min(1, wall / Math.max(1, maxWall)));
  const damaged = ratio < 0.72;
  const breached = ratio < 0.38;
  const imgSrc = window.ASSETS?.bg?.fortressWall;
  if (imgSrc) {
    return `
      <div class="fortress-art-wrap ${breached ? 'breached' : damaged ? 'damaged' : ''}" aria-label="성벽 ${wall}/${maxWall}">
        <img class="fortress-art-img" src="${imgSrc}" alt="성곽" draggable="false" />
        ${damaged || breached || isCrumbled ? `
          <svg class="fortress-fx-overlay" viewBox="0 0 260 150" aria-hidden="true">
            <defs>
              <radialGradient id="fortAura" cx="50%" cy="65%" r="55%"><stop offset="0%" stop-color="#ff6b1a" stop-opacity="0.58"/><stop offset="48%" stop-color="#d93814" stop-opacity="0.24"/><stop offset="100%" stop-color="#140906" stop-opacity="0"/></radialGradient>
              <linearGradient id="fortFire" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#e63910" stop-opacity="0.88"/><stop offset="42%" stop-color="#ff8c24" stop-opacity="0.72"/><stop offset="82%" stop-color="#ffe07d" stop-opacity="0.38"/><stop offset="100%" stop-color="#fff4c4" stop-opacity="0"/></linearGradient>
              <radialGradient id="fortSmoke" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#120f10" stop-opacity="0.78"/><stop offset="100%" stop-color="#120f10" stop-opacity="0"/></radialGradient>
            </defs>
            ${damaged ? `<path d="M84,56 L94,74 L81,93 L97,118 M174,58 L161,81 L178,104" fill="none" stroke="rgba(10,6,4,0.88)" stroke-width="2.6" stroke-linecap="round"/><path d="M85,57 L93,74 L82,92" fill="none" stroke="rgba(255,130,45,0.38)" stroke-width="1.2"/>` : ''}
            ${breached || isCrumbled ? `
              <ellipse cx="76" cy="36" rx="40" ry="26" fill="url(#fortSmoke)"/>
              <ellipse cx="182" cy="32" rx="42" ry="26" fill="url(#fortSmoke)"/>
              <ellipse cx="130" cy="112" rx="52" ry="30" fill="url(#fortAura)"/>
              <path d="M108,130 Q106,102 120,90 Q122,106 130,78 Q138,104 143,88 Q154,104 152,130 Z" fill="url(#fortFire)"/>
              <path d="M118,128 Q121,109 130,96 Q137,110 141,128 Z" fill="#ffe082" fill-opacity="0.42"/>
              <path d="M70,92 Q69,74 79,60 Q82,73 86,52 Q95,70 93,92 Z" fill="url(#fortFire)"/>
              <path d="M167,90 Q168,71 177,55 Q182,69 186,56 Q192,73 190,90 Z" fill="url(#fortFire)"/>
              <circle cx="122" cy="64" r="1.8" fill="#ffd27d" opacity="0.85"/><circle cx="141" cy="54" r="1.4" fill="#ffa94d" opacity="0.8"/><circle cx="88" cy="40" r="1.5" fill="#ffc966" opacity="0.72"/><circle cx="174" cy="38" r="1.6" fill="#ffd27d" opacity="0.78"/>
            ` : ''}
          </svg>` : ''}
        <div class="fortress-hp-bar"><div style="width:${Math.round(ratio * 100)}%;background:${breached ? '#ff6b6b' : damaged ? '#f2b84b' : '#e2bd6d'}"></div></div>
      </div>`;
  }
  return `
    <svg class="fortress-svg ${breached ? 'breached' : damaged ? 'damaged' : ''}" viewBox="0 0 260 116" aria-label="성벽 ${wall}/${maxWall}">
      <defs>
        <linearGradient id="stoneWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#8a8074"/><stop offset="30%" stop-color="#5d544b"/><stop offset="75%" stop-color="#38322c"/><stop offset="100%" stop-color="#1e1a17"/>
        </linearGradient>
        <linearGradient id="stoneTower" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#352f29"/><stop offset="38%" stop-color="#766c61"/><stop offset="78%" stop-color="#4e463e"/><stop offset="100%" stop-color="#221e1a"/>
        </linearGradient>
        <linearGradient id="stoneRim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#c2b399"/><stop offset="100%" stop-color="#6e6357"/>
        </linearGradient>
        <linearGradient id="fireGlow" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="#ff511a" stop-opacity="0.98"/><stop offset="52%" stop-color="#ffa63b" stop-opacity="0.72"/><stop offset="100%" stop-color="#ffe89c" stop-opacity="0"/>
        </linearGradient>
        <radialGradient id="brazierGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffcf6b" stop-opacity="0.95"/><stop offset="45%" stop-color="#ff7e29" stop-opacity="0.5"/><stop offset="100%" stop-color="#ff511a" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="smokePlume" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#191616" stop-opacity="0.75"/><stop offset="100%" stop-color="#191616" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <!-- 성곽 지면 그림자 -->
      <ellipse cx="130" cy="105" rx="118" ry="8" fill="rgba(0,0,0,0.58)"/>
      <!-- 좌·우 원통형 망루 + 상부 흉벽 -->
      <rect x="14" y="22" width="44" height="82" rx="3" fill="url(#stoneTower)" stroke="#181411" stroke-width="1.4"/>
      <rect x="202" y="22" width="44" height="82" rx="3" fill="url(#stoneTower)" stroke="#181411" stroke-width="1.4"/>
      <!-- 망루 목조 지붕/기단 -->
      <polygon points="8,24 36,10 64,24" fill="#2f241f" stroke="#14100d" stroke-width="1.2"/>
      <polygon points="196,24 224,10 252,24" fill="#2f241f" stroke="#14100d" stroke-width="1.2"/>
      <path d="M10,24 L22,24 L22,18 L30,18 L30,24 L42,24 L42,18 L50,18 L50,24 L62,24 L62,31 L10,31 Z" fill="url(#stoneRim)" stroke="#1b1612" stroke-width="0.9"/>
      <path d="M198,24 L210,24 L210,18 L218,18 L218,24 L230,24 L230,18 L238,18 L238,24 L250,24 L250,31 L198,31 Z" fill="url(#stoneRim)" stroke="#1b1612" stroke-width="0.9"/>
      <!-- 망루 총안(화살구멍) -->
      <rect x="33" y="42" width="5" height="16" rx="2" fill="#120d0a"/><rect x="33" y="68" width="5" height="14" rx="2" fill="#120d0a"/>
      <rect x="222" y="42" width="5" height="16" rx="2" fill="#120d0a"/><rect x="222" y="68" width="5" height="14" rx="2" fill="#120d0a"/>
      <!-- 중앙 성벽 본체 + 내벽 성루 -->
      <rect x="54" y="38" width="152" height="66" fill="url(#stoneWall)" stroke="#171310" stroke-width="1.5"/>
      <rect x="92" y="24" width="76" height="18" fill="#463f39" stroke="#181411" stroke-width="1"/>
      <path d="M54,38 L66,38 L66,30 L78,30 L78,38 L92,38 L92,30 L104,30 L104,38 L118,38 L118,30 L130,30 L130,38 L142,38 L142,30 L156,30 L156,38 L168,38 L168,30 L182,30 L182,38 L194,38 L194,30 L206,30 L206,45 L54,45 Z" fill="url(#stoneRim)" stroke="#1a1511" stroke-width="0.9"/>
      <!-- 성벽 석재 블록 & 줄눈 -->
      <g stroke="rgba(16,12,9,0.52)" stroke-width="0.9">
        <line x1="54" y1="58" x2="206" y2="58"/><line x1="54" y1="73" x2="206" y2="73"/><line x1="54" y1="88" x2="206" y2="88"/>
        <line x1="76" y1="45" x2="76" y2="58"/><line x1="184" y1="45" x2="184" y2="58"/>
        <line x1="68" y1="58" x2="68" y2="73"/><line x1="192" y1="58" x2="192" y2="73"/>
        <line x1="82" y1="73" x2="82" y2="88"/><line x1="178" y1="73" x2="178" y2="88"/>
        <line x1="64" y1="88" x2="64" y2="104"/><line x1="196" y1="88" x2="196" y2="104"/>
      </g>
      <!-- 성벽 상단 양옆 배너 깃발 -->
      <rect x="64" y="47" width="12" height="24" fill="${enemyColor}" stroke="#d9b56c" stroke-width="0.8"/>
      <polygon points="64,71 70,77 76,71" fill="${enemyColor}"/>
      <rect x="184" y="47" width="12" height="24" fill="${enemyColor}" stroke="#d9b56c" stroke-width="0.8"/>
      <polygon points="184,71 190,77 196,71" fill="${enemyColor}"/>
      <!-- 아치형 성문 & 철제 낙하문(포트컬리스) -->
      <path d="M100,104 L100,66 Q130,44 160,66 L160,104 Z" fill="#2c241e" stroke="#181310" stroke-width="1.6"/>
      <path d="M106,104 L106,70 Q130,52 154,70 L154,104 Z" fill="${breached ? '#080504' : '#241811'}" stroke="#d9b56c" stroke-width="1.5"/>
      ${!breached ? `
        <g stroke="#6e6053" stroke-width="1.5">
          <line x1="118" y1="62" x2="118" y2="104"/><line x1="130" y1="57" x2="130" y2="104"/><line x1="142" y1="62" x2="142" y2="104"/>
          <line x1="106" y1="78" x2="154" y2="78"/><line x1="106" y1="91" x2="154" y2="91"/>
        </g>
        <g fill="#d9b56c"><circle cx="118" cy="78" r="1.4"/><circle cx="130" cy="78" r="1.4"/><circle cx="142" cy="78" r="1.4"/></g>
      ` : `<ellipse cx="130" cy="88" rx="24" ry="18" fill="url(#fireGlow)"/>`}
      <!-- 횃불 화로 및 난반사 빛 -->
      <circle cx="36" cy="36" r="13" fill="url(#brazierGlow)"/><circle cx="36" cy="36" r="3.4" fill="#ffe18c"/>
      <circle cx="224" cy="36" r="13" fill="url(#brazierGlow)"/><circle cx="224" cy="36" r="3.4" fill="#ffe18c"/>
      <!-- 망루 군기 -->
      <line x1="36" y1="11" x2="36" y2="1" stroke="#f0d79a" stroke-width="1.6"/>
      <polygon points="36,1 55,4.5 36,9" fill="${enemyColor}" stroke="#f5dfa2" stroke-width="0.6"/>
      <line x1="224" y1="11" x2="224" y2="1" stroke="#f0d79a" stroke-width="1.6"/>
      <polygon points="224,1 243,4.5 224,9" fill="${enemyColor}" stroke="#f5dfa2" stroke-width="0.6"/>
      <!-- 파손 균열·연기·화염 돌파 -->
      ${damaged ? `<path d="M84,38 L94,54 L82,67 L95,86" fill="none" stroke="#120d0a" stroke-width="2.5"/><path d="M174,40 L164,61 L179,78 L168,94" fill="none" stroke="#120d0a" stroke-width="2.3"/>` : ''}
      ${breached || isCrumbled ? `
        <ellipse cx="86" cy="34" rx="22" ry="18" fill="url(#smokePlume)"/>
        <ellipse cx="172" cy="30" rx="24" ry="18" fill="url(#smokePlume)"/>
        <ellipse cx="88" cy="54" rx="16" ry="22" fill="url(#fireGlow)"/>
        <ellipse cx="174" cy="52" rx="14" ry="20" fill="url(#fireGlow)"/>
      ` : ''}
      <!-- 하단 성벽 체력 게이지 -->
      <rect x="26" y="108" width="208" height="5" rx="2.5" fill="rgba(0,0,0,0.72)"/>
      <rect x="26" y="108" width="${Math.round(ratio * 208)}" height="5" rx="2.5" fill="${breached ? '#ff6b6b' : damaged ? '#f2b84b' : '#e2bd6d'}"/>
    </svg>`;
}

export function renderBattleView(s) {
  const b = s.battle;
  if (!b) {
    return `
    <section class="battle-empty">
      <div class="empty-card glass-3">
        ${ico('battle', 38)}
        <h2>${esc(t('battleEmptyTitle'))}</h2>
        <p class="muted">${esc(t('battleEmptyDesc'))}</p>
        <button class="btn gold" data-act="go-tab" data-tab="map">${ico('map', 16)} ${esc(t('goMapBtn'))}</button>
      </div>
    </section>`;
  }

  const pn = NATIONS[s.playerNation];
  const en = NATIONS[b.enemyNationId];
  const wp = RELIC_BY_ID[s.equippedWeapon];
  const totalTroops = Math.max(1, b.a + b.b);
  const aPct = Math.round((b.a / totalTroops) * 100);
  const last = b.last;
  const isDuel = last?.cmd === '일기토';
  const isGreen = !!last?.greekFire;
  const weatherClass = b.weather.name === '비' ? 'wx-rain' : b.weather.name === '눈보라' ? 'wx-snow' : b.weather.name === '강풍' ? 'wx-wind' : '';

  const fxClass = !last ? '' : isGreen ? 'fx-greekfire' : last.countered ? 'fx-counter' : isDuel ? 'fx-duel' : last.cmd === '화살' ? 'fx-volley' : last.cmd === '공성' ? 'fx-siege' : last.cmd === '돌격' ? 'fx-charge' : last.cmd === '우회' ? 'fx-flank' : '';
  const intent = b.nextIntent || { cmd: '방어', countered: false, hint: '' };
  const ult = FACTION_ULTS[s.playerNation] || FACTION_ULTS[0];
  const ultReady = !b.ultUsed && (b.spirit || 0) >= 100;
  const genCount = s.recruitedGenerals?.length || 0;

  const terrainFieldMap = { 평원: 'plain', 산악: 'mountain', 사막: 'desert', 설원: 'snow', 고딕성: 'gothic' };
  const fieldKey = terrainFieldMap[b.terrain];
  const battleBgUrl = (fieldKey && window.ASSETS?.fields?.[fieldKey]) || window.ASSETS?.bg?.field || '';
  const wpIcon = wp && window.ASSETS?.relics?.[wp.id];
  const comboCnt = b.combo || 0;
  const isField = b.mode === 'field';
  const lanes = Array.isArray(b.lanes) ? b.lanes : [];
  const allyTrait = getGeneralTrait(b.allyGeneral);
  const allyVet = getGeneralVet(s, b.allyGeneral);
  const foeTrait = getGeneralTrait(b.enemyGeneral);
  const gambits = getAvailableGambits(s, b);

  return `
  <section class="battle-view ${fxClass} mode-${b.mode || 'siege'} speed-${s.battleSpeed || 1}">
    <div class="battle-stage">
      <div class="battle-bg" style="background-image:url('${battleBgUrl}')"></div>
      <div class="battle-weather ${weatherClass}"></div>
      ${isGreen ? `<div class="greekfire-overlay"></div>` : ''}
      <canvas id="battle-fx-canvas" class="battle-fx-canvas" aria-hidden="true"></canvas>

      <div class="battle-topbar glass-3">
        <div class="bt-left">
          <span class="badge-war">${b.round + 1}합</span>
          <strong>${esc(b.cityName)}</strong>
          <span class="pill-soft">${isField ? '야전' : '공성'}·${esc(b.terrain)}</span>
          <span class="pill-soft">${esc(b.weather.name)}</span>
          ${b.pincerBonusPct > 0 ? `<span class="badge-gold">협공+${b.pincerBonusPct}%</span>` : ''}
          ${b.foeSupplied === false ? `<span class="badge-ok">적 고립</span>` : ''}
          ${b.rallyBuff ? `<span class="badge-gold">독전+25%</span>` : ''}
          ${(s.winStreak || 0) >= 2 ? `<span class="badge-gold">${s.winStreak}연승</span>` : ''}
          ${wp ? `<span class="pill-wp">${wpIcon ? `<img class="wp-mini-ico" src="${wpIcon}" alt="${esc(wp.name)}" />` : ico('battle', 12)} ${esc(wp.name)}</span>` : ''}
          ${comboCnt > 0 ? `<span class="badge-gold">⚡${comboCnt}연격</span>` : ''}
          ${b.isRival ? `<span class="badge-warn">${ico('skull', 12)} 숙적${b.rivalCount}차</span>` : ''}
          ${genCount ? `<span class="badge-gold desk-only">장수+${Math.min(2, genCount) * 4}%</span>` : ''}
        </div>
        <div class="bt-right">
          <div class="spirit-pill" title="${esc(ult.name)}: ${esc(ult.desc)}">
            <span>투지 ${b.spirit || 0}%</span>
            <div class="spirit-track"><div class="spirit-fill ${ultReady ? 'full' : ''}" style="width:${Math.min(100, b.spirit || 0)}%"></div></div>
          </div>
          <button class="btn ghost sm" data-act="auto-round" title="AI 최적 1합 실행">자동 1합</button>
          <button class="btn gold sm" data-act="auto-resolve" title="전투 즉시 결산">즉시 결산</button>
          <button class="btn ghost sm" data-act="battle-speed">${s.battleSpeed === 2 ? '2×' : '1×'}</button>
          <button class="btn danger sm" data-act="retreat">${esc(t('retreatBtn'))}</button>
        </div>
      </div>

      <div class="tug-wrap glass-2">
        <div class="tug-labels">
          <span style="color:${pn.color}">${esc(pn.name)} ${b.a.toLocaleString()} (사기 ${b.m})</span>
          <span class="muted xs">보급 ${b.supply}% · ${esc(intent.hint)}</span>
          <span style="color:${en.color}">${esc(en.name)} ${b.b.toLocaleString()} (사기 ${b.em})</span>
        </div>
        <div class="tug-bar">
          <div class="tug-ally" style="width:${aPct}%;background:${pn.color}"></div>
          <div class="tug-enemy" style="width:${100 - aPct}%;background:${en.color}"></div>
        </div>
      </div>

      ${(b.round === 0 && lanes.length) || lanes.length || gambits.length ? `
        <div class="formation-bar glass-3" aria-label="진형 및 계략">
          ${b.round === 0 && lanes.length ? `
            <span class="fb-lbl">진형</span>
            ${FORMATIONS.map((f) => `<button class="mini-pill ${(b.formation || 'balance') === f.id ? 'on' : ''}" data-act="set-formation" data-preset="${f.id}">${esc(f.label)}</button>`).join('')}
          ` : (lanes.length ? `
            <span class="fb-lbl">진형</span>
            <span class="mini-pill locked-form">${esc((FORMATIONS.find((f) => f.id === (b.formation || 'balance')) || FORMATIONS[0]).label)}</span>
          ` : '')}
          ${gambits.length ? `
            <span class="fb-lbl ${lanes.length ? 'gambit-lbl' : ''}">계략</span>
            ${gambits.map((gb) => `<button class="mini-pill gambit-pill ${gb.ok ? 'ready' : ''}" data-act="use-gambit" data-id="${gb.id}" title="${esc(gb.desc)}" ${gb.ok ? '' : 'disabled'}>${esc(gb.label)}</button>`).join('')}
          ` : ''}
        </div>
      ` : ''}

      <div class="battle-arena">
        <div class="army-col ally">
          <div class="army-name-row">
            ${window.ASSETS?.rulers?.[s.playerNation] ? `<img class="cmdr-avatar" src="${window.ASSETS.rulers[s.playerNation]}" alt="${esc(pn.name)}" loading="lazy" decoding="async" style="--av-c:${pn.color}" />` : ''}
            <div class="army-name">${esc(b.allyGeneral)} <span class="trait-tag">${esc(allyTrait.label)}</span>${allyVet.lv >= 2 ? ` <span class="vet-tag">Lv.${allyVet.lv}</span>` : ''}</div>
          </div>
          <div class="unit-grid">
            ${pn.units.map((u, idx) => `<div class="unit-chip glass-2"><span>${esc(u.slice(0, 4))}</span><strong>${(b.aUnits[idx] || 0).toLocaleString()}</strong></div>`).join('')}
          </div>
        </div>

        <div class="wall-center">
          ${isField ? `
            <div class="field-center-badge glass-3">
              <span>${ico('compass', 14)} <strong>야전 · ${esc(b.terrain)}</strong></span>
              <small>${esc(intent.cmd)} 대비</small>
            </div>
          ` : `
            <div class="wall-label">성벽 ${b.wall} / ${b.maxWall}</div>
            ${renderCastleFortressSvg(b.wall, b.maxWall, en.color, b.wall <= 35)}
          `}
          ${last && !isDuel ? `
            <div class="dmg-pop-wrap">
              ${last.d > 0 ? `<div class="dmg-pop foe">적 −${last.d.toLocaleString()}</div>` : ''}
              ${last.l > 0 ? `<div class="dmg-pop ally">아 −${last.l.toLocaleString()}</div>` : ''}
              ${last.wallDmg > 0 ? `<div class="dmg-pop wall ${isGreen ? 'green' : ''}">${isGreen ? '그리스불 ' : '벽 '}−${last.wallDmg}</div>` : ''}
            </div>
          ` : ''}
          ${isDuel ? `
            <div class="duel-vs-banner ${last.duelWon ? 'won' : 'lost'}">
              ${window.ASSETS?.rulers?.[s.playerNation] || window.ASSETS?.rulers?.[b.enemyNationId] ? `
                <div class="duel-portraits">
                  ${window.ASSETS?.rulers?.[s.playerNation] ? `<img src="${window.ASSETS.rulers[s.playerNation]}" alt="${esc(pn.name)}" style="--av-c:${pn.color}" />` : ''}
                  <span>VS</span>
                  ${window.ASSETS?.rulers?.[b.enemyNationId] ? `<img src="${window.ASSETS.rulers[b.enemyNationId]}" alt="${esc(en.name)}" style="--av-c:${en.color}" />` : ''}
                </div>` : ''}
              <div class="vs-names">${esc(b.allyGeneral)} <span>VS</span> ${esc(b.enemyGeneral)}</div>
              <strong>${last.duelWon ? '일기토 압승!' : '일기토 패배!'}</strong>
            </div>
          ` : ''}
          ${last?.cmd === '필살기' ? `
            <div class="ult-cutin">
              ${window.ASSETS?.rulers?.[s.playerNation] ? `<img class="ult-avatar" src="${window.ASSETS.rulers[s.playerNation]}" alt="${esc(pn.name)}" style="--av-c:${pn.color}" />` : ''}
              <div><span>${esc(b.allyGeneral)}</span><strong>「${esc(last.ultName || ult.name)}」</strong></div>
            </div>
          ` : ''}
        </div>

        <div class="army-col foe">
          <div class="army-name-row foe">
            <div class="army-name"><span class="trait-tag foe">${esc(foeTrait.label)}</span> ${esc(b.enemyGeneral)}</div>
            ${window.ASSETS?.rulers?.[b.enemyNationId] ? `<img class="cmdr-avatar" src="${window.ASSETS.rulers[b.enemyNationId]}" alt="${esc(en.name)}" loading="lazy" decoding="async" style="--av-c:${en.color}" />` : ''}
          </div>
          <div class="unit-grid">
            ${en.units.map((u, idx) => `<div class="unit-chip glass-2"><span>${esc(u.slice(0, 4))}</span><strong>${(b.bUnits[idx] || 0).toLocaleString()}</strong></div>`).join('')}
          </div>
        </div>
      </div>

      ${lanes.length ? `
        ${b.customLanes ? `
          <div class="custom-lane-bar glass-2">
            <span>개별 레인 지시 활성</span>
            <div class="cl-btns">
              <button class="mini-pill on" data-act="exec-lanes">레인대로 실행</button>
              <button class="mini-pill" data-act="unify-lanes">전군 통일</button>
            </div>
          </div>
        ` : ''}
        <div class="lane-strip" aria-label="3레인 전술 상황">
          ${lanes.map((ln, idx) => {
            const aT = (ln.ally.inf || 0) + (ln.ally.cav || 0) + (ln.ally.arc || 0) + (ln.ally.siege || 0);
            const fT = (ln.foe.inf || 0) + (ln.foe.cav || 0) + (ln.foe.arc || 0) + (ln.foe.siege || 0);
            const pct = Math.max(8, Math.min(92, Math.round((aT / Math.max(1, aT + fT)) * 100)));
            const lossTxt = (ln.lastFoeLoss > 0 || ln.lastAllyLoss > 0)
              ? `<span class="lc-loss">적−${ln.lastFoeLoss || 0} / 아−${ln.lastAllyLoss || 0}</span>`
              : '';
            return `
              <button class="lane-card glass-2 ${ln.broken === 'foe' ? 'won' : ln.broken === 'ally' ? 'lost' : ''} ${ln.flanked ? 'flank' : ''}" data-act="cycle-lane" data-idx="${idx}" title="탭해 레인 지시 변경">
                <div class="lc-top"><strong>${esc(ln.label)}</strong><small>${esc(ln.feature)}</small><span class="lc-ord">${esc(ORDER_LABEL[ln.order] || '돌격')}</span></div>
                <div class="lc-bar"><i style="width:${pct}%;background:${pn.color}"></i></div>
                <div class="lc-num"><span>${aT.toLocaleString()}</span><span>${ln.flanked ? '포위!' : (ln.broken === 'foe' ? '돌파' : ln.broken === 'ally' ? '붕괴' : (lossTxt || 'vs'))}</span><span>${fT.toLocaleString()}</span></div>
              </button>`;
          }).join('')}
        </div>
      ` : ''}

      ${last ? `<div class="battle-note glass-3 ${isGreen ? 'green' : last.countered ? 'warn' : ''}">${esc(last.note)}</div>` : ''}

      <div class="tactics-bar glass-4">
        ${TACTICS.map((tc) => {
          const isBonus = tc.id === pn.bonusCmd;
          const disabled = (tc.id === '일기토' && b.duelUsed) || (tc.id === '보급' && s.food < 260) || (tc.id === '공성' && isField);
          const spamWarn = b.prevCmd === tc.id && b.spamCount >= 0 && ['돌격', '우회', '화살', '공성', '방어'].includes(tc.id);
          let matchCls = '', matchLbl = '';
          if (['돌격', '우회', '화살'].includes(tc.id)) {
            if (spamWarn) { matchCls = 't-warn'; matchLbl = '<span class="match-tag warn">반복</span>'; }
            else if ((tc.id === '돌격' && intent.cmd === '공성') || (tc.id === '우회' && intent.cmd === '화살') || (tc.id === '화살' && intent.cmd === '돌격')) {
              matchCls = 't-win'; matchLbl = '<span class="match-tag win">유리▲</span>';
            } else if ((tc.id === '돌격' && intent.cmd === '방어') || (tc.id === '우회' && intent.cmd === '방어') || (tc.id === '화살' && intent.cmd === '우회')) {
              matchCls = 't-lose'; matchLbl = '<span class="match-tag lose">불리▼</span>';
            }
          } else if (tc.id === '공성' && !isField && b.wall > 20) {
            matchCls = 't-win'; matchLbl = '<span class="match-tag win">성벽</span>';
          }
          return `
            <button class="tactic-btn ${isBonus ? 'bonus' : ''} ${tc.id === '공성' && (wp?.effect?.greekFire || getFactionGimmick(s.playerNation).freeFire) ? 'greek' : ''} ${matchCls}" data-act="tactic" data-cmd="${tc.id}" ${disabled ? 'disabled' : ''}>
              ${matchLbl}
              <div class="tb-top"><kbd>${tc.key}</kbd><strong>${esc(tc.label)}</strong></div>
              <span class="tb-sub">${esc(tc.sub)}</span>
              ${isBonus ? `<span class="bonus-tag">×${pn.bonusMult.toFixed(2)}</span>` : ''}
            </button>`;
        }).join('')}
        <button class="tactic-btn ult-btn ${ultReady ? 'ready pulse-btn' : ''}" data-act="tactic" data-cmd="필살기" ${ultReady ? '' : 'disabled'}>
          <div class="tb-top"><kbd>V</kbd><strong>${esc(ult.name)}</strong></div>
          <span class="tb-sub">${b.ultUsed ? '사용 완료' : ultReady ? '지금 발동!' : `투지 ${b.spirit || 0}/100`}</span>
        </button>
      </div>

      <div class="battle-feed glass-2">
        ${b.feed.slice(0, 3).map((line) => `<span>${esc(line)}</span>`).join('')}
      </div>
    </div>
  </section>`;
}
