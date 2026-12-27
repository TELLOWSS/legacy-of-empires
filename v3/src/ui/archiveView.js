// 제국의 혈통 V3.0 — 서고 · 갤러리 · 19+ CG 리플레이 · 3채널 오디오 믹서 · 5턴 되감기 · 저장/복원
import { HEROINES } from '../data/heroines.js';
import { RELICS, RARITY_META } from '../data/relics.js';
import { NATIONS } from '../data/world.js';
import { esc, listSaves, loadMeta, APP_VERSION } from '../engine/state.js';
import { getLang, t } from '../data/i18n.js';
import { sound } from '../engine/audio.js';
import { getOrientMode, isFullscreenActive } from '../engine/platform.js';
import { ico } from './icons.js';

export function renderArchiveView(s) {
  const saves = listSaves();
  const meta = loadMeta();
  const metSet = new Set([...(s.gallery.heroinesMet || []), ...meta.heroinesMet]);
  const cgSet = new Set([...(s.gallery.nightCgs || []), ...meta.nightCgs]);
  const relicSet = new Set([...(s.collectedRelics || []), ...meta.collectedRelics]);
  const sub = s.archiveSub || 'gallery';
  const hasDedCg = (id) => Boolean(window.ASSETS?.cgs?.[id]);

  return `
  <section class="archive-view">
    <div class="subtab-bar glass-2">
      <button class="subtab ${sub === 'gallery' ? 'on' : ''}" data-act="archive-sub" data-sub="gallery">${ico('court', 14)} <span class="desk-only">${esc(t('tabGallery'))}</span><span class="mob-only-inline">갤러리</span> (${cgSet.size}/10)</button>
      <button class="subtab ${sub === 'museum' ? 'on' : ''}" data-act="archive-sub" data-sub="museum">${ico('chest', 14)} <span class="desk-only">${esc(t('tabMuseum'))}</span><span class="mob-only-inline">유물</span> (${relicSet.size}/${RELICS.length})</button>
      <button class="subtab ${sub === 'system' ? 'on' : ''}" data-act="archive-sub" data-sub="system">${ico('volume', 14)} <span class="desk-only">${esc(t('tabSystem'))}</span><span class="mob-only-inline">설정·저장</span></button>
    </div>

    ${sub === 'gallery' ? `
      <div class="archive-grid">
        <div class="panel-card glass-2">
          <h3>${ico('star', 16)} 10대 제국 여인 초상화 (${metSet.size}/10 · 세이브 공유 영구 해금)</h3>
          <div class="gallery-portraits">
            ${HEROINES.map((h) => {
              const met = metSet.has(h.id);
              return `
                <div class="gp-card ${met ? '' : 'locked'}">
                  <img src="${window.ASSETS?.heroines?.[h.id] || ''}" alt="${esc(h.name)}" loading="lazy" decoding="async" />
                  <div class="gp-meta">
                    <strong>${met ? esc(h.name) : '미조우'}</strong>
                    <span>${esc(NATIONS[h.nation].name)} · ${h.age}세</span>
                  </div>
                  ${!met ? `<div class="lock-veil">${ico('lock', 20)}</div>` : ''}
                </div>`;
            }).join('')}
          </div>
        </div>
        <div class="panel-card glass-2">
          <div class="panel-head-row">
            <h3>${ico('night', 16)} 비밀 침전 19+ 회상 CG (다시 보기 지원!)</h3>
            ${meta.favoriteTitleCg != null ? `<button class="btn ghost sm" data-act="reset-title-cg">${esc(t('resetTitleCg'))}</button>` : ''}
          </div>
          <div class="gallery-cgs">
            ${HEROINES.map((h) => {
              const open = cgSet.has(h.id);
              const src = window.ASSETS?.cgs?.[h.id] || window.ASSETS?.bg?.night || '';
              return `
                <div class="gcg-card ${open ? '' : 'locked'}">
                  <img src="${src}" alt="${esc(h.nightScene.title)}" loading="lazy" decoding="async" />
                  <div class="gcg-info">
                    <strong>${open ? esc(h.name) + ' · ' + esc(h.nightScene.title) : esc(h.name) + ' · 봉인된 밤'}</strong>
                    <span>${hasDedCg(h.id) ? '전용 원화 탑재' : '공용 밤무대 · 슬롯 대기'}</span>
                  </div>
                  ${open ? `<div class="gcg-actions">
                    <button class="btn gold sm" data-act="replay-cg" data-id="${h.id}">다시 보기</button>
                    <button class="btn ghost sm" data-act="set-title-cg" data-id="${h.id}">${meta.favoriteTitleCg === h.id ? '적용 중' : '타이틀 배경'}</button>
                  </div>` : `<div class="lock-veil">${ico('lock', 20)}</div>`}
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>
    ` : ''}

    ${sub === 'museum' ? `
      <div class="panel-card glass-2">
        <h3>${ico('chest', 16)} 유라시아 24대 보물 · 병기 · 가보 도감</h3>
        <div class="museum-grid">
          ${RELICS.map((r) => {
            const got = relicSet.has(r.id);
            const meta = RARITY_META[r.rarity];
            const icoUrl = got && window.ASSETS?.relics?.[r.id];
            return `
              <div class="museum-card ${got ? '' : 'locked'}" style="--rc:${meta.color}">
                <div class="mc-head">
                  ${icoUrl ? `<img class="relic-thumb sm" src="${icoUrl}" alt="${esc(r.name)}" loading="lazy" decoding="async" />` : `<span class="rarity-dot" style="background:${meta.color}"></span>`}
                  <strong>${got ? esc(r.name) : '미발견 유물'}</strong>
                  <span class="rarity-tag">${meta.label}</span>
                </div>
                <p class="muted sm">${got ? esc(r.desc) : `${esc(NATIONS[r.origin].name)} 권역 함락 시 출현`}</p>
              </div>`;
          }).join('')}
        </div>
      </div>
    ` : ''}

    ${sub === 'system' ? `
      <div class="sys-grid">
        <div class="panel-card glass-2">
          <div class="panel-head-row"><h3>${ico('volume', 16)} 3채널 오디오 믹서 &amp; ${esc(t('langLabel'))}</h3><span class="badge-gold">${APP_VERSION}</span></div>
          <div class="mixer-row">
            <label>${esc(t('orientLabel'))} (회전 잠금)</label>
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
          <div class="mixer-row">
            <label>${esc(t('langLabel'))} (Global Preview)</label>
            <button class="btn ghost sm" data-act="toggle-lang">${getLang() === 'en' ? 'English (EN) → KR' : '한국어 (KR) → EN'}</button>
          </div>
          <div class="mixer-row">
            <label>음소거 상태</label>
            <button class="btn ${sound.enabled ? 'gold' : 'ghost'} sm" data-act="toggle-audio">${sound.enabled ? ico('volume', 14) + ' ' + esc(t('muteOn')) : ico('mute', 14) + ' ' + esc(t('muteOff'))}</button>
          </div>
          <div class="mixer-row">
            <label>배경음악 (BGM) <span>${Math.round(sound.bgmVol * 100)}%</span></label>
            <input type="range" min="0" max="100" value="${Math.round(sound.bgmVol * 100)}" data-vol="bgm" />
          </div>
          <div class="mixer-row">
            <label>효과음 (SFX) <span>${Math.round(sound.sfxVol * 100)}%</span></label>
            <input type="range" min="0" max="100" value="${Math.round(sound.sfxVol * 100)}" data-vol="sfx" />
          </div>
          <div class="mixer-row">
            <label>인물 음성 <span>${Math.round(sound.voiceVol * 100)}%</span></label>
            <input type="range" min="0" max="100" value="${Math.round(sound.voiceVol * 100)}" data-vol="voice" />
          </div>
          <hr class="hairline" />
          <h3>${ico('court', 16)} ${esc(t('voicePreviewHead'))}</h3>
          ${(() => {
            const cueLbl = { home: '첫인사', captured: '포로 대면', talk: '접견', talk_a: '응답 A', talk_b: '응답 B' };
            const clips = Object.keys(window.BLOODLINE_AUDIO || {}).filter((k) => /^h\d+_/.test(k)).sort();
            const count = clips.length;
            return `
              <div class="voice-preview-grid">
                ${clips.map((key) => {
                  const m = /^h(\d+)_(.+)$/.exec(key);
                  const hName = HEROINES[Number(m[1])]?.name || '';
                  return `<button class="btn ghost sm" data-act="preview-voice" data-clip="${esc(key)}">${ico('volume', 13)} ${esc(hName)} · ${esc(cueLbl[m[2]] || m[2])}</button>`;
                }).join('')}
              </div>
              <p class="muted sm">AI로 제작한 음악 4곡과 인물 음성 ${count}개가 수록되어 있습니다. 대사 중에는 음악이 자동으로 작아집니다.</p>`;
          })()}
          <button class="btn gold sm" data-act="preview-conquest">요양 함락 · 연화와의 첫 대면 보기</button>
        </div>

        <div class="panel-card glass-2">
          <h3>${ico('undo', 16)} 5계절 되감기 (Rollback)</h3>
          <p class="muted sm">실수한 출정이나 밀회의 대가를 즉시 되돌립니다. 현재 보유 스냅샷: <strong>${s.rollbackStack?.length || 0} / 5</strong></p>
          <button class="btn gold" data-act="rollback-turn" ${(s.rollbackStack?.length || 0) === 0 ? 'disabled' : ''}>${ico('undo', 15)} 직전 계절로 되감기</button>
          <hr class="hairline" />
          <h3>${ico('save', 16)} 저장 슬롯 & JSON 백업</h3>
          <div class="slot-list">
            ${saves.map((sv, i) => `
              <div class="slot-row">
                <div>
                  <strong>${esc(sv.label)} ${sv.inBattle ? '<span class="badge-war">전투 중</span>' : ''}</strong>
                  <span class="${sv.corrupt ? 'warn-xs' : 'muted sm'}">${sv.corrupt ? `손상된 기록 (${esc(sv.error)})` : sv.empty ? '비어 있음' : `${esc(sv.nation)} · ${esc(sv.ruler)} (${esc(sv.when)}, 거점 ${sv.cities})`}</span>
                </div>
                <div class="slot-btns">
                  ${sv.corrupt ? `<button class="btn danger sm" data-act="delete-slot" data-key="${sv.key}">삭제</button>` : ''}
                  ${i > 0 ? `<button class="btn ghost sm" data-act="save-slot" data-slot="${i - 1}">저장</button>` : ''}
                  <button class="btn ghost sm" data-act="load-key" data-key="${sv.key}" ${sv.empty || sv.corrupt ? 'disabled' : ''}>불러오기</button>
                </div>
              </div>
            `).join('')}
          </div>
          <div class="io-btns">
            <button class="btn ghost sm" data-act="export-json">JSON 내보내기</button>
            <label class="btn ghost sm file-btn">JSON 불러오기<input type="file" id="inp-import-json" accept=".json" hidden /></label>
            <button class="btn danger sm" data-act="to-title">타이틀로</button>
          </div>
          ${meta.hallOfFame?.length ? `
            <hr class="hairline" />
            <h3>${ico('trophy', 16)} 명예의 전당 (최고 캠페인 기록)</h3>
            <div class="hof-list">
              ${meta.hallOfFame.map((e, idx) => `
                <div class="hof-row">
                  <span class="hof-rank">#${idx + 1}</span>
                  <strong>${esc(e.nation)} · ${esc(e.ruler)}</strong>
                  <span class="muted xs">${e.cities}거점 · 제${e.era}대</span>
                  <span class="badge-gold">${(e.score || 0).toLocaleString()}점</span>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      </div>
    ` : ''}
  </section>`;
}
