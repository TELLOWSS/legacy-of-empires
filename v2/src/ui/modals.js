// 제국의 혈통 V2.5 — 풀스크린 반응형 시네마틱 컷신 모달 (밀당/야연/밀약/19+침전/혼례/탄생/성문회담/스캔들/계승내전)
import { NATIONS } from '../data/world.js';
import { HEROINES } from '../data/heroines.js';
import { SCANDAL_TEMPLATES, SEASON_EVENTS } from '../data/events.js';
import { BANTER_SCENES } from '../engine/relationship.js';
import { esc } from '../engine/state.js';

const STAT_LABEL = {
  desire: ['욕망', 'pos-hot'],
  trust: ['신뢰', 'pos-trust'],
  guard: ['경계', 'neg-guard'],
  jealousy: ['질투', 'neg-jeal'],
  prestige: ['명성', 'pos-gold'],
  scandal: ['소문', 'neg-jeal'],
  heat: ['소문', 'neg-jeal'],
};

function renderDeltas(deltas) {
  if (!deltas) return '';
  const html = Object.entries(deltas)
    .filter(([k, v]) => v !== 0 && STAT_LABEL[k])
    .map(([k, v]) => {
      const meta = STAT_LABEL[k];
      const good = (k === 'guard' || k === 'jealousy' || k === 'scandal' || k === 'heat') ? v < 0 : v > 0;
      return `<span class="delta-chip ${good ? 'good' : 'warn'}">${meta[0]} ${v > 0 ? `+${v}` : v}</span>`;
    }).join('');
  return html ? `<div class="delta-row">${html}</div>` : '';
}

const MODAL_MOTIF_FX = { 0: 'fx-dust', 1: 'fx-embers', 2: 'fx-sparks', 3: 'fx-rain', 4: 'fx-petals', 5: 'fx-incense' };

export function renderModal(s, ASSETS) {
  const m = s.modal;
  if (!m) return '';

  // A) 사적 접견 & 비밀 야연 — 인터랙티브 2분기 시네마틱 밀당!
  if (m.type === 'cine_banter') {
    const h = s.heroines[m.heroineId];
    const tpl = HEROINES[m.heroineId];
    const sc = BANTER_SCENES[m.heroineId]?.[m.kind];
    const isFeast = m.kind === 'feast';
    const bg = isFeast ? (ASSETS.cgs[h.id] || ASSETS.war) : ASSETS.war;
    const fxCls = isFeast ? 'fx-petals' : (MODAL_MOTIF_FX[h.id] || 'fx-dust');
    const showInset = !isFeast || !ASSETS.cgs[h.id];

    return `
      <div class="modal-backdrop">
        <div class="drama-modal cine-enter ${isFeast ? 'cine-feast' : 'cine-talk'}" style="--accent:${tpl.accent};">
          <div class="drama-canvas kenburns ${isFeast ? 'warm-flush' : ''}" style="background-image:url('${bg}')">
            <div class="fx-layer ${fxCls}" aria-hidden="true"></div>
            <div class="spark-layer"></div>
            ${showInset ? `<img class="drama-portrait-inset cine-zoom-in" src="${ASSETS.heroines[h.id]}" alt="${esc(h.name)}" />` : ''}
            <div class="drama-copy">
              <div class="cine-tag ${isFeast ? 'crimson' : 'gold'}">
                ${isFeast ? '🍷 비밀 야연 · 시네마틱' : '🕯 사적 접견 · 밀당 장면'}
                ${m.mood ? ` · ${esc(m.mood)}` : ''}
              </div>
              <div class="eyebrow">${esc(sc.setting)}</div>
              <h2>${esc(h.name)}${m.loverUp ? ' — 연인 성사!' : ''}</h2>
              <p class="cine-text">${esc(m.step === 0 ? sc.prompt : m.reply)}</p>
              ${m.step === 1 ? renderDeltas(m.deltas) : ''}
              ${m.jealousNames?.length ? `<div class="jealous-alert">⚠ 질투 파동: ${esc(m.jealousNames.join(' · '))}의 심기가 날카로워졌다 (+14)</div>` : ''}
            </div>
          </div>
          <div class="drama-choices">
            ${m.step === 0 ? `
              <button class="btn-crimson" data-action="banter-choice" data-hid="${h.id}" data-kind="${m.kind}" data-pick="a">
                <b>${esc(sc.a.label)}</b>
                <small>[${esc(sc.a.mood)}] 욕망 ${sc.a.d.desire > 0 ? `+${sc.a.d.desire}` : sc.a.d.desire} · 신뢰 ${sc.a.d.trust > 0 ? `+${sc.a.d.trust}` : sc.a.d.trust}</small>
              </button>
              <button class="btn-gold" data-action="banter-choice" data-hid="${h.id}" data-kind="${m.kind}" data-pick="b">
                <b>${esc(sc.b.label)}</b>
                <small>[${esc(sc.b.mood)}] 욕망 ${sc.b.d.desire > 0 ? `+${sc.b.d.desire}` : sc.b.d.desire} · 신뢰 ${sc.b.d.trust > 0 ? `+${sc.b.d.trust}` : sc.b.d.trust}</small>
              </button>
            ` : `
              <button class="btn-gold" data-action="close-modal">
                <b>${m.loverUp ? '✨ 연인의 이름을 가슴에 새기고 물러난다' : '여운을 남기고 물러난다'}</b>
                <small>현재 욕망 ${h.desire} · 신뢰 ${h.trust} · 경계 ${h.guard}</small>
              </button>
            `}
          </div>
        </div>
      </div>
    `;
  }

  // B) 황금 밀약 / 정실 책봉 / 후계자 탄생 시네마틱 (인장 스탬프 애니메이션!)
  if (m.type === 'cine_moment') {
    const h = s.heroines[m.heroineId];
    const isRoyal = m.kind === 'marry' || m.kind === 'child';
    const isDark = m.kind === 'bastard';
    const bg = isRoyal ? ASSETS.title : ASSETS.war;

    return `
      <div class="modal-backdrop">
        <div class="drama-modal cine-enter ${isDark ? 'cine-dark' : 'cine-royal'}">
          <div class="drama-canvas kenburns" style="background-image:url('${bg}')">
            <div class="fx-layer ${isRoyal ? 'fx-petals-gold' : 'fx-embers'}" aria-hidden="true"></div>
            <img class="drama-portrait-inset cine-zoom-in" src="${ASSETS.heroines[h.id]}" alt="${esc(h.name)}" />
            <div class="seal-stamp ${isDark ? 'stamp-crimson' : 'stamp-gold'}">${esc(m.stamp || '인장')}</div>
            <div class="drama-copy">
              <div class="eyebrow">${esc(m.setting)}</div>
              <h2>${esc(m.title)}</h2>
              <p class="cine-text">${esc(m.text)}</p>
              ${renderDeltas(m.deltas)}
              ${m.jealousNames?.length ? `<div class="jealous-alert">⚡ 궁정 파동: ${esc(m.jealousNames.join(' · '))}의 질투 폭발 (+32)</div>` : ''}
            </div>
          </div>
          <div class="drama-choices">
            <button class="btn-gold" data-action="close-modal">
              <b>${m.kind === 'child' || m.kind === 'bastard' ? '왕좌·계승 기록에 새기다' : '돌아가기'}</b>
              <small>Enter / 클릭으로 닫기</small>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // C) 정복 직후 성문 앞 전후 회담
  if (m.type === 'capture') {
    const h = s.heroines[m.heroineId];
    const tpl = HEROINES[m.heroineId];
    const city = s.cities[m.cityId];
    return `
      <div class="modal-backdrop">
        <div class="drama-modal cine-enter">
          <div class="drama-canvas kenburns" style="background-image:url('${ASSETS.war}')">
            <div class="fx-layer fx-embers" aria-hidden="true"></div>
            <img class="drama-portrait-inset cine-zoom-in" src="${ASSETS.heroines[h.id]}" alt="${esc(h.name)}" />
            <div class="spark-layer"></div>
            <div class="drama-copy">
              <div class="badge-19" style="margin-bottom:10px;">성문 함락 · 전리품 금 +${m.lootGold.toLocaleString()}${m.foeDestroyed ? ' · 적국 멸망!' : ''}</div>
              <div class="eyebrow">${esc(city.name)} 성 앞 · ${esc(NATIONS[h.origin].name)} 출신</div>
              <h2>${esc(h.name)}와의 첫 대면</h2>
              <p class="cine-text">${esc(tpl.firstCaptured)}</p>
            </div>
          </div>
          <div class="drama-choices">
            <button class="btn-crimson" data-action="pact-choice" data-hid="${h.id}" data-choice="brutal">
              <b>⚔ 냉혹한 군정 수탈</b>
              <small>금 +600 · 욕망 +8(애증) · 경계 +24 · 반란 위험↑</small>
            </button>
            <button class="btn-gold" data-action="pact-choice" data-hid="${h.id}" data-choice="bargain">
              <b>💎 가문 인장과 밤의 밀약</b>
              <small>금 +250 · 욕망 +16 · 신뢰 +10 · 경계 -10</small>
            </button>
            <button class="btn-ghost" data-action="pact-choice" data-hid="${h.id}" data-choice="respect">
              <b>🕯 자존심을 지키는 약조 (금 300)</b>
              <small>신뢰 +22 · 욕망 +12 · 경계 -22 · 민심 안정</small>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // D) 19+ 비밀 침전 (암전 커튼 와이프 + 전용 CG + 2단계 관능 분기!)
  if (m.type === 'night') {
    const h = s.heroines[m.heroineId];
    const tpl = HEROINES[m.heroineId];
    const ns = tpl.nightScene;
    const dedicatedCg = ASSETS.cgs[h.id];
    const bodyText = m.step === 0
      ? ns.intro
      : (m.style === 'wild' ? ns.wildText : ns.tenderText);

    return `
      <div class="modal-backdrop">
        <div class="drama-modal cine-night-blackout" style="border-color:#d9786b;">
          <div class="curtain-wipe" aria-hidden="true"><span>등불이 꺼진다…</span></div>
          <div class="drama-canvas kenburns candle-flicker ${dedicatedCg ? '' : 'ambient-portrait'}" style="background-image:url('${dedicatedCg || ASSETS.night}')">
            <div class="fx-layer fx-embers" aria-hidden="true"></div>
            ${!dedicatedCg ? `<img class="drama-portrait-inset cine-zoom-in" src="${ASSETS.heroines[h.id]}" alt="${esc(h.name)}" />` : ''}
            <div class="spark-layer"></div>
            <div class="drama-copy">
              <div class="badge-19" style="margin-bottom:10px;">19+ 비밀 침전 · ${esc(ns.setting)}</div>
              <div class="eyebrow" style="color:#ffaea2;">${esc(h.name)} · ${esc(tpl.motif)}${m.loverUp ? ' · ✨ 연인 성사!' : ''}</div>
              <h2>${esc(ns.title)}</h2>
              <p class="cine-text">${esc(bodyText)}</p>
              ${m.step === 1 ? renderDeltas(m.deltas) : ''}
              ${m.rivals?.length ? `<div class="jealous-alert">⚠ 문밖의 시선: ${esc(m.rivals.join(' · '))}의 질투가 타오른다!</div>` : ''}
            </div>
          </div>
          <div class="drama-choices">
            ${m.step === 0 ? `
              <button class="btn-crimson" data-action="night-choose" data-hid="${h.id}" data-style="wild">
                <b>🔥 ${esc(ns.wildChoice)}</b>
                <small>욕망 +20 · 경계 +6 · 소문 +26 · 타인 질투↑↑</small>
              </button>
              <button class="btn-gold" data-action="night-choose" data-hid="${h.id}" data-style="tender">
                <b>🕯 ${esc(ns.tenderChoice)}</b>
                <small>신뢰 +16 · 욕망 +13 · 경계 -12 · 소문 +14</small>
              </button>
            ` : `
              <button class="btn-gold" data-action="close-modal">
                <b>새벽을 맞이한다</b>
                <small>현재 욕망 ${h.desire} · 신뢰 ${h.trust} · 궁정 소문 ${s.scandalHeat}/100</small>
              </button>
            `}
          </div>
        </div>
      </div>
    `;
  }

  // E) 궁중 스캔들 / 질투 칼날 / 독잔 배신
  if (m.type === 'scandal') {
    const d = m.data;
    const tpl = SCANDAL_TEMPLATES.find((x) => x.id === d.kind);
    let body = '', hImg = ASSETS.heroines[0], buttons = '';

    if (d.kind === 'rumor') {
      const h = s.heroines[d.heroineId];
      hImg = ASSETS.heroines[h.id];
      body = tpl.body(h.name);
      buttons = tpl.choices.map((c) => `<button class="${c.key === 'public' ? 'btn-crimson' : c.key === 'bribe' ? 'btn-gold' : 'btn-ghost'}" data-action="resolve-scandal" data-choice="${c.key}"><b>${esc(c.label)}</b><small>${esc(c.desc)}</small></button>`).join('');
    } else if (d.kind === 'jealousy') {
      const r = s.heroines[d.rivalId], t = s.heroines[d.targetId];
      hImg = ASSETS.heroines[r.id];
      body = tpl.body(r.name, t.name);
      buttons = tpl.choices.map((c) => {
        const lbl = typeof c.label === 'function' ? c.label(r.name, t.name) : c.label;
        return `<button class="${c.key === 'command' ? 'btn-gold' : 'btn-crimson'}" data-action="resolve-scandal" data-choice="${c.key}"><b>${esc(lbl)}</b><small>${esc(c.desc)}</small></button>`;
      }).join('');
    } else {
      const h = s.heroines[d.heroineId];
      hImg = ASSETS.heroines[h.id];
      body = tpl.body(h.name);
      buttons = tpl.choices.map((c) => `<button class="${c.key === 'confront' ? 'btn-gold' : c.key === 'overpower' ? 'btn-crimson' : 'btn-ghost'}" data-action="resolve-scandal" data-choice="${c.key}"><b>${esc(c.label)}</b><small>${esc(c.desc)}</small></button>`).join('');
    }

    return `
      <div class="modal-backdrop">
        <div class="drama-modal cine-enter cine-danger" style="border-color:#c874f0;">
          <div class="drama-canvas kenburns" style="background-image:url('${ASSETS.war}')">
            <div class="fx-layer fx-sparks" aria-hidden="true"></div>
            <img class="drama-portrait-inset cine-zoom-in" src="${hImg}" alt="궁중 사건" />
            <div class="drama-copy">
              <div class="badge-19" style="margin-bottom:10px;border-color:#c874f0;background:rgba(70,22,88,0.75);">궁중 암투 · 치정 위기</div>
              <h2>${esc(tpl.title)}</h2>
              <p class="cine-text">${esc(body)}</p>
            </div>
          </div>
          <div class="drama-choices">${buttons}</div>
        </div>
      </div>
    `;
  }

  // F) 계절 이벤트
  if (m.type === 'event') {
    const ev = SEASON_EVENTS.find((x) => x.id === m.eventId);
    return `
      <div class="modal-backdrop">
        <div class="drama-modal cine-enter">
          <div class="drama-canvas kenburns" style="background-image:url('${ASSETS.title}')">
            <div class="fx-layer fx-dust" aria-hidden="true"></div>
            <div class="drama-copy">
              <div class="eyebrow">계절의 사건</div>
              <h2>${esc(ev.title)}</h2>
              <p class="cine-text">${esc(ev.body)}</p>
            </div>
          </div>
          <div class="drama-choices">
            ${ev.choices.map((c) => `<button class="btn-gold" data-action="season-event" data-eid="${ev.id}" data-choice="${c.key}"><b>${esc(c.label)}</b><small>${esc(c.desc)}</small></button>`).join('')}
          </div>
        </div>
      </div>
    `;
  }

  // G) 피의 왕좌 (계승 내전)
  if (m.type === 'throne') {
    const { heir, rival } = m.data;
    return `
      <div class="modal-backdrop">
        <div class="drama-modal cine-enter cine-danger" style="border-color:var(--crimson);">
          <div class="drama-canvas kenburns" style="background-image:url('${ASSETS.title}')">
            <div class="fx-layer fx-embers" aria-hidden="true"></div>
            <div class="spark-layer"></div>
            <div class="drama-copy">
              <div class="badge-19" style="margin-bottom:10px;">피의 왕좌 · 세대 계승</div>
              <div class="eyebrow">제${s.era}대 ${esc(s.ruler.name)} (${Math.floor(s.ruler.age)}세)</div>
              <h2>${rival ? `${esc(heir.name)} vs ${esc(rival.name)}` : `${esc(heir?.name || '방계 후계자')} 등극 전야`}</h2>
              <p class="cine-text">${rival
                ? `늙은 군주의 시대가 저물며, 두 후계자 파벌이 밤마다 칼을 갈고 있습니다. 피를 보지 않고 왕좌를 넘길 것인가, 아니면 숙청과 내전으로 제국의 질서를 세울 것인가.`
                : `후계자의 시대가 열렸습니다. 선대가 이룬 영토와 업보를 짊어진 채 제${s.era + 1}대 왕조를 시작하십시오.`}</p>
            </div>
          </div>
          <div class="drama-choices">
            ${rival ? `
              <button class="btn-gold" data-action="exec-succession" data-mode="peace" data-heir="${heir.id}" data-rival="${rival.id}" ${s.gold < 750 ? 'disabled' : ''}>
                <b>분봉과 타협 (금 750)</b><small>안정 +8 · 유혈 사태 회피</small>
              </button>
              <button class="btn-crimson" data-action="exec-succession" data-mode="purge" data-heir="${heir.id}" data-rival="${rival.id}">
                <b>반대파 야간 숙청</b><small>병력 보존 · 안정 -14 · 명성 -6</small>
              </button>
              <button class="btn-crimson" data-action="exec-succession" data-mode="civilwar" data-heir="${heir.id}" data-rival="${rival.id}">
                <b>피의 내전 결전</b><small>병력 14~30% 손실 · 안정 -20 · 패왕의 즉위</small>
              </button>
            ` : `
              <button class="btn-gold" data-action="exec-succession" data-mode="peace" data-heir="${heir?.id ?? ''}" data-rival="">
                <b>제${s.era + 1}대 즉위 선포</b><small>새로운 궁중 인연과 정복이 시작됩니다</small>
              </button>
            `}
          </div>
        </div>
      </div>
    `;
  }

  // H) 왕조 대업 달성 / 패배
  if (m.type === 'victory' || m.type === 'defeat') {
    const isWin = m.type === 'victory';
    return `
      <div class="modal-backdrop">
        <div class="drama-modal cine-enter" style="border-color:${isWin ? 'var(--gold-bright)' : 'var(--crimson)'};">
          <div class="drama-canvas kenburns" style="background-image:url('${isWin ? ASSETS.title : ASSETS.field}')">
            <div class="fx-layer ${isWin ? 'fx-petals-gold' : 'fx-embers'}" aria-hidden="true"></div>
            <div class="spark-layer"></div>
            <div class="drama-copy">
              <div class="eyebrow">${isWin ? '천하의 기억 · 대업 달성' : '왕조의 황혼'}</div>
              <h2>${isWin ? m.goals.map((g) => g.title).join(' · ') : '모든 성문이 닫혔습니다'}</h2>
              <p class="cine-text">${isWin ? '역사는 당신의 칼과 밤을 영원히 기록할 것입니다. 이대로 대업을 계속 이어 가시겠습니까?' : esc(s.endReason)}</p>
            </div>
          </div>
          <div class="drama-choices">
            ${isWin
              ? `<button class="btn-gold" data-action="close-modal"><b>계속 정복하기</b><small>남은 대업과 후대를 이어 갑니다</small></button>`
              : `<button class="btn-gold" data-action="go-title"><b>새 왕조 시작</b><small>처음 화면으로 이동합니다</small></button>`}
          </div>
        </div>
      </div>
    `;
  }

  return '';
}
