// 제국의 혈통 V2 — 5번 핵심 화면: 서고 · 명장면 CG 화랑 · 저장 슬롯 · 음향
import { HEROINES } from '../data/heroines.js';
import { esc, listSaves } from '../engine/state.js';
import { sound } from '../engine/audio.js';

export function renderArchiveView(s, ui, ASSETS) {
  const saves = listSaves();

  return `
    <div class="section-head"><h2>저장 및 음향 관리</h2><span class="muted" style="font-size:12px;">매 턴·주요 사건마다 자동 저장됩니다</span></div>
    <div class="map-grid" style="grid-template-columns:1.2fr 1fr;margin-bottom:26px;">
      <div class="side-card" style="margin:0;">
        <div class="eyebrow" style="margin-bottom:8px;">수동 슬롯 (3칸) & 백업</div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${saves.map((sv, idx) => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;background:#0c131c;border:1px solid #2e3239;border-radius:6px;flex-wrap:wrap;">
              <div>
                <b style="color:var(--gold-bright);font-size:13px;">${esc(sv.label)}</b>
                <div class="muted" style="font-size:11px;">${sv.empty ? '비어 있음' : `${esc(sv.nation)} 제${sv.era}대 ${esc(sv.ruler)} · ${esc(sv.when)} · 거점 ${sv.cities}`}</div>
              </div>
              <div style="display:flex;gap:5px;">
                ${idx > 0 ? `<button style="font-size:12px;padding:6px 10px;" class="btn-gold" data-action="save-slot" data-slot="${idx - 1}">저장</button>` : ''}
                ${!sv.empty ? `<button style="font-size:12px;padding:6px 10px;" class="btn-ghost" data-action="load-slot" data-key="${sv.key}">불러오기</button>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;">
          <button class="btn-ghost" data-action="export-json">JSON 파일 백업</button>
          <label class="btn-ghost" style="cursor:pointer;padding:9px 14px;border:1px solid #493f32;border-radius:6px;font-size:13px;">
            JSON 백업 복원
            <input type="file" accept=".json,application/json" style="display:none;" data-action="import-json" />
          </label>
          <button class="btn-crimson" data-action="go-title">처음 화면으로</button>
        </div>
      </div>

      <div class="side-card" style="margin:0;">
        <div class="eyebrow" style="margin-bottom:8px;">음향 설정 (순수 합성 오디오)</div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <label style="display:flex;align-items:center;justify-content:space-between;font-size:14px;">
            <span>배경음 · 효과음</span>
            <button data-action="toggle-audio" class="${sound.enabled ? 'btn-gold' : 'btn-ghost'}">${sound.enabled ? '켜짐' : '꺼짐'}</button>
          </label>
          <label style="display:flex;flex-direction:column;gap:6px;font-size:13px;">
            <span>마스터 음량 (${Math.round(sound.volume * 100)}%)</span>
            <input type="range" min="0" max="100" value="${Math.round(sound.volume * 100)}" data-action="audio-vol" style="width:100%;accent-color:var(--gold);" />
          </label>
          <div style="font-size:12px;color:var(--muted);line-height:1.6;">
            ※ 본 V2 에디션은 미확인 기존 RC1 원화 60장을 <b>100% 제거</b>하고, 자체 생성·검증된 신규 화풍의 클린 원화만 사용합니다.
          </div>
        </div>
      </div>
    </div>

    <div class="section-head"><h2>인물 초상 화랑 (${s.gallery.heroinesMet.length} / 6)</h2></div>
    <div class="gallery-grid" style="margin-bottom:26px;">
      ${HEROINES.map((h) => {
        const unlocked = s.gallery.heroinesMet.includes(h.id);
        return `<figure class="gallery-card ${unlocked ? '' : 'locked'}" style="margin:0;">
          <img class="portrait" src="${ASSETS.heroines[h.id]}" alt="${esc(h.name)}" />
          <figcaption><b>${esc(h.name)}</b> · ${esc(h.title)}</figcaption>
        </figure>`;
      }).join('')}
    </div>

    <div class="section-head"><h2>비밀 침전 · 19+ 명장면 CG (${s.gallery.nightCgs.length} / 6)</h2></div>
    <div class="gallery-grid">
      ${HEROINES.map((h) => {
        const unlocked = s.gallery.nightCgs.includes(h.id);
        const cg = ASSETS.cgs[h.id];
        return `<figure class="gallery-card ${unlocked ? '' : 'locked'}" style="margin:0;">
          <img src="${cg || ASSETS.heroines[h.id]}" alt="${esc(h.nightScene.title)}" style="${cg ? '' : 'object-position:center 18%;'}" />
          <figcaption>${unlocked ? `🔥 ${esc(h.nightScene.title)}` : `잠김 — ${esc(h.name)}와 비밀 침전 달성 시 해금`}</figcaption>
        </figure>`;
      }).join('')}
    </div>
  `;
}
