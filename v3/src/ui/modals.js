// 제국의 혈통 V3.0 — 반응형 시네마틱 모달 (전리품 언박싱 · 19+ 암전 침전 · 밀당 · 도장 연출 · 스캔들)
import { HEROINES, getBanterScene } from '../data/heroines.js';
import { getHeroineArc } from '../data/arcs.js';
import { WONDER_BY_CITY } from '../data/wonders.js';
import { getYouthEventData } from '../engine/dynasty.js';
import { RELIC_BY_ID, RARITY_META } from '../data/relics.js';
import { SCANDAL_TEMPLATES, SEASON_EVENTS } from '../data/events.js';
import { NATIONS } from '../data/world.js';
import { t } from '../data/i18n.js';
import { esc, getAttackableTargets } from '../engine/state.js';
import { DOCTRINES, getFactionGimmick, hasDoctrine, getOwnedGeneralRoster, getGeneralTrait, getGeneralVet, getGovernorCityMap, getRegionalProgress, getEmpireRankings, computeCampaignScore } from '../engine/v6.js';
import { getOrientMode, isFullscreenActive } from '../engine/platform.js';
import { renderQuickGuideModal } from './tutorial.js';
import { ico } from './icons.js';

const COURT_MOTIF_FX = {
  0: 'fx-candles', 1: 'fx-embers', 2: 'fx-sparks', 3: 'fx-rain', 4: 'fx-steam',
  5: 'fx-incense', 6: 'fx-snow', 7: 'fx-petals', 8: 'fx-storm', 9: 'fx-moonlight',
};
const COURT_PARTICLE_KIND = {
  0: 'embers', 1: 'embers', 2: 'embers', 3: 'rain', 4: 'petals',
  5: 'gold', 6: 'snow', 7: 'gold', 8: 'rain', 9: 'petals',
};

function renderRoyalChestSvg(color) {
  const chestSrc = window.ASSETS?.bg?.lootChest;
  if (chestSrc) {
    return `<div class="royal-chest-art" style="--rc-glow:${color}"><img src="${chestSrc}" alt="왕실 보물 상자" draggable="false" /></div>`;
  }
  return `
    <svg class="royal-chest-svg" viewBox="0 0 156 124" width="142" height="114" aria-hidden="true">
      <defs>
        <linearGradient id="chestWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8b4229"/><stop offset="48%" stop-color="#522114"/><stop offset="100%" stop-color="#240c07"/></linearGradient>
        <linearGradient id="chestGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff4ca"/><stop offset="35%" stop-color="#ebcb78"/><stop offset="70%" stop-color="#b98934"/><stop offset="100%" stop-color="#765219"/></linearGradient>
        <radialGradient id="chestGlow" cx="50%" cy="42%" r="54%"><stop offset="0%" stop-color="#fff2ba" stop-opacity="0.92"/><stop offset="38%" stop-color="${color}" stop-opacity="0.68"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></radialGradient>
        <linearGradient id="rayGrad" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#ffeaa1" stop-opacity="0.58"/><stop offset="100%" stop-color="#ffeaa1" stop-opacity="0"/></linearGradient>
      </defs>
      <!-- 후광 빛줄기 -->
      <polygon points="48,58 14,6 42,2 66,54" fill="url(#rayGrad)"/>
      <polygon points="78,56 64,0 92,0 88,56" fill="url(#rayGrad)"/>
      <polygon points="94,58 118,4 146,12 108,58" fill="url(#rayGrad)"/>
      <ellipse cx="78" cy="54" rx="68" ry="42" fill="url(#chestGlow)"/>
      <!-- 열린 뚜껑(아치 + 리벳) -->
      <path d="M22,52 Q78,8 134,52 L126,60 L30,60 Z" fill="url(#chestWood)" stroke="url(#chestGold)" stroke-width="3.2"/>
      <path d="M48,30 L52,58 M104,30 L100,58" stroke="url(#chestGold)" stroke-width="6" stroke-linecap="round"/>
      <!-- 붉은 벨벳 내피 & 넘치는 황금 보석 -->
      <ellipse cx="78" cy="59" rx="46" ry="11" fill="#5b121c"/>
      <ellipse cx="78" cy="59" rx="41" ry="8" fill="#ffe694"/>
      <circle cx="56" cy="57" r="6" fill="#ffd966"/><circle cx="67" cy="54" r="5" fill="#fff2c2"/>
      <polygon points="78,43 87,54 78,63 69,54" fill="${color}" stroke="#fff6de" stroke-width="1.4"/>
      <circle cx="91" cy="55" r="5.5" fill="#ffe38a"/><circle cx="101" cy="58" r="5" fill="#f5c64b"/>
      <!-- 본체 함체 + 금속 띠 + 자물쇠 -->
      <rect x="26" y="60" width="104" height="50" rx="5" fill="url(#chestWood)" stroke="url(#chestGold)" stroke-width="3.2"/>
      <rect x="28" y="80" width="100" height="4" fill="#3b160d" opacity="0.65"/>
      <rect x="44" y="60" width="9" height="50" fill="url(#chestGold)" stroke="#5c3e12" stroke-width="0.9"/>
      <rect x="103" y="60" width="9" height="50" fill="url(#chestGold)" stroke="#5c3e12" stroke-width="0.9"/>
      <rect x="66" y="68" width="24" height="24" rx="4" fill="url(#chestGold)" stroke="#3e2409" stroke-width="1.4"/>
      <polygon points="78,74 83,80 78,86 73,80" fill="${color}" stroke="#2b1709" stroke-width="1"/>
      <g fill="#fff0bc"><circle cx="48.5" cy="68" r="1.4"/><circle cx="48.5" cy="100" r="1.4"/><circle cx="107.5" cy="68" r="1.4"/><circle cx="107.5" cy="100" r="1.4"/></g>
      <ellipse cx="78" cy="113" rx="56" ry="5" fill="rgba(0,0,0,0.48)"/>
    </svg>`;
}

function deltaPills(deltas = {}) {
  const lbl = { desire: '욕망', trust: '신뢰', guard: '경계', jealousy: '질투', prestige: '명성', scandal: '소문' };
  return Object.entries(deltas).filter(([, v]) => v).map(([k, v]) => {
    const good = (k === 'guard' || k === 'jealousy' || k === 'scandal') ? v < 0 : v > 0;
    return `<span class="dpill ${good ? 'good' : 'bad'}">${lbl[k] || k} ${v > 0 ? '+' : ''}${v}</span>`;
  }).join('');
}

export function renderModalOverlay(s) {
  const m = s.modal;
  if (!m) return '';

  // V6.0/V7.0 제국 군략(교리 트리) · 권역 제패 · 명장 지휘부 모달
  if (m.type === 'doctrine') {
    const g = getFactionGimmick(s.playerNation);
    const roster = getOwnedGeneralRoster(s);
    const govMap = getGovernorCityMap(s);
    const regList = getRegionalProgress(s);
    const score = computeCampaignScore(s);
    return `
    <div class="modal-backdrop">
      <div class="std-modal doctrine-modal glass-4">
        <div class="dm-head">
          <div>
            <span class="cm-kicker">${ico('compass', 13)} ${esc(NATIONS[s.playerNation].name)} · 고유 기믹: ${esc(g.name)}</span>
            <h2>제국 군략 · 명장 지휘부</h2>
          </div>
          <div class="dm-stats">
            <span class="badge-gold">군략 ${s.techPts || 0}</span>
            <span class="badge-ok">점수 ${score.toLocaleString()}</span>
            <button class="icon-btn" data-act="close-modal">×</button>
          </div>
        </div>
        <div class="dm-gimmick">${esc(g.short)}</div>
        <div class="doc-grid">
          ${DOCTRINES.map((d) => {
            const done = hasDoctrine(s, d.id);
            const reqDoc = d.req ? DOCTRINES.find((x) => x.id === d.req) : null;
            const reqOk = !d.req || hasDoctrine(s, d.req);
            const canBuy = !done && reqOk && (s.techPts || 0) >= d.tech && s.gold >= d.gold;
            return `
              <button class="doc-card ${done ? 'done' : canBuy ? 'ready' : ''}" data-act="unlock-doc" data-id="${d.id}" ${done || !reqOk ? 'disabled' : ''}>
                <div class="dc-top"><span class="dc-br">${esc(d.branch)} ${d.tier}</span><strong>${esc(d.name)}</strong>${done ? '<span class="badge-ok">완료</span>' : `<span class="dc-cost">군${d.tech}·금${d.gold}</span>`}</div>
                <span class="dc-desc">${esc(d.desc)}${!reqOk && reqDoc ? ` <em class="dc-req">· 선행: ${esc(reqDoc.name)}</em>` : ''}</span>
              </button>`;
          }).join('')}
        </div>
        <div class="dm-regions">
          <h3>${ico('map', 14)} 5대 권역 제패 현황 (${regList.filter((x) => x.done).length}/5)</h3>
          <div class="reg-grid">
            ${regList.map((r) => {
              const pct = Math.min(100, Math.round((r.count / r.need) * 100));
              const near = !r.done && r.count === r.need - 1;
              const clk = !r.done && r.missingId != null ? `data-act="select-city-close" data-id="${r.missingId}"` : '';
              return `
                <button class="reg-card ${r.done ? 'done' : near ? 'near' : ''}" ${clk} title="${r.done ? '권역 제패 완료' : `${r.missingName} 방면 진출`}">
                  <div class="reg-top"><strong>${esc(r.name)}</strong><small>${r.done ? '제패' : `${r.count}/${r.need}`}</small></div>
                  <div class="reg-bar"><i class="${r.done ? 'done' : ''}" style="width:${pct}%"></i></div>
                  <span class="reg-bonus">${esc(r.bonusTxt)}${near ? ` · ${esc(r.missingName)} 남음!` : ''}</span>
                </button>`;
            }).join('')}
          </div>
        </div>
        <div class="dm-roster">
          <h3>${ico('battle', 14)} 출정 사령관 임명 (현재: <strong>${esc(s.activeCommander || '')}</strong>)</h3>
          <div class="gen-grid">
            ${roster.map((gn) => {
              const vet = getGeneralVet(s, gn.name);
              return `
              <button class="gen-card ${s.activeCommander === gn.name ? 'on' : ''}" data-act="set-cmdr" data-name="${esc(gn.name)}">
                <div><strong>${esc(gn.name)}</strong> <small class="trait-tag">${esc(gn.trait.label)}</small>${vet.lv >= 2 ? ` <small class="vet-tag">Lv.${vet.lv}</small>` : ''}${govMap[gn.name] ? ` <small class="gov-tag">${esc(govMap[gn.name])} 태수</small>` : ''}</div>
                <span>${esc(gn.trait.desc)} · ${esc(gn.source)}</span>
                <div class="gen-xp">
                  <div class="gen-xp-meta"><span>Lv.${vet.lv} ${esc(vet.title)}</span><span>${vet.wins}승${vet.lv < 5 ? `/${vet.nextWins}` : ''}</span></div>
                  <div class="gen-xp-bar"><i style="width:${vet.pct}%"></i></div>
                </div>
              </button>`;
            }).join('')}
          </div>
        </div>
        <div class="dm-foot">
          <button class="btn gold sm" data-act="close-modal">닫기</button>
        </div>
      </div>
    </div>`;
  }

  // V5.0/V7.0 1장 통합 전투 결산 카드
  if (m.type === 'battle_report') {
    const r = s.lastBattleReport || {};
    const al = r.allyLoss || { inf: 0, cav: 0, arc: 0, siege: 0 };
    const fl = r.foeLoss || { inf: 0, cav: 0, arc: 0, siege: 0 };
    const aLossSum = (al.inf || 0) + (al.cav || 0) + (al.arc || 0) + (al.siege || 0);
    const fLossSum = (fl.inf || 0) + (fl.cav || 0) + (fl.arc || 0) + (fl.siege || 0);
    const relicObj = r.lootRelicId ? RELIC_BY_ID[r.lootRelicId] : null;
    const relicImg = r.lootRelicId ? window.ASSETS?.relics?.[r.lootRelicId] : null;
    const gen = r.general && !r.generalResolved ? r.general : null;
    const genTrait = gen ? getGeneralTrait(gen.name) : null;
    const lanes = Array.isArray(r.laneSummaries) ? r.laneSummaries : [];
    const doneMs = Array.isArray(r.missionsDone) ? r.missionsDone : [];
    const newRegs = Array.isArray(r.newRegions) ? r.newRegions : [];
    const nextTargets = (r.win && s.dayAP > 0 && s.cities?.length) ? getAttackableTargets(s, s.playerNation) : [];
    const wallTxt = r.mode === 'siege' && r.wallStart > 0 ? ` · 성벽 ${r.wallStart}→${r.wallEnd}` : '';
    const routeTxt = r.fromName && r.fromName !== r.cityName ? `${r.fromName}→${r.cityName} · ` : '';
    return `
    <div class="modal-backdrop">
      <div class="std-modal battle-report-modal glass-4 ${r.win ? 'win' : 'lose'}">
        <div class="br-head">
          <span class="cm-kicker ${r.win ? '' : 'warn'}">${ico('battle', 13)} ${esc(routeTxt)}${r.mode === 'field' ? '야전' : '공성'} ${r.round || 0}합${wallTxt}${r.pincerBonusPct ? ` · 협공+${r.pincerBonusPct}%` : ''}</span>
          <h2>${esc(r.cityName || '')} ${r.win ? (r.isDefense ? '수성 승리' : '점령 완료') : (r.retreated ? '철군 완료' : '전투 패배')}</h2>
        </div>
        <div class="br-grid">
          <div class="br-col ally">
            <span class="br-lbl">아군 손실 <b>−${aLossSum.toLocaleString()}</b></span>
            <div class="br-units"><span>보−${al.inf || 0}</span><span>기−${al.cav || 0}</span><span>궁−${al.arc || 0}</span><span>공−${al.siege || 0}</span></div>
          </div>
          <div class="br-col foe">
            <span class="br-lbl">${esc(r.enemyName || '적군')} 손실 <b>−${fLossSum.toLocaleString()}</b></span>
            <div class="br-units"><span>보−${fl.inf || 0}</span><span>기−${fl.cav || 0}</span><span>궁−${fl.arc || 0}</span><span>공−${fl.siege || 0}</span></div>
          </div>
        </div>
        ${lanes.length ? `
          <div class="br-lanes">
            ${lanes.map((ln) => `<span class="br-lane-chip ${ln.status === '돌파' || ln.status === '우세' ? 'win' : 'lose'}">${esc(ln.label)} ${esc(ln.status)}</span>`).join('')}
          </div>
        ` : ''}
        ${r.win ? `
          <div class="br-loot">
            <span class="badge-gold">금 +${(r.lootGold || 0).toLocaleString()}</span>
            ${r.hegemonBounty ? `<span class="badge-warn">숙적 현상금 +450금</span>` : ''}
            ${r.techGain ? `<span class="badge-ok">군략 +${r.techGain}</span>` : ''}
            ${r.lootCav ? `<span class="badge-gold">기병 +${r.lootCav}</span>` : ''}
            ${!r.isDefense ? `<span class="badge-ok">식량 +550</span>` : ''}
            ${r.foeDestroyed ? `<span class="badge-warn">${esc(r.enemyName)} 멸망</span>` : ''}
            ${relicObj ? `<span class="br-relic">${relicImg ? `<img src="${relicImg}" alt="${esc(relicObj.name)}" />` : ''}${esc(relicObj.name)}</span>` : ''}
          </div>
        ` : ''}
        ${r.promo ? `<div class="br-promo">★ 명장 승급! ${esc(r.promo.name)} → Lv.${r.promo.lv} ${esc(r.promo.title)}</div>` : ''}
        ${newRegs.length ? `<div class="br-regions">${newRegs.map((rg) => `★ 권역 제패: ${esc(rg.name)} (${esc(rg.bonusTxt)})`).join(' · ')}</div>` : ''}
        ${doneMs.length ? `
          <div class="br-missions">
            ${doneMs.map((dm) => `<span class="badge-gold">★ 임무 완료: ${esc(dm.title)} (+${dm.gold}금 · 군략+${dm.tech})</span>`).join('')}
          </div>
        ` : ''}
        ${gen ? `
          <div class="br-gen">
            <span>생포 적장 <strong>${esc(gen.name)}</strong> ${genTrait ? `<small class="trait-tag">${esc(genTrait.label)}</small> <span class="muted xs">${esc(genTrait.desc)}</span>` : ''}</span>
            <div class="br-gen-btns">
              <button class="mini-pill on" data-act="report-gen" data-choice="recruit">등용(+특성)</button>
              <button class="mini-pill" data-act="report-gen" data-choice="ransom">석방(+900)</button>
              <button class="mini-pill danger" data-act="report-gen" data-choice="execute">처형(+명성)</button>
            </div>
          </div>
        ` : ''}
        <div class="br-actions">
          <button class="btn gold" data-act="close-report">${ico('map', 14)} 지도 복귀</button>
          ${nextTargets.length ? `<button class="btn crimson sm" data-act="report-next-front">${ico('arrow', 13)} 다음 전선 (${esc(nextTargets[0].city.name)})</button>` : ''}
          ${r.win && !r.isDefense && r.heroineName ? `<button class="btn ghost sm" data-act="report-heroine">${ico('court', 13)} ${esc(r.heroineName)} 대면</button>` : ''}
        </div>
      </div>
    </div>`;
  }

  // 0.85 수도 함락 풀스크린 클라이맥스 컷신!
  if (m.type === 'capital_fall') {
    const city = s.cities[m.cityId];
    const en = NATIONS[m.nationId];
    const w = WONDER_BY_CITY[city.id];
    return `
    <div class="modal-backdrop blackout">
      <div class="capital-fall-modal glass-4" style="--h-accent:${en.color}">
        <div class="cf-bg" style="background-image:url('${window.ASSETS?.bg?.war || ''}')"></div>
        <div class="cf-content">
          <span class="cf-kicker">${ico('battle', 15)} ${m.foeDestroyed ? `${esc(en.name)} 제국 완전 멸망!` : '제국 수도 함락!'}</span>
          <h1 class="cf-title">${esc(city.name)} 함락</h1>
          <p class="cf-sub">${esc(en.name)}의 깃발이 꺾이고 전리품 금 <b>+${m.lootGold.toLocaleString()}</b>이 국고로 쏟아집니다.</p>
          ${w ? `<div class="cf-wonder">${ico('trophy', 15)} 불가사의 해금: <strong>${esc(w.name)}</strong> — ${esc(w.desc)}</div>` : ''}
          <button class="btn gold lg pulse-btn" data-act="capital-fall-next">전후 대면 및 전리품 확인 →</button>
        </div>
      </div>
    </div>`;
  }

  // 0.88 적 대군 역공(수성전) 경보 모달
  if (m.type === 'incoming_siege') {
    const d = m.data;
    const en = NATIONS[d.attackerId];
    const myTroops = s.nations[s.playerNation].troops;
    return `
    <div class="modal-backdrop">
      <div class="std-modal glass-4 siege-modal">
        <span class="cm-kicker warn">${ico('skull', 14)} 긴급 방어 경보 · 유라시아 역공!</span>
        <h2>${esc(en.name)}, ${esc(d.cityName)} 총공격!</h2>
        <p class="cm-text">적군 약 <b>${d.enemyTroops.toLocaleString()}명</b>이 국경 성문 앞까지 밀려왔습니다! (아군 ${myTroops.toLocaleString()}명) 어떻게 응수하시겠습니까?</p>
        <div class="cm-choices">
          <button class="choice-btn gold-edge" data-act="siege-pick" data-choice="fight"><strong>직접 수성전을 지휘한다</strong><span>승리 시 금 +720 · 명성 +10 / 패배 시 거점 상실!</span></button>
          <button class="choice-btn" data-act="siege-pick" data-choice="bribe" ${s.gold < 1400 ? 'disabled' : ''}><strong>화친금으로 철군시킨다 (−1,400금)</strong><span>${esc(en.name)}와 3계절 강제 휴전</span></button>
          <button class="choice-btn crimson-edge" data-act="siege-pick" data-choice="yield"><strong>거점을 포기하고 병력 보존</strong><span>병력 손실 최소화 · ${esc(d.cityName)} 상실</span></button>
        </div>
      </div>
    </div>`;
  }

  // 0.89 후계자 유년기 성장 이벤트 (6 / 12 / 16세)
  if (m.type === 'heir_youth') {
    const d = m.data;
    const ev = getYouthEventData(d.ageMark, d.kidName, d.motherName);
    return `
    <div class="modal-backdrop">
      <div class="std-modal glass-4">
        <span class="cm-kicker">${ico('dynasty', 13)} 후계자 성장 결단 · ${d.ageMark}세</span>
        <h2>${esc(ev.title)}</h2>
        <p class="cm-text" data-typewriter="${esc(ev.body)}"></p>
        <div class="cm-choices">
          <button class="choice-btn gold-edge" data-act="youth-pick" data-kid="${d.kidId}" data-age="${d.ageMark}" data-pick="a"><strong>${esc(ev.a.label)}</strong><span>${esc(ev.a.desc)}</span></button>
          <button class="choice-btn" data-act="youth-pick" data-kid="${d.kidId}" data-age="${d.ageMark}" data-pick="b"><strong>${esc(ev.b.label)}</strong><span>${esc(ev.b.desc)}</span></button>
          <button class="choice-btn" data-act="youth-pick" data-kid="${d.kidId}" data-age="${d.ageMark}" data-pick="c"><strong>${esc(ev.c.label)}</strong><span>${esc(ev.c.desc)}</span></button>
        </div>
      </div>
    </div>`;
  }

  // 0.9 고성벽(wall > 40) 패주 후 성문 확보 · 협상 입성 선택
  if (m.type === 'gate_choice') {
    const city = s.cities[m.cityId];
    return `
    <div class="modal-backdrop">
      <div class="std-modal glass-4">
        <span class="cm-kicker warn">${ico('shield', 13)} 고성벽 잔존 (${m.wall}) · ${esc(city.name)}</span>
        <h2>성문 돌파 결단</h2>
        <p class="cm-text">적군은 패주했으나 성벽(${m.wall})이 아직 견고합니다. 점령을 확정할 방식을 고르십시오.</p>
        <div class="cm-choices">
          <button class="choice-btn crimson-edge" data-act="gate-pick" data-choice="breach"><strong>성문 강행 확보</strong><span>병력 −180 · 성벽 −20 즉시 장악</span></button>
          <button class="choice-btn gold-edge" data-act="gate-pick" data-choice="negotiate"><strong>성주와 협상 입성</strong><span>금 −320 · 도시 충성 +10</span></button>
        </div>
      </div>
    </div>`;
  }

  // First capture is staged separately by showConquest.

  // 1.1 동일 세대 재회 카드 (반복 첫 대면 피로 제거!)
  if (m.type === 'capture_reunion') {
    const city = s.cities[m.cityId];
    const h = s.heroines[m.heroineId];
    return `
    <div class="modal-backdrop">
      <div class="std-modal glass-4">
        <span class="cm-kicker">${ico('battle', 13)} ${esc(city.name)} 함락 · 전리품 금 +${m.lootGold.toLocaleString()}${m.foeDestroyed ? ' · 적국 멸망!' : ''}</span>
        <h2>${esc(h.name)} — 전선 재회</h2>
        <p class="cm-text">이미 계약이 성립된 인물입니다. 기존 서약 결과와 함께 ${esc(m.lootName ? `[${m.lootName}]` : '전리품')}을 확보했습니다.</p>
        <button class="btn gold" data-act="reunion-next">다음 절차 진행</button>
      </div>
    </div>`;
  }

  // 1.5 포로 적장 처분 (등용 / 몸값 협상 / 처형!)
  if (m.type === 'general_fate') {
    const g = m.general;
    const foeN = NATIONS[g.nationId];
    return `
    <div class="modal-backdrop">
      <div class="std-modal glass-4">
        <span class="cm-kicker warn">${ico('battle', 13)} 적 명장 생포 · ${esc(g.cityName)}</span>
        <h2>적장 「${esc(g.name)}」의 운명</h2>
        <p class="cm-text" data-typewriter="${esc(foeN.name)}의 맹장 ${esc(g.name)}이(가) 부러진 칼을 쥔 채 무릎 꿇었다. 이 자를 어떻게 처분하시겠습니까?"></p>
        <div class="cm-choices">
          <button class="choice-btn gold-edge" data-act="general-fate" data-choice="recruit"><strong>명장으로 등용한다</strong><span>전군 공격 영구 +4% · 병력 +420 · 여인 신뢰 +10</span></button>
          <button class="choice-btn" data-act="general-fate" data-choice="ransom"><strong>몸값을 받고 석방한다</strong><span>국고 +900 · ${esc(foeN.name)} 외교 +8</span></button>
          <button class="choice-btn crimson-edge" data-act="general-fate" data-choice="execute"><strong>군율로 처형해 위엄을 세운다</strong><span>명성 +10 · 상대국 여인 경계 +16, 욕망 +8</span></button>
        </div>
      </div>
    </div>`;
  }

  // 1.8 히로인 제2/3막 심화 서사 분기
  if (m.type === 'cine_arc') {
    const h = s.heroines[m.heroineId];
    const tpl = HEROINES[m.heroineId];
    const arc = getHeroineArc(m.heroineId, m.act, h.name, NATIONS[h.origin].name);
    return `
    <div class="modal-backdrop">
      <div class="cine-modal glass-4" style="--h-accent:${tpl.accent}">
        <div class="cm-bg" style="background-image:url('${window.ASSETS?.bg?.night || ''}')"></div>
        <div class="cm-body">
          <div class="cm-portrait"><img src="${window.ASSETS?.heroines?.[h.id] || ''}" alt="${esc(h.name)}" /></div>
          <div class="cm-content">
            <span class="cm-kicker">${ico('scroll', 13)} ${esc(arc.setting)}</span>
            <h2>${esc(arc.title)}</h2>
            <p class="cm-text" data-typewriter="${esc(arc.body)}"></p>
            <div class="cm-choices">
              <button class="choice-btn gold-edge" data-act="arc-pick" data-hid="${h.id}" data-pick="a"><strong>${esc(arc.a.label)}</strong><span>${esc(arc.a.desc)}</span></button>
              <button class="choice-btn crimson-edge" data-act="arc-pick" data-hid="${h.id}" data-pick="b"><strong>${esc(arc.b.label)}</strong><span>${esc(arc.b.desc)}</span></button>
            </div>
          </div>
        </div>
      </div>
    </div>`;
  }

  // 2. 전리품 보물 상자 언박싱 시네마틱!
  if (m.type === 'unbox') {
    const r = RELIC_BY_ID[m.relicId];
    const rm = RARITY_META[r?.rarity || 'common'];
    const h = m.heroineId != null ? s.heroines[m.heroineId] : null;
    const isGift = r?.cat === 'gift';
    const isFav = isGift && r.favFor === m.heroineId;
    return `
    <div class="modal-backdrop">
      <div class="unbox-modal glass-4" style="--rc:${rm.color};--rg:${rm.glow}">
        <div class="unbox-rays"></div>
        <div class="unbox-card-wrap">
          <div class="unbox-badge">${esc(rm.label)}</div>
          <div class="unbox-icon">${renderRoyalChestSvg(rm.color)}${window.ASSETS?.relics?.[r?.id] ? `<img class="unbox-relic-pop" src="${window.ASSETS.relics[r.id]}" alt="${esc(r.name)}" />` : ''}</div>
          <h2>${esc(r?.name || '유물')}</h2>
          <p class="unbox-desc">${esc(r?.desc || '')}</p>
          <span class="muted xs">${esc(NATIONS[r?.origin || 0].name)} 전리품</span>
        </div>
        <div class="unbox-actions">
          ${isGift && h && h.open && !h.estranged ? `<button class="btn gold lg pulse-btn" data-act="unbox-gift" data-hid="${h.id}" data-rid="${r.id}">${ico('gift', 16)} ${esc(h.name)}에게 즉시 선물${isFav ? ' ★ 취향 저격 2배!' : ''}</button>` : ''}
          <button class="btn ghost lg" data-act="close-unbox">왕실 창고 보관 & 계속하기</button>
        </div>
      </div>
    </div>`;
  }

  // 3. 심야 접견 / 야연 2분기 풀블리드 시네마틱!
  if (m.type === 'cine_banter') {
    const h = s.heroines[m.heroineId];
    const tpl = HEROINES[m.heroineId];
    const sc = getBanterScene(m.heroineId)[m.kind];
    const bgCg = window.ASSETS?.cgs?.[h.id] || window.ASSETS?.bg?.night || '';
    return `
    <div class="modal-backdrop blackout cine-stage-backdrop" data-cine-fx="${COURT_PARTICLE_KIND[h.id] || 'embers'}">
      <div class="cine-stage-aura" style="background-image:url('${bgCg}')"></div>
      <canvas id="cine-fx-canvas" class="cine-fx-canvas" aria-hidden="true"></canvas>
      <div class="cine-letterbox top"></div><div class="cine-letterbox bottom"></div>
      <div class="cine-modal fullbleed-cine heartbeat-pulse glass-4 ${COURT_MOTIF_FX[h.id] || ''}" style="--h-accent:${tpl.accent}">
        <div class="cm-bg ken-burns" style="background-image:url('${bgCg}')"></div>
        <div class="cm-vignette"></div>
        <div class="cm-body">
          <div class="cm-portrait cine-enter ${m.step === 1 ? 'reacted' : ''}"><img src="${window.ASSETS?.heroines?.[h.id] || ''}" alt="${esc(h.name)}" /><span class="cm-nameplate">${esc(tpl.motif)}</span></div>
          <div class="cm-content">
            <span class="cm-kicker">${ico('court', 13)} ${esc(sc.setting)} · ${m.kind === 'feast' ? '밀실 야연' : '심야 접견'}</span>
            <h2>${esc(h.name)} <small class="muted">${Math.floor(h.age)}세</small></h2>
            ${m.step === 0 ? `
              <p class="cm-text" data-typewriter="${esc(sc.prompt)}"></p>
              <div class="cm-choices">
                <button class="choice-btn gold-edge" data-act="banter-pick" data-hid="${h.id}" data-kind="${m.kind}" data-pick="a"><strong>${esc(sc.a.label)}</strong><span>${esc(sc.a.mood)} · 욕망+${sc.a.d.desire} 신뢰+${sc.a.d.trust}</span></button>
                <button class="choice-btn" data-act="banter-pick" data-hid="${h.id}" data-kind="${m.kind}" data-pick="b"><strong>${esc(sc.b.label)}</strong><span>${esc(sc.b.mood)} · 욕망+${sc.b.d.desire} 신뢰+${sc.b.d.trust}</span></button>
              </div>
            ` : `
              <p class="cm-text" data-typewriter="${esc(m.reply)}"></p>
              <div class="dpill-row">${deltaPills(m.deltas)}</div>
              ${m.loverUp ? `<div class="lover-up-banner">${ico('court', 15)} 금지된 연인 관계 성사!</div>` : ''}
              ${m.jealousNames?.length ? `<p class="warn-xs">질투 감지: ${m.jealousNames.map(esc).join(', ')}</p>` : ''}
              <div class="stamp-seal">${esc(m.mood || '심장 고동')}</div>
              <button class="btn gold" data-act="close-modal">돌아가기</button>
            `}
          </div>
        </div>
      </div>
    </div>`;
  }

  // 4. 밀약 / 책봉 / 잉태 / 선물 / 해독 영약 역전 풀블리드 시네마틱!
  if (m.type === 'cine_moment') {
    const h = s.heroines[m.heroineId];
    const tpl = HEROINES[m.heroineId];
    const bgCg = window.ASSETS?.cgs?.[h.id] || window.ASSETS?.bg?.night || '';
    return `
    <div class="modal-backdrop blackout cine-stage-backdrop" data-cine-fx="${COURT_PARTICLE_KIND[h.id] || 'gold'}">
      <div class="cine-stage-aura" style="background-image:url('${bgCg}')"></div>
      <canvas id="cine-fx-canvas" class="cine-fx-canvas" aria-hidden="true"></canvas>
      <div class="cine-letterbox top"></div><div class="cine-letterbox bottom"></div>
      <div class="cine-modal fullbleed-cine heartbeat-pulse glass-4" style="--h-accent:${tpl.accent}">
        <div class="cm-bg ken-burns" style="background-image:url('${bgCg}')"></div>
        <div class="cm-vignette"></div>
        <div class="cm-body">
          <div class="cm-portrait cine-enter reacted"><img src="${window.ASSETS?.heroines?.[h.id] || ''}" alt="${esc(h.name)}" /><span class="cm-nameplate">${esc(tpl.motif)}</span></div>
          <div class="cm-content">
            <span class="cm-kicker">${ico('court', 13)} ${esc(m.setting)}</span>
            <h2>${esc(m.title)}</h2>
            <p class="cm-text" data-typewriter="${esc(m.text)}"></p>
            <div class="dpill-row">${deltaPills(m.deltas)}</div>
            ${m.jealousNames?.length ? `<p class="warn-xs">질투의 불씨: ${m.jealousNames.map(esc).join(', ')}</p>` : ''}
            <div class="stamp-seal">${esc(m.stamp || '인장')}</div>
            <button class="btn gold" data-act="close-modal">확인</button>
          </div>
        </div>
      </div>
    </div>`;
  }

  // 5. 19+ 비밀 침전 암전 CG 시네마틱 (갤러리 replay 지원!)
  if (m.type === 'night') {
    const h = s.heroines[m.heroineId];
    const tpl = HEROINES[m.heroineId];
    const cgSrc = window.ASSETS?.cgs?.[h.id] || window.ASSETS?.bg?.night || '';
    const hasDed = Boolean(window.ASSETS?.cgs?.[h.id]);
    const ns = tpl.nightScene;
    return `
    <div class="modal-backdrop blackout">
      <div class="night-modal heartbeat-pulse ${COURT_MOTIF_FX[h.id] || ''}" style="--h-accent:${tpl.accent}">
        <div class="night-cg-wrap">
          <img src="${cgSrc}" alt="${esc(ns.title)}" class="night-cg-img ${m.step === 1 ? 'ken-burns' : ''}" />
          <div class="night-cg-vignette"></div>
          <span class="night-tag">${m.replay ? 'CG 회상 모드 · AP 미소모' : '19+ 성인 합의 침전'} ${hasDed ? '' : '· 공용 무대'}</span>
          <span class="voice-tone-chip">${m.step === 0 ? '음성 분위기 · 속삭임' : (m.style === 'wild' ? '음성 분위기 · 격정' : '음성 분위기 · 다정')}</span>
        </div>
        <div class="night-caption glass-4">
          <span class="cm-kicker">${esc(ns.setting)}</span>
          <h2>${esc(ns.title)}</h2>
          ${m.step === 0 ? `
            <p class="cm-text" data-typewriter="${esc(ns.intro)}"></p>
            <span class="skip-hint"><span class="desk-only">클릭 · Space로 즉시 완성</span><span class="mob-only-inline">탭하여 즉시 완성</span></span>
            <div class="cm-choices two">
              <button class="choice-btn crimson-edge" data-act="night-pick" data-hid="${h.id}" data-style="wild" data-replay="${m.replay ? 1 : 0}"><strong>${esc(ns.wildChoice)}</strong><span>격정 · 욕망 +20 / 소문 +26</span></button>
              <button class="choice-btn gold-edge" data-act="night-pick" data-hid="${h.id}" data-style="tender" data-replay="${m.replay ? 1 : 0}"><strong>${esc(ns.tenderChoice)}</strong><span>깊은 교감 · 신뢰 +16 / 경계 −12</span></button>
            </div>
            ${!m.replay ? `<div class="night-consent-row">
              <button class="mini-pill" data-act="night-skip" data-hid="${h.id}">연출 생략 (정치·결과만 반영)</button>
              <button class="mini-pill" data-act="close-modal">보류 · 다음에 만나기</button>
            </div>` : ''}
          ` : `
            <p class="cm-text" data-typewriter="${esc(m.style === 'wild' ? ns.wildText : ns.tenderText)}"></p>
            ${!m.replay ? `<div class="dpill-row">${deltaPills(m.deltas)}</div>` : ''}
            ${m.loverUp ? `<div class="lover-up-banner">${ico('court', 15)} 연인으로 거듭나다!</div>` : ''}
            ${m.rivals?.length ? `<p class="warn-xs">새벽의 질투 감지: ${m.rivals.map(esc).join(', ')}</p>` : ''}
            <button class="btn gold" data-act="close-modal">등불이 밝아올 때까지</button>
          `}
        </div>
      </div>
    </div>`;
  }

  // 6. 스캔들 · 질투 수라장 · 독잔 암살
  if (m.type === 'scandal') {
    const d = m.data;
    const tpl = SCANDAL_TEMPLATES.find((x) => x.id === d.kind);
    const body = d.kind === 'jealousy'
      ? tpl.body(s.heroines[d.rivalId].name, s.heroines[d.targetId].name)
      : tpl.body(s.heroines[d.heroineId].name);
    return `
    <div class="modal-backdrop">
      <div class="std-modal glass-4">
        <span class="cm-kicker warn">${ico('skull', 13)} 궁중 치정 위기</span>
        <h2>${esc(tpl.title)}</h2>
        <p class="cm-text" data-typewriter="${esc(body)}"></p>
        <div class="cm-choices">
          ${tpl.choices.map((c) => {
            const label = typeof c.label === 'function' ? c.label(s.heroines[d.rivalId]?.name, s.heroines[d.targetId]?.name) : c.label;
            return `<button class="choice-btn" data-act="scandal-pick" data-key="${c.key}"><strong>${esc(label)}</strong><span>${esc(c.desc)}</span></button>`;
          }).join('')}
        </div>
      </div>
    </div>`;
  }

  // 7. 계절 사건
  if (m.type === 'event') {
    const ev = SEASON_EVENTS.find((x) => x.id === m.eventId) || SEASON_EVENTS[0];
    return `
    <div class="modal-backdrop">
      <div class="std-modal glass-4">
        <span class="cm-kicker">${ico('compass', 13)} 계절 전령</span>
        <h2>${esc(ev.title)}</h2>
        <p class="cm-text" data-typewriter="${esc(ev.body)}"></p>
        <div class="cm-choices">
          ${ev.choices.map((c) => `<button class="choice-btn" data-act="event-pick" data-eid="${ev.id}" data-key="${c.key}"><strong>${esc(c.label)}</strong><span>${esc(c.desc)}</span></button>`).join('')}
        </div>
      </div>
    </div>`;
  }

  // 8. 왕위 계승 · 피의 왕좌 내전
  if (m.type === 'throne') {
    const { heir, rival } = m.data;
    return `
    <div class="modal-backdrop">
      <div class="std-modal glass-4">
        <span class="cm-kicker warn">${ico('dynasty', 13)} 세대 교체 · 왕좌의 기로</span>
        <h2>${heir ? `${esc(heir.name)} 즉위 위기` : '긴급 왕위 계승'}</h2>
        <p class="cm-text">${rival ? `후계자 ${esc(heir.name)}와 경쟁자 ${esc(rival.name)}의 파벌이 칼을 뽑았다!` : '선대의 영광과 가보가 다음 세대로 이어집니다.'}</p>
        <div class="cm-choices">
          ${rival ? `
            <button class="choice-btn gold-edge" data-act="throne-pick" data-mode="peace" data-hid="${heir?.id || ''}" data-rid="${rival.id}"><strong>영지 분봉으로 평화 계승 (−750금)</strong><span>안정 +8 · 내전 회피</span></button>
            <button class="choice-btn" data-act="throne-pick" data-mode="purge" data-hid="${heir?.id || ''}" data-rid="${rival.id}"><strong>전야 숙청으로 권력 집중</strong><span>안정 −14 · 명성 −6</span></button>
            <button class="choice-btn crimson-edge" data-act="throne-pick" data-mode="civilwar" data-hid="${heir?.id || ''}" data-rid="${rival.id}"><strong>피의 왕좌 내전 감수</strong><span>가보 정통성 합산 승부</span></button>
          ` : `<button class="choice-btn gold-edge" data-act="throne-pick" data-mode="peace" data-hid="${heir?.id || ''}" data-rid=""><strong>제${s.era + 1}대 즉위식 거행</strong><span>대륙과 보물창고가 그대로 계승됩니다</span></button>`}
        </div>
      </div>
    </div>`;
  }

  // 9. 대업 달성 / 패배
  if (m.type === 'victory' || m.type === 'defeat') {
    return `
    <div class="modal-backdrop">
      <div class="std-modal glass-4">
        <span class="cm-kicker">${m.type === 'victory' ? '유라시아 대업 성취' : '왕조의 멸망'}</span>
        <h2>${m.type === 'victory' ? m.goals.map((g) => esc(g.title)).join(' · ') : '모든 거점을 상실했습니다'}</h2>
        <p class="cm-text">${m.type === 'victory' ? '역사가 당신의 이름과 밤을 영원히 기록합니다. 계속 정복을 이어 가거나 새 제국을 시작할 수 있습니다.' : '다시 한 번 검을 들고 유라시아에 도전하십시오.'}</p>
        <div class="io-btns">
          ${m.type === 'victory' ? `<button class="btn gold" data-act="close-modal">계속 플레이</button>` : ''}
          <button class="btn ghost" data-act="to-title">타이틀로 돌아가기</button>
        </div>
      </div>
    </div>`;
  }

  // 9.2 22거점 즉위식 (인물 결말 요약 + 왕조 자동 도약)
  if (m.type === 'coronation') {
    const bonds = s.heroines.filter((h) => h.married || h.lover || h.arcDone);
    return `
    <div class="modal-backdrop">
      <div class="cine-modal glass-4" style="width:min(680px,100%);padding:24px;">
        <span class="cm-kicker">${ico('dynasty', 13)} 천하 패권 · ${m.owned}거점 돌파!</span>
        <h2>유라시아 황제 즉위식</h2>
        <p class="cm-text">당신의 깃발이 대륙 절반을 덮었습니다. 이제 제국을 이어 갈 다음 세대까지 시간을 도약하거나 정복을 계속할 수 있습니다.</p>
        <div class="past-era-box">${bonds.length ? bonds.map((h) => `<span class="badge-gold">${esc(h.name)} · ${h.married ? '정실' : h.lover ? '연인' : '인연'}${h.arcDone ? ' 완결' : ''}</span>`).join('') : '<span class="muted sm">궁정 인연을 맺어 왕조의 혈통을 이어 가십시오.</span>'}</div>
        <div class="io-btns" style="margin-top:8px;">
          <button class="btn gold" data-act="coronation-ff">왕조 도약 (다음 주요 사건까지 자동 진행)</button>
          <button class="btn ghost" data-act="close-modal">계속 정복하기</button>
        </div>
      </div>
    </div>`;
  }

  // 9.5 대유라시아 10대 제국 외교 · 첩보 회의실 & 대륙 패권 순위
  if (m.type === 'diplomacy') {
    const pnId = s.playerNation;
    const pTroops = Math.max(1, s.nations[pnId].troops);
    const rankings = getEmpireRankings(s);
    const hegId = rankings.find((x) => x.isHegemon)?.id ?? null;
    const rankById = Object.fromEntries(rankings.map((x) => [x.id, x.rank]));
    return `
    <div class="modal-backdrop">
      <div class="cine-modal glass-4 diplo-modal">
        <div class="mg-head">
          <div>
            <span class="cm-kicker">${ico('compass', 13)} 대유라시아 외교 · 첩보 회의실 (낮 AP ${s.dayAP})</span>
            <h2>10대 세력 판세 &amp; 외교 공작</h2>
          </div>
          <button class="btn ghost sm" data-act="close-modal">${ico('close', 14)} 닫기</button>
        </div>
        <div class="diplo-rank-strip" aria-label="대륙 패권 순위">
          ${rankings.slice(0, 5).map((r) => `<span class="drs-pill ${r.isPlayer ? 'me' : r.isHegemon ? 'heg' : ''}">#${r.rank} ${esc(r.name)} ${r.cities}</span>`).join('')}
        </div>
        <div class="diplo-list">
          ${NATIONS.filter((n) => n.id !== pnId).sort((a, b) => (rankById[a.id] || 99) - (rankById[b.id] || 99)).map((n) => {
            const ns = s.nations[n.id];
            const cities = s.cities.filter((c) => c.owner === n.id).length;
            const h = s.heroines[n.id];
            const truceLeft = Math.max(0, ns.truceUntil - s.t);
            const ratio = Math.min(100, Math.round((ns.troops / (pTroops * 1.4)) * 100));
            const isHeg = n.id === hegId;
            return `
              <div class="diplo-row ${ns.alive ? '' : 'dead'}">
                <div class="dr-main">
                  ${window.ASSETS?.rulers?.[n.id] ? `<img class="diplo-avatar" src="${window.ASSETS.rulers[n.id]}" alt="${esc(n.defaultRuler)}" loading="lazy" decoding="async" style="border-color:${n.color}" />` : `<span class="faction-dot" style="background:${n.color};color:${n.color}"></span>`}
                  <div>
                    <strong>${rankById[n.id] ? `#${rankById[n.id]} ` : ''}${esc(n.name)} <small class="muted">${ns.alive ? `거점 ${cities}` : '멸망'}</small>${isHeg ? `<small class="hegemon-tag">최강 숙적 · 현상금+450금</small>` : ''}</strong>
                    <span class="xs muted">${esc(n.defaultRuler)} · 병력 ${ns.troops.toLocaleString()} · 관계 ${ns.relation}${ns.ally ? ' (동맹)' : ''}${truceLeft ? ` · 정전 ${truceLeft}계절` : ''} · ${esc(h.name)}(${h.open ? '교류' : '봉인'})</span>
                  </div>
                </div>
                <div class="dr-bar"><div style="width:${ratio}%;background:${n.color}"></div></div>
                ${ns.alive ? `
                  <div class="dr-btns">
                    <button class="mini-pill" data-act="diplo-act" data-kind="envoy" data-id="${n.id}" ${s.dayAP <= 0 ? 'disabled' : ''}>사절(380)</button>
                    <button class="mini-pill" data-act="diplo-act" data-kind="discord" data-id="${n.id}" ${s.dayAP <= 0 ? 'disabled' : ''}>이간질(420)</button>
                    <button class="mini-pill" data-act="diplo-act" data-kind="truce" data-id="${n.id}" ${s.dayAP <= 0 || truceLeft ? 'disabled' : ''}>정전(520)</button>
                    ${ns.ally
                      ? `<button class="mini-pill danger" data-act="diplo-act" data-kind="break" data-id="${n.id}">파기</button>`
                      : `<button class="mini-pill" data-act="diplo-act" data-kind="ally" data-id="${n.id}" ${ns.relation < 78 || s.dayAP <= 0 ? 'disabled' : ''}>동맹(78+)</button>`}
                  </div>
                ` : `<span class="badge-soft">복속됨</span>`}
              </div>`;
          }).join('')}
        </div>
      </div>
    </div>`;
  }

  // 9.7 군주 칙령 반자동 & 감상 오토 설정 모달
  if (m.type === 'decree') {
    const ap = s.autopilot || { mode: 'manual', speed: 1, war: 'expand', tactic: 'siege', court: 'harem', crisis: 'ask', favHeroineId: s.playerNation, pauses: {} };
    const pz = ap.pauses || {};
    const pauseItems = [
      ['capital', '수도 함락 컷신'],
      ['night', '19+ 침전 밀회'],
      ['drama', '질투·스캔들·독잔'],
      ['general', '포로 적장 처분'],
      ['promise', '약속·서사 막 분기'],
      ['dynasty', '후계자 성장·계승'],
      ['siege', '적 역공 수성전'],
    ];
    return `
    <div class="modal-backdrop">
      <div class="cine-modal glass-4 decree-modal">
        <div class="mg-head">
          <div>
            <span class="cm-kicker">${ico('compass', 13)} 두 손 편하게 즐기는 제국 운영 · 단축키 P</span>
            <h2>${esc(t('decreeTitle'))}</h2>
          </div>
          <button class="btn ghost sm" data-act="close-modal">${ico('close', 14)} ${esc(t('closeBtn'))}</button>
        </div>

        <div class="decree-mode-row">
          <button class="decree-mode-card ${ap.mode === 'manual' ? 'on' : ''}" data-act="ap-mode" data-v="manual"><strong>${esc(t('decreeManual'))}</strong><span>한 수 한 수 직접 손맛</span></button>
          <button class="decree-mode-card ${ap.mode === 'decree' ? 'on' : ''}" data-act="ap-mode" data-v="decree"><strong>${esc(t('decreeSemi'))}</strong><span>성향대로 진행 · 핵심 순간 정지</span></button>
          <button class="decree-mode-card ${ap.mode === 'watch' ? 'on' : ''}" data-act="ap-mode" data-v="watch"><strong>${esc(t('decreeWatch'))}</strong><span>무터치 드라마 관전 (언제든 개입)</span></button>
        </div>

        <div class="decree-grid">
          <div class="decree-box">
            <h4>진행 속도</h4>
            <div class="decree-pills">
              ${[1, 2, 4].map((sp) => `<button class="mini-pill ${ap.speed === sp ? 'on' : ''}" data-act="ap-speed" data-v="${sp}">${sp}× 속도</button>`).join('')}
            </div>
            <h4>전쟁 방향</h4>
            <div class="decree-pills">
              <button class="mini-pill ${ap.war === 'expand' ? 'on' : ''}" data-act="ap-set" data-k="war" data-v="expand">패왕 확장</button>
              <button class="mini-pill ${ap.war === 'defend' ? 'on' : ''}" data-act="ap-set" data-k="war" data-v="defend">견고 방어</button>
              <button class="mini-pill ${ap.war === 'eco' ? 'on' : ''}" data-act="ap-set" data-k="war" data-v="eco">내정 축적</button>
            </div>
            <h4>전술 성향</h4>
            <div class="decree-pills">
              <button class="mini-pill ${ap.tactic === 'siege' ? 'on' : ''}" data-act="ap-set" data-k="tactic" data-v="siege">신중 공성</button>
              <button class="mini-pill ${ap.tactic === 'rush' ? 'on' : ''}" data-act="ap-set" data-k="tactic" data-v="rush">기동 속공</button>
              <button class="mini-pill ${ap.tactic === 'safe' ? 'on' : ''}" data-act="ap-set" data-k="tactic" data-v="safe">안전 방진</button>
            </div>
          </div>

          <div class="decree-box">
            <h4>궁정 성향</h4>
            <div class="decree-pills">
              <button class="mini-pill ${ap.court === 'focus' ? 'on' : ''}" data-act="ap-set" data-k="court" data-v="focus">총애 집중</button>
              <button class="mini-pill ${ap.court === 'harem' ? 'on' : ''}" data-act="ap-set" data-k="court" data-v="harem">만국 후궁</button>
              <button class="mini-pill ${ap.court === 'desire' ? 'on' : ''}" data-act="ap-set" data-k="court" data-v="desire">유혹 금기</button>
              <button class="mini-pill ${ap.court === 'diplomacy' ? 'on' : ''}" data-act="ap-set" data-k="court" data-v="diplomacy">외교 중시</button>
            </div>
            <label class="decree-fav-lbl">순애 총애 대상
              <select id="ap-fav-select" class="decree-select">
                ${s.heroines.map((h) => `<option value="${h.id}" ${Number(ap.favHeroineId) === h.id ? 'selected' : ''}>${esc(h.name)} (${esc(NATIONS[h.origin].name)})</option>`).join('')}
              </select>
            </label>
            <h4>위기 자동 대응</h4>
            <div class="decree-pills">
              <button class="mini-pill ${ap.crisis === 'ask' ? 'on' : ''}" data-act="ap-set" data-k="crisis" data-v="ask">직접 결정</button>
              <button class="mini-pill ${ap.crisis === 'calm' ? 'on' : ''}" data-act="ap-set" data-k="crisis" data-v="calm">온건 안정</button>
              <button class="mini-pill ${ap.crisis === 'iron' ? 'on' : ''}" data-act="ap-set" data-k="crisis" data-v="iron">냉혹 패권</button>
            </div>
          </div>
        </div>

        <div class="decree-pauses">
          <h4>결정적 정지 지점 (반자동 모드 전용 · 모바일 진동 알림)</h4>
          <div class="decree-pills">
            ${pauseItems.map(([k, lbl]) => `<button class="mini-pill ${pz[k] ? 'on' : ''}" data-act="ap-pause-toggle" data-k="${k}">${pz[k] ? '⏸ ' : '▶ '}${lbl}</button>`).join('')}
          </div>
        </div>
        <div class="io-btns">
          <button class="btn gold" data-act="close-modal">${esc(t('applyClose'))}</button>
        </div>
      </div>
    </div>`;
  }

  // 9.75 30초 빠른 입문 요약 모달
  if (m.type === 'quick_guide') {
    return renderQuickGuideModal(!!m.isTitle);
  }

  // 9.8 단축키 & 핵심 공략 가이드 모달
  if (m.type === 'help') {
    return `
    <div class="modal-backdrop">
      <div class="cine-modal glass-4" style="width:min(720px,100%);padding:22px;">
        <div class="mg-head">
          <div>
            <span class="cm-kicker">${ico('compass', 13)} 빠른 참조 · 단축키 &amp; 핵심 가이드</span>
            <h2>${esc(t('helpTitle'))}</h2>
          </div>
          <button class="btn ghost sm" data-act="close-modal">${ico('close', 14)} 닫기</button>
        </div>
        <div class="tut-help-actions">
          <button class="btn gold sm" data-act="restart-tut">${ico('compass', 14)} 단계별 튜토리얼 다시 시작</button>
          <button class="btn ghost sm" data-act="open-tut-guide">${ico('scroll', 14)} 30초 그림 요약 보기</button>
        </div>
        <div class="mixer-row" style="margin-top:10px;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid rgba(226,189,109,0.22);flex-wrap:wrap;gap:6px;">
          <label style="font-size:12px;color:var(--gold-soft);font-weight:700;">${ico('rotate', 13)} ${esc(t('orientLabel'))}</label>
          <div class="orient-pills">
            ${(() => {
              const om = getOrientMode();
              const fsOn = isFullscreenActive();
              return `
                <button class="mini-pill ${om === 'auto' ? 'on' : ''}" data-act="set-orient" data-mode="auto">${esc(t('orientAuto'))}</button>
                <button class="mini-pill ${om === 'portrait' ? 'on' : ''}" data-act="set-orient" data-mode="portrait">${esc(t('orientPort'))} 고정</button>
                <button class="mini-pill ${om === 'landscape' ? 'on' : ''}" data-act="set-orient" data-mode="landscape">${esc(t('orientLand'))} 고정</button>
                <button class="mini-pill ${fsOn ? 'on' : ''}" data-act="toggle-fullscreen">${ico(fsOn ? 'exitFs' : 'fullscreen', 12)} ${esc(fsOn ? t('fsExit') : t('fsEnter'))}</button>`;
            })()}
          </div>
        </div>
        <div class="help-grid" style="margin-top:12px;">
          <div class="help-card">
            <h4>PC 단축키</h4>
            <div class="hk-row"><span>주 메뉴 전환</span><span><kbd>1</kbd>~<kbd>5</kbd></span></div>
            <div class="hk-row"><span>칙령 반자동 일시정지/재개</span><span><kbd>P</kbd></span></div>
            <div class="hk-row"><span>전투 전술</span><span><kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd><kbd>R</kbd><kbd>D</kbd><kbd>F</kbd></span></div>
            <div class="hk-row"><span>일기토 / 필살기</span><span><kbd>X</kbd> / <kbd>V</kbd></span></div>
            <div class="hk-row"><span>대사 즉시 완성</span><span><kbd>Space</kbd> · <kbd>Enter</kbd></span></div>
            <div class="hk-row"><span>모달 닫기</span><span><kbd>Esc</kbd></span></div>
            <div class="hk-row"><span>슬롯 1 빠른 저장</span><span><kbd>Ctrl+S</kbd></span></div>
            <div class="hk-row"><span>음소거 토글</span><span><kbd>M</kbd></span></div>
            <div class="hk-row"><span>이 안내창 열기</span><span><kbd>?</kbd> · <kbd>Ctrl+K</kbd></span></div>
          </div>
          <div class="help-card">
            <h4>핵심 재미 루프</h4>
            <ol class="loop-steps">
              <li><b>지도 출정</b>: 붉은 진군 화살표 인접 거점 클릭 → <code>출정</code> (불가사의 수도는 ◆ 마커!)</li>
              <li><b>상성 전투</b>: 적 예고 진형 확인 → <code>유리 ▲</code> 전술과 <code>R 공성</code>, 투지 100% <code>V 필살기</code>!</li>
              <li><b>함락 보상</b>: 전후 회담 → 포로 적장 등용(공격+4%) → 보물 상자 언박싱</li>
              <li><b>궁정·서사</b>: 최애 선물 1.8배 → <code>제2/3막 서사</code> → <code>침전 19+</code> (해독 영약 자동 방어!)</li>
              <li><b>계승</b>: 적통·사생아 교육 후 양위, 가보와 영구 갤러리는 계속 유지됩니다.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>`;
  }

  // 10. 타이틀 전용 영구 갤러리 모달
  if (m.type === 'meta_gallery') {
    const metSet = new Set(m.meta?.heroinesMet || []);
    const cgSet = new Set(m.meta?.nightCgs || []);
    return `
    <div class="modal-backdrop">
      <div class="cine-modal glass-4 meta-gallery-modal">
        <div class="mg-head">
          <div>
            <span class="cm-kicker">${ico('archive', 13)} 세이브 공유 영구 기록관</span>
            <h2>영구 갤러리 (인물 ${metSet.size}/10 · 침전 CG ${cgSet.size}/10)</h2>
          </div>
          <button class="btn ghost sm" data-act="close-meta-gallery">${ico('close', 14)} 닫기</button>
        </div>
        <div class="mg-grid">
          ${HEROINES.map((h) => {
            const met = metSet.has(h.id);
            const open = cgSet.has(h.id);
            return `
              <div class="mg-card ${met ? '' : 'locked'}">
                <img src="${window.ASSETS?.heroines?.[h.id] || ''}" alt="${esc(h.name)}" />
                <div class="mg-info">
                  <strong>${met ? esc(h.name) : '미조우'}</strong>
                  <span>${esc(NATIONS[h.nation].name)}</span>
                  ${open ? `<button class="btn gold sm" data-act="replay-cg" data-id="${h.id}">CG 회상</button>` : `<span class="xs muted">${met ? '침전 미해금' : '봉인'}</span>`}
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>
    </div>`;
  }

  return '';
}
