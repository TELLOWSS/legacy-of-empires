// 제국의 혈통 V2 — 1번 핵심 화면: 대륙 지도 · 출정 선언 · 내정 · 외교
import { NATIONS, CITIES, ROADS, ADJ } from '../data/world.js';
import { esc, getAttackableTargets, getOwnedCities } from '../engine/state.js';
import { canStartBattle } from '../engine/combat.js';

export function renderMapView(s, ui, ASSETS) {
  const pn = NATIONS[s.playerNation];
  const sel = s.cities[s.selectedCity] || s.cities[0];
  const selOwner = NATIONS[sel.owner];
  const isMine = sel.owner === s.playerNation;
  const attackable = getAttackableTargets(s, s.playerNation);
  const attackSet = new Set(attackable.map((x) => x.city.id));
  const selAttackInfo = attackable.find((x) => x.city.id === sel.id);
  const layer = ui.mapLayer || 'owner';

  const ownedCount = getOwnedCities(s, s.playerNation).length;

  // 도로 & 해상 항로 SVG
  const roadsSvg = ROADS.map(([a, b, kind]) => {
    const ca = CITIES[a], cb = CITIES[b];
    const oa = s.cities[a].owner, ob = s.cities[b].owner;
    const isFrontline = (oa === s.playerNation && attackSet.has(b)) || (ob === s.playerNation && attackSet.has(a));
    if (layer === 'trade') {
      const bothMineOrAlly = (oa === s.playerNation || s.nations[oa].ally) && (ob === s.playerNation || s.nations[ob].ally);
      return `<line x1="${ca.x}" y1="${ca.y}" x2="${cb.x}" y2="${cb.y}" stroke="${bothMineOrAlly ? '#ffdc7b' : 'rgba(220,210,190,0.22)'}" stroke-width="${bothMineOrAlly ? 3 : 1.5}" stroke-dasharray="${kind === 'sea' ? '6 6' : 'none'}"/>`;
    }
    if (isFrontline) {
      return `<line class="road-attack" x1="${ca.x}" y1="${ca.y}" x2="${cb.x}" y2="${cb.y}" stroke="#ff7c66" stroke-width="2.8" opacity="0.95"/>`;
    }
    return `<line x1="${ca.x}" y1="${ca.y}" x2="${cb.x}" y2="${cb.y}" stroke="${kind === 'sea' ? 'rgba(130,210,235,0.48)' : 'rgba(240,220,175,0.34)'}" stroke-width="${kind === 'sea' ? 1.8 : 1.5}" stroke-dasharray="${kind === 'sea' ? '5 6' : 'none'}"/>`;
  }).join('');

  // 거점 노드 SVG
  const nodesSvg = s.cities.map((sc) => {
    const c = CITIES[sc.id];
    const n = NATIONS[sc.owner];
    const mine = sc.owner === s.playerNation;
    const isSel = sc.id === sel.id;
    const canHit = attackSet.has(sc.id);
    const fill = layer === 'loyal'
      ? (sc.loyal < 42 ? '#ff695e' : sc.loyal < 68 ? '#f2ba54' : '#57d4a5')
      : n.color;
    const w = c.name.length * 14 + 34;

    return `<g class="city-node" role="button" tabindex="0" aria-label="${esc(c.name)} (${esc(n.name)})" transform="translate(${c.x},${c.y})" data-action="select-city" data-id="${c.id}">
      ${canHit ? `<circle class="pulse-ring" r="19" fill="none" stroke="#ff7c66" stroke-width="2"/>` : ''}
      <rect class="city-pill" x="${-w / 2}" y="-14" width="${w}" height="28" rx="5" fill="${isSel ? '#f4d590' : 'rgba(9,15,23,0.92)'}" stroke="${mine ? '#ffe399' : canHit ? '#ff7c66' : fill}" stroke-width="${isSel ? 3 : mine ? 2.4 : 1.3}"/>
      <path transform="translate(${13 - w / 2},0)" d="${c.capital ? 'M-7 5V-4H-4V-1H-2V-6H2V-1H4V-4H7V5Z' : 'M-5 0L0 -5L5 0L0 5Z'}" fill="${fill}" stroke="#0b1016" stroke-width="0.9"/>
      <text x="9" y="5" font-size="13" font-weight="700" text-anchor="middle" fill="${isSel ? '#1a1102' : '#fff3dc'}">${esc(c.name)}</text>
    </g>`;
  }).join('');

  // 우측 선택 거점 패널
  const selCheck = canStartBattle(s, sel.id);
  const foeNation = s.nations[sel.owner];
  const foeHeroine = s.heroines[sel.origin];
  const adjNames = ADJ[sel.id].map((e) => s.cities[e.to].name).join(' · ');

  let rightActions = '';
  if (isMine) {
    rightActions = `
      <div class="action-stack">
        <button class="btn-ghost" data-action="fortify" data-id="${sel.id}" ${s.dayAP <= 0 || s.gold < 350 ? 'disabled' : ''}><span>성곽 보수 · 민심 +6</span><small>금 350 · 낮 AP 1</small></button>
        <button class="btn-gold" data-action="pacify-merciful" data-id="${sel.id}" ${s.dayAP <= 0 || s.gold < 320 ? 'disabled' : ''}><span>민심 위무 · 반란 해소</span><small>금 320 · 낮 AP 1</small></button>
        <button class="btn-crimson" data-action="pacify-brutal" data-id="${sel.id}" ${s.dayAP <= 0 ? 'disabled' : ''}><span>군정 수탈 (금 +520)</span><small>민심↓ 경계↑</small></button>
      </div>`;
  } else {
    rightActions = `
      <div class="action-stack">
        <button class="btn-crimson" data-action="start-battle" data-id="${sel.id}" ${selCheck.ok ? '' : 'disabled'}>
          <span>${foeNation.ally ? '동맹국 (출정 불가)' : selAttackInfo ? `출정 · ${sel.name} 공략` : '인접 진격로 없음'}</span>
          <small>${selAttackInfo && !foeNation.ally ? '식량 850 · 낮 AP 1' : ''}</small>
        </button>
        <button class="btn-gold" data-action="envoy" data-id="${sel.owner}" ${s.dayAP <= 0 || s.gold < 380 || !foeNation.alive ? 'disabled' : ''}>
          <span>사절 파견 (${esc(selOwner.name)} 관계 +18)</span>
          <small>금 380 · 낮 AP 1</small>
        </button>
        ${foeNation.ally
          ? `<button class="btn-ghost" data-action="break-ally" data-id="${sel.owner}"><span>동맹 파기 (전쟁 재개)</span><small>명성 -8</small></button>`
          : `<button class="btn-ghost" data-action="alliance" data-id="${sel.owner}" ${s.dayAP <= 0 || s.gold < 450 || foeNation.relation < 78 ? 'disabled' : ''}><span>동맹 체결 (관계 78+ 필요)</span><small>현재 ${foeNation.relation}</small></button>`}
        <button class="btn-ghost" data-action="open-heroine" data-id="${foeHeroine.id}">
          <span>${foeHeroine.open ? `${esc(foeHeroine.name)} 만나러 가기` : `${esc(foeHeroine.name)} (점령/외교 60 해금)`}</span>
          <small>${foeHeroine.open ? '후궁·밀회' : '잠김'}</small>
        </button>
      </div>`;
  }

  return `
    <div class="map-grid">
      <div>
        <div class="map-panel">
          <div class="map-toolbar">
            <div class="layer-tabs">
              <button class="${layer === 'owner' ? 'active' : ''}" data-action="map-layer" data-layer="owner">세력 · 진격로</button>
              <button class="${layer === 'loyal' ? 'active' : ''}" data-action="map-layer" data-layer="loyal">민심 · 반란</button>
              <button class="${layer === 'trade' ? 'active' : ''}" data-action="map-layer" data-layer="trade">교역 · 동맹망</button>
            </div>
            <div class="muted" style="font-size:12px;">
              점령 거점 <b class="gold-text">${ownedCount} / 24</b> · 출정 가능 <b style="color:#ff9482;">${attackable.length}곳</b>
            </div>
          </div>
          <div class="map-viewport">
            <svg class="map-svg" viewBox="0 0 1000 480" style="background-image:url('${ASSETS.map}')" aria-label="유라시아 전략 지도">
              ${roadsSvg}
              ${nodesSvg}
            </svg>
          </div>
          <div class="map-legend">
            ${NATIONS.map((n) => `<span style="color:${n.color};">● ${n.name} (${s.cities.filter((c) => c.owner === n.id).length})</span>`).join('')}
            <span style="margin-left:auto;color:#ff9482;">- - 점멸선: 즉시 출정 가능</span>
          </div>
        </div>

        <div class="dom-bar">
          <button class="dom-card" data-action="recruit" ${s.dayAP <= 0 || s.gold < 480 || s.food < 380 ? 'disabled' : ''}>
            <b>⚔ 대대적 징병</b>
            <small>병력 +${Math.round(900 * pn.econ.recruit)}명 · 금 480 / 식량 380 · 낮 AP 1</small>
          </button>
          <button class="dom-card" data-action="farm" ${s.dayAP <= 0 || s.gold < 300 ? 'disabled' : ''}>
            <b>🌾 둔전 개간</b>
            <small>식량 +${Math.round(1350 * pn.econ.harvest)} · 금 300 · 낮 AP 1</small>
          </button>
          <button class="dom-card" data-action="trade" ${s.dayAP <= 0 || s.food < 500 ? 'disabled' : ''}>
            <b>💰 비단길 교역</b>
            <small>금 +${Math.round(780 * pn.econ.tax)} · 식량 500 · 낮 AP 1</small>
          </button>
          <div class="dom-card">
            <b>🏛 세율 방침</b>
            <div style="display:flex;gap:4px;margin-top:5px;">
              ${['감세', '표준', '증세'].map((lbl, i) => `<button style="flex:1;padding:4px 0;font-size:11px;${s.tax === i ? 'border-color:var(--gold-bright);background:#3a2d18;color:var(--gold-bright);' : ''}" data-action="set-tax" data-level="${i}">${lbl}</button>`).join('')}
            </div>
          </div>
        </div>
      </div>

      <aside>
        <div class="side-card">
          <div class="eyebrow">${esc(selOwner.name)} ${sel.capital ? '· 수도' : '· 거점'} · ${esc(sel.terrain)}</div>
          <h3>${esc(sel.name)}</h3>
          <div class="muted" style="font-size:12px;">연결로: ${esc(adjNames)}</div>
          <div class="kv-grid">
            <div class="kv"><span>성벽</span><b>${sel.wall} / ${sel.maxWall}</b></div>
            <div class="kv"><span>민심 / 반란</span><b>${sel.loyal} / ${sel.revolt}</b></div>
            <div class="kv"><span>경제 / 농업</span><b>${sel.econ} / ${sel.farm}</b></div>
            <div class="kv"><span>수비 세력 병력</span><b>${foeNation.troops.toLocaleString()}</b></div>
          </div>
          ${!isMine ? `<div style="font-size:12px;color:#d6cbb5;margin-bottom:6px;">외교 관계 <b class="gold-text">${foeNation.relation}</b> / 100 · 출신 귀부인 <b style="color:#ffaea2;">${esc(foeHeroine.name)}</b></div>` : ''}
          ${rightActions}
        </div>

        <div class="side-card">
          <div class="eyebrow">직전 계절 결산</div>
          ${s.lastLedger ? `
            <div class="kv-grid">
              <div class="kv"><span>세수</span><b>+${s.lastLedger.revenue.toLocaleString()}</b></div>
              <div class="kv"><span>수확</span><b>+${s.lastLedger.harvest.toLocaleString()}</b></div>
              <div class="kv"><span>군대 유지비</span><b>−${s.lastLedger.upkeep.toLocaleString()}</b></div>
              <div class="kv"><span>자연 충원</span><b>+${s.lastLedger.recruits.toLocaleString()}</b></div>
            </div>` : '<p class="muted" style="font-size:12px;margin:8px 0 0;">첫 계절이 끝나면 결산이 표시됩니다.</p>'}
          <div style="margin-top:10px;border-top:1px solid #2b2e35;padding-top:10px;">
            <button class="btn-crimson" style="width:100%;" data-action="go-tab" data-tab="court">🌙 오늘 밤 · 침전과 밀회 (밤 AP ${s.nightAP}/1)</button>
          </div>
        </div>
      </aside>
    </div>
  `;
}
