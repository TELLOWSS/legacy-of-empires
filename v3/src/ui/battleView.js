// 제국의 혈통 V3.0 — 키네틱 전술 전투 UI (적 의도 텔레그래프 · 12블록 붕괴 성벽 · 그리스의 불 초록 VFX!)
import { NATIONS, TERRAIN_MOD } from '../data/world.js';
import { RELIC_BY_ID } from '../data/relics.js';
import { TACTICS, FACTION_ULTS } from '../engine/combat.js';
import { esc } from '../engine/state.js';
import { t } from '../data/i18n.js';
import { ico } from './icons.js';

export function renderBattleView(s) {
  const b = s.battle;
  if (!b) {
    return `
    <section class="battle-empty">
      <div class="empty-card glass-3">
        ${ico('battle', 38)}
        <h2>진행 중인 전투가 없습니다</h2>
        <p class="muted">유라시아 지도에서 인접한 적 거점을 선택해 출정하십시오. 승리 시 해당 문명의 여인 회담과 <strong>전리품 보물 상자</strong>가 열립니다.</p>
        <button class="btn gold" data-act="go-tab" data-tab="map">${ico('map', 16)} 전략 지도로 이동</button>
      </div>
    </section>`;
  }

  const pn = NATIONS[s.playerNation];
  const en = NATIONS[b.enemyNationId];
  const wp = RELIC_BY_ID[s.equippedWeapon];
  const totalTroops = Math.max(1, b.a + b.b);
  const aPct = Math.round((b.a / totalTroops) * 100);
  const intactBlocks = Math.ceil((b.wall / Math.max(1, b.maxWall)) * 12);
  const last = b.last;
  const isDuel = last?.cmd === '일기토';
  const isGreen = !!last?.greekFire;
  const weatherClass = b.weather.name === '비' ? 'wx-rain' : b.weather.name === '눈보라' ? 'wx-snow' : b.weather.name === '강풍' ? 'wx-wind' : '';

  const fxClass = !last ? '' : isGreen ? 'fx-greekfire' : last.countered ? 'fx-counter' : isDuel ? 'fx-duel' : last.cmd === '화살' ? 'fx-volley' : last.cmd === '공성' ? 'fx-siege' : last.cmd === '돌격' ? 'fx-charge' : last.cmd === '우회' ? 'fx-flank' : '';
  const intent = b.nextIntent || { cmd: '방어', countered: false, hint: '' };
  const ult = FACTION_ULTS[s.playerNation] || FACTION_ULTS[0];
  const ultReady = !b.ultUsed && (b.spirit || 0) >= 100;
  const genCount = s.recruitedGenerals?.length || 0;

  return `
  <section class="battle-view ${fxClass} speed-${s.battleSpeed || 1}">
    <div class="battle-stage">
      <div class="battle-bg" style="background-image:url('${window.ASSETS?.bg?.field || ''}')"></div>
      <div class="battle-weather ${weatherClass}"></div>
      ${isGreen ? `<div class="greekfire-overlay"></div>` : ''}
      <canvas id="battle-fx-canvas" class="battle-fx-canvas" aria-hidden="true"></canvas>

      <div class="battle-topbar glass-3">
        <div class="bt-left">
          <span class="badge-war">제${b.round + 1}합</span>
          <strong>${esc(b.cityName)} 공방전</strong>
          <span class="pill-soft">${esc(b.terrain)}</span>
          <span class="pill-soft">${esc(b.weather.name)}</span>
          ${wp ? `<span class="pill-wp">${ico('battle', 12)} ${esc(wp.name)}</span>` : ''}
          ${genCount ? `<span class="badge-gold">등용 명장 +${genCount * 4}%</span>` : ''}
          ${b.isRival ? `<span class="badge-warn">${ico('skull', 12)} ${esc(t('rivalBadge'))} ${b.rivalCount}차전!</span>` : ''}
        </div>
        <div class="bt-right">
          <div class="spirit-pill" title="${esc(ult.name)}: ${esc(ult.desc)}">
            <span>투지 ${b.spirit || 0}%</span>
            <div class="spirit-track"><div class="spirit-fill ${ultReady ? 'full' : ''}" style="width:${Math.min(100, b.spirit || 0)}%"></div></div>
          </div>
          <button class="btn ghost sm" data-act="battle-speed">${esc(t('speedBtn'))} ${s.battleSpeed === 2 ? '2×' : '1×'}</button>
          <button class="btn danger sm" data-act="retreat">${esc(t('retreatBtn'))}</button>
        </div>
      </div>

      <div class="tug-wrap glass-2">
        <div class="tug-labels">
          <span style="color:${pn.color}">${esc(pn.name)} · ${b.a.toLocaleString()}명 (사기 ${b.m})</span>
          <span class="muted xs">보급 ${b.supply}%</span>
          <span style="color:${en.color}">${esc(en.name)} · ${b.b.toLocaleString()}명 (사기 ${b.em})</span>
        </div>
        <div class="tug-bar">
          <div class="tug-ally" style="width:${aPct}%;background:${pn.color}"></div>
          <div class="tug-enemy" style="width:${100 - aPct}%;background:${en.color}"></div>
        </div>
      </div>

      <div class="intent-banner glass-3 ${intent.countered ? 'danger' : ''}">
        ${ico(intent.countered ? 'skull' : 'compass', 15)}
        <strong>${esc(intent.hint)}</strong>
        <span class="muted xs">예고 진형: <b>${esc(intent.cmd)}</b></span>
      </div>

      <div class="battle-arena">
        <div class="army-col ally">
          <div class="army-name">${esc(b.allyGeneral)} <span class="muted">(${esc(pn.doctrine)})</span></div>
          <div class="unit-grid">
            ${pn.units.map((u, idx) => `<div class="unit-chip glass-2"><span>${esc(u)}</span><strong>${(b.aUnits[idx] || 0).toLocaleString()}</strong></div>`).join('')}
          </div>
        </div>

        <div class="wall-center">
          <div class="wall-label">성벽 ${b.wall} / ${b.maxWall}</div>
          <div class="wall-blocks ${b.wall <= 35 ? 'crumbled' : ''}">
            ${Array.from({ length: 12 }, (_, i) => `<span class="wb ${i < intactBlocks ? 'intact' : 'broken'}"></span>`).join('')}
          </div>
          ${last && !isDuel ? `
            <div class="dmg-pop-wrap">
              ${last.d > 0 ? `<div class="dmg-pop foe">적 −${last.d.toLocaleString()}</div>` : ''}
              ${last.l > 0 ? `<div class="dmg-pop ally">아군 −${last.l.toLocaleString()}</div>` : ''}
              ${last.wallDmg > 0 ? `<div class="dmg-pop wall ${isGreen ? 'green' : ''}">${isGreen ? '그리스의 불 ' : '성벽 '}−${last.wallDmg}</div>` : ''}
            </div>
          ` : ''}
          ${isDuel ? `
            <div class="duel-vs-banner ${last.duelWon ? 'won' : 'lost'}">
              <div class="vs-names">${esc(b.allyGeneral)} <span>VS</span> ${esc(b.enemyGeneral)}</div>
              <strong>${last.duelWon ? '일기토 압승! 적 사기 붕괴!' : '일기토 패배!'}</strong>
            </div>
          ` : ''}
          ${last?.cmd === '필살기' ? `
            <div class="ult-cutin">
              <span>${esc(b.allyGeneral)} · 비기 해방</span>
              <strong>「${esc(last.ultName || ult.name)}」</strong>
            </div>
          ` : ''}
        </div>

        <div class="army-col foe">
          <div class="army-name">${esc(b.enemyGeneral)} <span class="muted">(${esc(en.name)})</span></div>
          <div class="unit-grid">
            ${en.units.map((u, idx) => `<div class="unit-chip glass-2"><span>${esc(u)}</span><strong>${(b.bUnits[idx] || 0).toLocaleString()}</strong></div>`).join('')}
          </div>
        </div>
      </div>

      ${last ? `<div class="battle-note glass-3 ${isGreen ? 'green' : last.countered ? 'warn' : ''}">${esc(last.note)}</div>` : ''}

      <div class="tactics-bar glass-4">
        ${TACTICS.map((t) => {
          const isBonus = t.id === pn.bonusCmd;
          const disabled = (t.id === '일기토' && b.duelUsed) || (t.id === '보급' && s.food < 260);
          // 적 예고 진형 대비 실시간 상성 뱃지 (반복 전술 경고 포함!)
          const spamWarn = b.prevCmd === t.id && b.spamCount >= 0 && ['돌격', '우회', '화살', '공성', '방어'].includes(t.id);
          let matchCls = '', matchLbl = '';
          if (['돌격', '우회', '화살'].includes(t.id)) {
            if (spamWarn) { matchCls = 't-warn'; matchLbl = '<span class="match-tag warn">반복!</span>'; }
            else if ((t.id === '돌격' && intent.cmd === '공성') || (t.id === '우회' && intent.cmd === '화살') || (t.id === '화살' && intent.cmd === '돌격')) {
              matchCls = 't-win'; matchLbl = '<span class="match-tag win">유리 ▲</span>';
            } else if ((t.id === '돌격' && intent.cmd === '방어') || (t.id === '우회' && intent.cmd === '방어') || (t.id === '화살' && intent.cmd === '우회')) {
              matchCls = 't-lose'; matchLbl = '<span class="match-tag lose">불리 ▼</span>';
            }
          } else if (t.id === '공성' && b.wall > 20) {
            matchCls = 't-win'; matchLbl = '<span class="match-tag win">성벽!</span>';
          }
          return `
            <button class="tactic-btn ${isBonus ? 'bonus' : ''} ${t.id === '공성' && wp?.effect?.greekFire ? 'greek' : ''} ${matchCls}" data-act="tactic" data-cmd="${t.id}" ${disabled ? 'disabled' : ''}>
              ${matchLbl}
              <div class="tb-top"><kbd>${t.key}</kbd><strong>${esc(t.label)}</strong></div>
              <span class="tb-sub">${esc(t.sub)}</span>
              ${isBonus ? `<span class="bonus-tag">주력 ×${pn.bonusMult.toFixed(2)}</span>` : ''}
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
