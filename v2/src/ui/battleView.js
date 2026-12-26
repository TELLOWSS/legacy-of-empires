// 제국의 혈통 V2.5 — 2번 핵심 화면: 전술 전장 (실시간 날씨 · 화살비/화공/돌격/기병/방진 VFX · 성벽 붕괴 · 일기토 VS 배너 · 데미지 팝업)
import { NATIONS, TERRAIN_MOD } from '../data/world.js';
import { esc, getAttackableTargets } from '../engine/state.js';
import { TACTICS, canStartBattle } from '../engine/combat.js';

function renderWeatherFX(weatherName) {
  if (weatherName === '비') {
    return `<div class="weather-fx fx-battle-rain" aria-hidden="true"></div>`;
  }
  if (weatherName === '눈보라') {
    return `<div class="weather-fx fx-battle-snow" aria-hidden="true"></div>`;
  }
  if (weatherName === '강풍') {
    return `<div class="weather-fx fx-battle-wind" aria-hidden="true"></div>`;
  }
  return `<div class="weather-fx fx-battle-sun" aria-hidden="true"></div>`;
}

function renderBattleVFX(b, vfxKey) {
  const last = b.last;
  if (!last) return '';
  const cmd = last.cmd;
  let inner = '';

  if (cmd === '화살') {
    const arrows = Array.from({ length: 16 }, (_, i) => {
      const x1 = 40 + (i * 58) % 880;
      const y1 = 360 - (i % 3) * 18;
      const dx = (i % 2 ? 32 : -22);
      return `<line class="vfx-arrow" style="animation-delay:${(i % 5) * 45}ms" x1="${x1}" y1="${y1}" x2="${x1 + dx}" y2="${95 + (i % 4) * 18}"/>`;
    }).join('');
    inner = `<svg class="vfx-svg" viewBox="0 0 960 400" preserveAspectRatio="none">${arrows}</svg>`;
  } else if (cmd === '공성') {
    const blasts = [180, 360, 560, 740].map((cx, i) => `
      <circle class="vfx-fire" style="animation-delay:${i * 75}ms" cx="${cx}" cy="${75 + (i % 2) * 18}" r="28"/>
      <circle class="vfx-smoke" style="animation-delay:${i * 80}ms" cx="${cx}" cy="${60 + (i % 2) * 14}" r="36"/>
    `).join('');
    inner = `<svg class="vfx-svg" viewBox="0 0 960 400" preserveAspectRatio="none">${blasts}</svg>`;
  } else if (cmd === '돌격') {
    inner = `<svg class="vfx-svg" viewBox="0 0 960 400" preserveAspectRatio="none">
      <path class="vfx-slash" d="M120 300 Q480 120 840 90"/>
      <path class="vfx-slash s2" d="M220 320 Q500 180 780 130"/>
      <path class="vfx-slash s3" d="M80 230 Q470 200 880 155"/>
    </svg>`;
  } else if (cmd === '우회') {
    inner = `<svg class="vfx-svg" viewBox="0 0 960 400" preserveAspectRatio="none">
      <path class="vfx-flank" d="M40 340 Q80 150 480 110 T900 130"/>
      <path class="vfx-flank f2" d="M920 340 Q880 160 480 125 T60 140"/>
    </svg>`;
  } else if (cmd === '방어') {
    inner = `<div class="vfx-shield-flash"></div>`;
  } else if (cmd === '일기토') {
    inner = `<div class="vfx-duel-banner ${last.duelWon ? 'won' : 'lost'}">
      <div class="duel-spark"></div>
      <div class="eyebrow">${last.duelWon ? '적장 낙마 · 사기 붕괴!' : '치명적 반격!'}</div>
      <strong>${esc(b.allyGeneral)} <span>VS</span> ${esc(b.enemyGeneral)}</strong>
    </div>`;
  }

  const dmgPop = cmd === '일기토' ? '' : `
    <div class="dmg-float-layer" key="${esc(vfxKey)}">
      ${last.d > 0 ? `<span class="dmg-pop enemy">−${last.d.toLocaleString()}</span>` : '<span></span>'}
      ${last.wallDmg > 0 ? `<span class="dmg-pop wall">성벽 −${last.wallDmg}!</span>` : ''}
      ${last.countered ? `<span class="dmg-pop counter">간파 역습!</span>` : ''}
      ${last.l > 0 ? `<span class="dmg-pop ally">아군 −${last.l.toLocaleString()}</span>` : '<span></span>'}
    </div>
  `;

  return `<div class="battle-vfx-layer" data-vfx="${esc(vfxKey)}" aria-hidden="true">${inner}${dmgPop}</div>`;
}

function renderWallSegments(wall, maxWall) {
  const ratio = Math.max(0, Math.min(1, wall / Math.max(1, maxWall)));
  const total = 12;
  const intact = Math.round(ratio * total);
  return `<div class="wall-blocks" title="성벽 내구도 ${wall}/${maxWall}">
    ${Array.from({ length: total }, (_, i) => {
      const alive = i < intact;
      return `<i class="${alive ? (ratio < 0.45 ? 'cracked' : 'solid') : 'rubble'}"></i>`;
    }).join('')}
  </div>`;
}

export function renderBattleView(s, ui, ASSETS) {
  const b = s.battle;
  const pn = NATIONS[s.playerNation];

  if (!b) {
    const targets = getAttackableTargets(s, s.playerNation);
    const r = s.lastBattleReport;
    return `
      <div class="dyn-hero" style="background-image:url('${ASSETS.war}')">
        <div class="spark-layer"></div>
        <div class="eyebrow">출정 지휘 막사 · ${esc(pn.doctrine)}</div>
        <h2>어느 성문을 부술 것인가</h2>
        <p class="muted" style="max-width:560px;font-size:14px;line-height:1.65;margin:0 0 14px;">
          ${esc(pn.name)} 특화 전술: <b class="gold-text">[${esc(pn.bonusCmd)}] +${Math.round((pn.bonusMult - 1) * 100)}%</b>.
          성벽이 높은 거점은 <b class="gold-text">[화공·공성]</b>으로 먼저 무너뜨리고, 같은 전술을 반복하면 적장이 간파해 역습합니다!
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn-ghost" data-action="go-tab" data-tab="map">대륙 지도로 돌아가기</button>
          <button class="btn-gold" data-action="recruit" ${s.dayAP <= 0 || s.gold < 480 || s.food < 380 ? 'disabled' : ''}>징병 보충 (낮 AP 1)</button>
        </div>
      </div>

      ${r ? `
        <div class="side-card" style="border-color:${r.win ? 'var(--gold-bright)' : 'var(--crimson)'}">
          <div class="eyebrow">직전 전투 보고 · ${esc(r.enemyName)} · ${r.round}턴</div>
          <h3>${r.win ? `🔥 ${esc(r.cityName)} 함락!` : `↩ ${esc(r.cityName)} 철수`}</h3>
          <div class="kv-grid" style="grid-template-columns:repeat(4,1fr);">
            <div class="kv"><span>아군 잔존</span><b>${r.endA.toLocaleString()} / ${r.startA.toLocaleString()}</b></div>
            <div class="kv"><span>적군 잔존</span><b>${r.endB.toLocaleString()} / ${r.startB.toLocaleString()}</b></div>
            <div class="kv"><span>전리품 금</span><b>+${r.lootGold.toLocaleString()}</b></div>
            <div class="kv"><span>전리품 식량</span><b>+${r.lootFood.toLocaleString()}</b></div>
          </div>
        </div>` : ''}

      <div class="section-head"><h2>출정 가능한 국경 거점 (${targets.length})</h2></div>
      <div class="heir-grid">
        ${targets.length ? targets.map(({ city, kind }) => {
          const en = NATIONS[city.owner];
          const foe = s.nations[city.owner];
          const chk = canStartBattle(s, city.id);
          const estDef = Math.max(900, Math.round(foe.troops * 0.72 + city.wall * 10));
          return `<div class="heir-card">
            <div class="eyebrow" style="color:${en.color}">${esc(en.name)} · ${kind === 'sea' ? '해상 상륙' : '육로 진격'} · ${esc(city.terrain)}</div>
            <h3 style="font-family:var(--serif);margin:4px 0 8px;color:#fff0d0;">${esc(city.name)} ${city.capital ? '★ 수도' : ''}</h3>
            <div class="kv-grid">
              <div class="kv"><span>예상 수비병</span><b>${estDef.toLocaleString()}</b></div>
              <div class="kv"><span>성벽 내구도</span><b>${city.wall}</b></div>
            </div>
            <button class="btn-crimson" style="width:100%;" data-action="start-battle" data-id="${city.id}" ${chk.ok ? '' : 'disabled'}>
              ${chk.ok ? '출정 선언 (식량 850)' : esc(chk.msg)}
            </button>
          </div>`;
        }).join('') : '<p class="muted">현재 즉시 공격 가능한 적 거점이 없습니다. 동맹을 파기하거나 내정을 정비하세요.</p>'}
      </div>
    `;
  }

  const en = NATIONS[b.enemyNationId];
  const tm = TERRAIN_MOD[b.terrain] || TERRAIN_MOD.평원;
  const wallDanger = b.wall > 40;
  const last = b.last;
  const vfxKey = `${b.round}-${last?.cmd || 'init'}`;

  return `
    <div class="battle-layout">
      <div class="battle-stage ${ui.shakeBattle ? 'shake' : ''} ${last?.countered ? 'counter-flash' : ''}" style="background-image:url('${ASSETS.field}')">
        ${renderWeatherFX(b.weather.name)}
        ${ui.showVfx ? renderBattleVFX(b, vfxKey) : ''}

        <div style="position:relative;z-index:2;">
          <div class="battle-hud-row enemy">
            <div>
              <div class="eyebrow" style="color:${en.color}">${esc(en.name)} 적장 · ${esc(b.enemyGeneral)}</div>
              <b style="font-size:19px;">${esc(b.cityName)} · ${b.b.toLocaleString()}명</b>
            </div>
            <div style="text-align:right;font-size:12px;">
              <div>사기 <b class="danger-text">${b.em}</b> &nbsp; <progress max="100" value="${b.em}"></progress></div>
              <div style="margin-top:3px;">성벽 <b class="gold-text">${b.wall} / ${b.maxWall}</b> &nbsp; <progress max="${b.maxWall}" value="${b.wall}"></progress></div>
            </div>
          </div>
          ${renderWallSegments(b.wall, b.maxWall)}
          <div class="battle-units" style="margin-top:8px;">
            ${b.bUnits.map((n, i) => `<div class="unit-token enemy"><small>${esc(en.units[i])}</small><b>${n.toLocaleString()}</b></div>`).join('')}
          </div>
        </div>

        <div class="battle-center-callout" style="position:relative;z-index:2;">
          <strong>${b.round === 0 ? `${esc(b.terrain)} · ${b.weather.icon} ${esc(b.weather.name)} — 첫 명령을 내리십시오` : `${b.round}턴 · [${esc(last?.cmd || '')}] ${last?.d ? `적 −${last.d.toLocaleString()}` : ''} ${last?.l ? `/ 아군 −${last.l.toLocaleString()}` : ''}`}</strong>
          <span>${last?.note ? esc(last.note) : `${esc(tm.desc)} · ${wallDanger ? '⚠ 성벽이 높습니다! 화공·공성으로 먼저 무너뜨리세요.' : '성벽 돌파! 기병 우회와 돌격이 위력을 발휘합니다.'}`}</span>
        </div>

        <div style="position:relative;z-index:2;">
          <div class="battle-units" style="margin-bottom:8px;">
            ${b.aUnits.map((n, i) => `<div class="unit-token"><small>${esc(pn.units[i])}</small><b>${n.toLocaleString()}</b></div>`).join('')}
          </div>
          <div class="battle-hud-row">
            <div>
              <div class="eyebrow" style="color:${pn.color}">${esc(pn.name)} 지휘관 · ${esc(b.allyGeneral)}</div>
              <b style="font-size:19px;">아군 · ${b.a.toLocaleString()}명</b>
            </div>
            <div style="text-align:right;font-size:12px;">
              <div>사기 <b class="gold-text">${b.m}</b> &nbsp; <progress max="100" value="${b.m}"></progress></div>
              <div style="margin-top:3px;">보급 <b style="color:#5ec9a7;">${b.supply}</b> &nbsp; <progress max="100" value="${b.supply}"></progress></div>
            </div>
          </div>
        </div>
      </div>

      <aside class="side-card">
        <div class="eyebrow">전술 명령 · ${b.round} / 25턴</div>
        <h3>${esc(b.cityName)} 공방전</h3>
        <div style="font-size:11px;color:var(--muted);margin-bottom:10px;">
          상성: 돌격 &gt; 공성 · 우회 &gt; 화살 · 화살 &gt; 돌격 · 방어 &gt; 우회<br/>
          ${b.spamCount >= 1 ? '<span class="danger-text">⚠ 같은 전술 반복 중! 적이 간파할 위험이 큽니다.</span>' : `${esc(pn.name)} 특화: <b class="gold-text">[${esc(pn.bonusCmd)}]</b>`}
        </div>
        <div class="tactic-grid">
          ${TACTICS.map((t) => {
            const disabled = (t.id === '일기토' && b.duelUsed) || (t.id === '보급' && s.food < 260);
            const cls = t.id === '일기토' ? 'tactic-btn duel' : (t.id === '공성' && wallDanger ? 'tactic-btn siege-hint' : 'tactic-btn');
            return `<button class="${cls}" data-action="tactic" data-cmd="${t.id}" ${disabled ? 'disabled' : ''}>
              <b>${t.icon} ${esc(t.label)}</b>
              <small>${esc(t.sub)}</small>
            </button>`;
          }).join('')}
        </div>
        <button class="btn-ghost" style="width:100%;margin-top:10px;" data-action="retreat">퇴각하기 (잔존 병력 보존)</button>
        <div class="battle-feed">
          ${b.feed.slice(0, 12).map((line) => `<div>${esc(line)}</div>`).join('')}
        </div>
      </aside>
    </div>
  `;
}
