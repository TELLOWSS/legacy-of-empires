// 제국의 혈통 V3.0 — 전리품 · 병기 장착 · 취향 선물 리액션 · 왕조 가보 · 해독 영약 엔진
import { RELICS, RELIC_BY_ID, RARITY_META } from '../data/relics.js';
import { HEROINES } from '../data/heroines.js';
import { clamp, pushLog, pushChronicle, grantAchievement, autoSave, recordMeta } from './state.js';
import { addMemory } from './relationship.js';
import { sound } from './audio.js';

export function addRelic(s, relicId) {
  if (!RELIC_BY_ID[relicId]) return;
  s.relics.push(relicId);
  if (!s.collectedRelics.includes(relicId)) s.collectedRelics.push(relicId);
  recordMeta('collectedRelics', relicId);
  if (s.collectedRelics.length >= 10) grantAchievement(s, 'ACH_RELIC_MASTER');
}

export function getEquippedWeaponBonus(s) {
  const w = RELIC_BY_ID[s.equippedWeapon];
  return w?.effect || {};
}

export function getHeirloomBonus(s) {
  let claim = 0, tax = 0;
  for (const id of new Set(s.relics)) {
    const r = RELIC_BY_ID[id];
    if (r?.cat === 'heirloom') {
      claim += r.bonus.claim || 0;
      tax += r.bonus.tax || 0;
    }
  }
  return { claim, tax };
}

// 거점 함락 시 문명권 특산 전리품 추첨 (미수집 아이템 우선!)
export function rollBattleLoot(s, originNationId) {
  const regional = RELICS.filter((r) => r.origin === originNationId);
  const uncollected = regional.filter((r) => !s.collectedRelics.includes(r.id));
  const pool = uncollected.length ? uncollected : regional.length ? regional : RELICS;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  addRelic(s, pick.id);
  sound.sfx('unbox');
  return pick;
}

export function equipWeapon(s, relicId) {
  const r = RELIC_BY_ID[relicId];
  if (!r || r.cat !== 'weapon' || !s.relics.includes(relicId)) return { ok: false, msg: '보유한 병기가 아닙니다.' };
  s.equippedWeapon = relicId;
  pushLog(s, `[${r.name}] 장착 완료! ${r.desc}`);
  sound.sfx('seal');
  autoSave(s);
  return { ok: true };
}

export function useTool(s, relicId) {
  const idx = s.relics.indexOf(relicId);
  const r = RELIC_BY_ID[relicId];
  if (idx < 0 || !r || r.cat !== 'tool') return { ok: false, msg: '사용할 수 있는 도구가 아닙니다.' };
  if (relicId === 'tl_antidote') return { ok: false, msg: '독잔 암살 위기가 발생하면 자동 발동합니다!' };

  s.relics.splice(idx, 1);
  if (relicId === 'tl_seal_fake') {
    s.scandalHeat = Math.max(0, s.scandalHeat - 40);
    pushLog(s, '비밀 위조 인장 사용 · 궁정 소문 −40 즉시 소각!');
  } else if (relicId === 'tl_incense') {
    s.heroines.filter((h) => h.open && !h.estranged).forEach((h) => { h.desire = clamp(h.desire + 12); });
    s.scandalHeat = clamp(s.scandalHeat + 18);
    pushLog(s, '침전의 붉은 최음 향로 · 열린 인연 전원 욕망 +12, 소문 +18!');
  } else if (relicId === 'tl_spyglass') {
    s.nations.forEach((n) => { if (n.id !== s.playerNation && n.alive) n.relation = clamp(n.relation + 8); });
    pushLog(s, '베네치아 첩보 망원경 · 전 세력 외교 관계 +8!');
  }
  sound.sfx('seal');
  autoSave(s);
  return { ok: true };
}

export const FAV_GIFT_MULT = 1.8;

export function giftHeroine(s, heroineId, relicId) {
  const idx = s.relics.indexOf(relicId);
  const r = RELIC_BY_ID[relicId];
  const h = s.heroines[heroineId];
  if (idx < 0 || !r || r.cat !== 'gift' || !h || !h.open || h.estranged) {
    return { ok: false, msg: '선물할 수 없는 상태입니다.' };
  }
  s.relics.splice(idx, 1);
  const isFav = r.favFor === heroineId;
  const mult = isFav ? FAV_GIFT_MULT : 1.0;
  const bDes = h.desire, bTru = h.trust, bGrd = h.guard;
  h.desire = clamp(h.desire + Math.round((r.d.desire || 14) * mult));
  h.trust = clamp(h.trust + Math.round((r.d.trust || 12) * mult));
  h.guard = clamp(h.guard + Math.round((r.d.guard || -12) * mult));
  const dDesire = h.desire - bDes;
  const dTrust = h.trust - bTru;
  const dGuard = h.guard - bGrd;

  const rivals = [];
  if (isFav) {
    s.heroines.forEach((o) => {
      if (o.id !== heroineId && (o.married || o.lover)) {
        o.jealousy = clamp(o.jealousy + 18);
        rivals.push(o.name);
      }
    });
  }

  const line = isFav
    ? `“어머… 이건 제가 평생 탐내던 ${r.name}이잖아요!” ${h.name}의 눈동자가 보석보다 뜨겁게 흔들렸다. 그녀가 보물을 내려놓기도 전에 먼저 당신의 목을 휘감았다.`
    : `${h.name}가 [${r.name}]을 받아 들며 옅은 미소를 지었다. “이 먼 곳의 보물을 제게 주시다니… 오늘 밤은 특별히 기억하죠.”`;

  addMemory(h, s, `[선물: ${r.name}] ${line}`);
  pushChronicle(s, 'court', `${h.name}에게 ${r.name}(${RARITY_META[r.rarity].label}) 선물!`);
  pushLog(s, `${h.name}에게 [${r.name}] 선물${isFav ? ` ★ 취향 저격 ${FAV_GIFT_MULT}배!` : ''} · 욕망 +${dDesire}, 신뢰 +${dTrust}`);
  sound.sfx('unbox');
  s.modal = {
    type: 'cine_moment',
    kind: isFav ? 'gift_fav' : 'gift',
    heroineId,
    title: isFav ? `취향 저격! 「${r.name}」` : `보물 선물 · 「${r.name}」`,
    setting: `${h.name}의 처소 · ${RARITY_META[r.rarity].label}`,
    text: line,
    deltas: { desire: dDesire, trust: dTrust, guard: dGuard },
    jealousNames: rivals,
    stamp: isFav ? '심장 저격' : '하사 완료',
  };
  autoSave(s);
  return { ok: true, isFav };
}
