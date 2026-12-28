// 제국의 혈통 V3.0 — 100vh 제로 스크롤 히어로 타이틀 (동방 6 · 서방 4 전 세력 대등 주인공!)
import { NATIONS } from '../data/world.js';
import { HEROINES } from '../data/heroines.js';
import { DIFFICULTIES } from '../data/events.js';
import { esc, listSaves, loadMeta, APP_VERSION } from '../engine/state.js';
import { getFactionGimmick } from '../engine/v6.js';
import { getLang, t, nationLabel, heroineLabel } from '../data/i18n.js';
import { sound } from '../engine/audio.js';
import { getOrientMode, isFullscreenActive } from '../engine/platform.js';
import { ico } from './icons.js';

export function renderTitleView(ui) {
  const picked = NATIONS[ui.pickNation] || NATIONS[0];
  const heroine = HEROINES[ui.pickNation] || HEROINES[0];
  const saves = listSaves().filter((x) => !x.empty && !x.corrupt);
  const meta = loadMeta();
  const orient = getOrientMode();
  const orientLbl = orient === 'portrait' ? t('orientPort') : orient === 'landscape' ? t('orientLand') : t('orientAuto');
  const fsOn = isFullscreenActive();
  const bgUrl = ui.favoriteTitleCg != null && window.ASSETS?.cgs?.[ui.favoriteTitleCg]
    ? window.ASSETS.cgs[ui.favoriteTitleCg]
    : (window.ASSETS?.bg?.title || '');
  const group = ui.titleRegion || 'east';
  const list = NATIONS.filter((n) => group === 'east' ? (n.region === 'east' || n.region === 'silk') : n.region === 'west');

  return `
  <section class="title-hero" style="--faction-accent:${picked.color}">
    <div class="title-bg" style="background-image:url('${bgUrl}')"></div>
    <div class="title-bg-tint"></div>
    <div class="title-vignette"></div>

    <div class="title-top">
      <div class="title-brand">
        <span class="title-eyebrow">${ico('compass', 12)} LEGACY OF EMPIRES · EURASIA ${APP_VERSION} (19+ ADULT)</span>
        <h1 class="title-logo">${esc(t('brandTitle'))}</h1>
        <p class="title-sub">${esc(t('brandSub'))}</p>
      </div>
      <div class="title-top-actions">
        <button class="btn gold sm" data-act="open-tut-guide">${ico('compass', 13)} 30초 입문</button>
        <button class="btn ghost sm" data-act="open-meta-gallery">${ico('archive', 13)} <span class="tact-full">${esc(t('metaGallery'))}</span><span class="tact-short">갤러리</span> (${meta.nightCgs.length}/10)</button>
        <button class="btn ghost sm" data-act="toggle-title-opts">${ico('scroll', 13)} <span class="tact-full">${esc(t('titleOpts'))}</span><span class="tact-short">설정</span></button>
        <button class="btn ghost sm" data-act="cycle-orient" title="${esc(t('orientLabel'))}: ${esc(orientLbl)}">${ico('rotate', 13)} ${esc(orientLbl)}</button>
        <button class="icon-btn" data-act="toggle-fullscreen" title="${esc(fsOn ? t('fsExit') : t('fsEnter'))}">${ico(fsOn ? 'exitFs' : 'fullscreen', 14)}</button>
        <button class="btn ghost sm" data-act="toggle-lang" title="KR / EN">${getLang() === 'en' ? 'EN' : 'KR'}</button>
        <button class="icon-btn" data-act="toggle-audio" title="소리 토글 (M)">${ico(sound.enabled ? 'volume' : 'mute', 14)}</button>
      </div>
    </div>

    <div class="title-center-stage">
      <div class="hero-faction-card glass-3">
        <div class="hero-portrait-frame">
          <img src="${window.ASSETS?.heroines?.[heroine.id] || ''}" alt="${esc(heroine.name)}" />
          <div class="hero-portrait-grad"></div>
          <span class="hero-region-pill">${picked.region === 'west' ? '서방·유럽' : picked.region === 'silk' ? '비단길' : '동방'}</span>
        </div>
        <div class="hero-faction-info">
          <div class="hero-crest-row">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="${picked.color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${picked.sealPath}"/></svg>
            <div>
              <h2>${esc(nationLabel(picked.id, picked.name))}</h2>
              <span class="muted">${esc(picked.rulerTitle)} · ${esc(picked.doctrine)}</span>
            </div>
          </div>
          <p class="hero-fantasy">“${esc(picked.fantasy)}”</p>
          <div class="hero-meta-grid">
            <div><span class="k">인연 인물</span><strong>${esc(heroineLabel(heroine.id, heroine.name))} (${heroine.age}세)</strong></div>
            <div><span class="k">주력 전술</span><strong>${esc(picked.bonusCmd)} ×${picked.bonusMult.toFixed(2)}</strong></div>
            <div><span class="k">초기 군비</span><strong>병력 ${picked.startTroops.toLocaleString()}</strong></div>
            <div><span class="k">고유 특성 · ${esc(getFactionGimmick(picked.id).name)}</span><strong class="gimmick-sm">${esc(getFactionGimmick(picked.id).short)}</strong></div>
          </div>
          <div class="hero-cta-row">
            <button class="btn gold lg pulse-btn" data-act="start-game">${ico('battle', 16)} ${esc(t('startBtn'))} — ${esc(nationLabel(picked.id, picked.name))}</button>
            <button class="btn ghost sm" data-act="open-tut-guide">${ico('compass', 14)} 30초 요약</button>
            ${saves.length ? `<button class="btn ghost lg continue-cta" data-act="continue-auto" data-key="${saves[0].key}">${ico('arrow', 15)} ${esc(t('continueBtn'))} · ${esc(saves[0].nation)}<span class="cont-when"> (${esc(saves[0].when)})</span></button>` : ''}
          </div>
        </div>
      </div>
    </div>

    ${ui.showTitleOpts ? `
      <div class="title-opts-bar glass-4">
        <div class="opt-field">
          <label>군주 이름</label>
          <input id="inp-ruler" type="text" maxlength="14" value="${esc(ui.rulerInput || picked.defaultRuler)}" placeholder="${esc(picked.defaultRuler)}" />
        </div>
        <div class="opt-field">
          <label>난이도</label>
          <div class="diff-pills">
            ${DIFFICULTIES.map((d) => `<button class="pill ${ui.pickDiff === d.id ? 'on' : ''}" data-act="pick-diff" data-id="${d.id}" title="${esc(d.desc)}">${esc(d.name)}</button>`).join('')}
          </div>
        </div>
      </div>
    ` : ''}

    <div class="title-deck-wrap">
      <div class="title-region-tabs">
        <button class="rtab ${group === 'east' ? 'on' : ''}" data-act="title-region" data-region="east">${esc(t('regionEast'))}</button>
        <button class="rtab ${group === 'west' ? 'on' : ''}" data-act="title-region" data-region="west">${esc(t('regionWest'))}</button>
      </div>
      <div class="title-deck">
        ${list.map((n) => `
          <button class="deck-card glass-2 ${ui.pickNation === n.id ? 'on' : ''}" style="--c:${n.color}" data-act="pick-nation" data-id="${n.id}">
            <div class="deck-top">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${n.color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${n.sealPath}"/></svg>
              <strong>${esc(nationLabel(n.id, n.name))}</strong>
            </div>
            <span class="deck-sub">${esc(n.doctrine)}</span>
            <span class="deck-heroine">${esc(heroineLabel(n.id, HEROINES[n.id].name))} · ${esc(n.bonusCmd)}</span>
          </button>
        `).join('')}
      </div>
    </div>

    <div class="title-footer">
      <span>${esc(t('footerNote'))}</span>
      <span>단축키: <kbd>1~5</kbd> 탭 · <kbd>P</kbd> 칙령 반자동 · <kbd>Space</kbd> 대사 · <kbd>M</kbd> 음소거</span>
    </div>
    ${!ui.ageConfirmed ? `
      <div class="modal-backdrop blackout" role="dialog" aria-modal="true" aria-label="19세 이상 성인 확인">
        <div class="std-modal glass-4 siege-modal" style="text-align:center;">
          <span class="cm-kicker warn" style="justify-content:center;">${ico('skull', 14)} ${esc(t('ageEyebrow'))}</span>
          <h2>${esc(t('ageTitle'))}</h2>
          <p class="cm-text">${esc(t('ageDesc'))}</p>
          <div class="cm-choices two" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <button class="btn gold lg" data-act="confirm-age">${esc(t('ageEnter'))}</button>
            <button class="btn ghost lg" data-act="leave-age">${esc(t('ageLeave'))}</button>
          </div>
          <span class="muted xs">등장인물은 전원 만 26~32세 성인이며, 기기 내 localStorage에 확인 상태가 저장됩니다.</span>
          <span class="muted xs">배경음악과 일부 한국어 대사에 AI 생성 음원을 사용했습니다.</span>
        </div>
      </div>
    ` : ''}
  </section>`;
}
