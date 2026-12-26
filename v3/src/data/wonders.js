// 제국의 혈통 V3.2 — 대유라시아 10대 불가사의 랜드마크 (수도 거점 점령 시 제국 전역 패시브 해금!)

export const WONDERS = [
  { cityId: 0, nation: 0, name: '봉인된 개경 실록각', bonus: { claim: 12, trustBonus: 4 }, desc: '세대 계승 정통성 +12 · 궁정 신뢰 상승 +4' },
  { cityId: 4, nation: 1, name: '대칸의 황금 게르', bonus: { flank: 0.14, recruit: 0.12 }, desc: '기병 우회 +14% · 계절 징병 +12%' },
  { cityId: 8, nation: 2, name: '중도 철갑 대제련소', bonus: { atk: 0.10, charge: 0.12 }, desc: '전군 공격 +10% · 정면 돌격 +12%' },
  { cityId: 12, nation: 3, name: '임안 강남 대서고', bonus: { tax: 0.16, food: 0.10 }, desc: '제국 세수 +16% · 식량 수확 +10%' },
  { cityId: 16, nation: 4, name: '교토 월영 온천궁', bonus: { desireBonus: 6, duel: 0.10 }, desc: '접견·야연 욕망 +6 · 일기토 +10%' },
  { cityId: 21, nation: 5, name: '사마르칸트 비단길 대시장', bonus: { tax: 0.22, allure: 0.10 }, desc: '제국 세수 +22% · 매혹 협상 +10%' },
  { cityId: 24, nation: 6, name: '키예프 백야 성당', bonus: { food: 0.15, winterSafe: true }, desc: '식량 수확 +15% · 설원 혹한 소모 면제' },
  { cityId: 28, nation: 7, name: '콘스탄티노플 하기아 소피아', bonus: { siege: 0.20, tax: 0.18, claim: 15 }, desc: '공성 +20% · 세수 +18% · 정통성 +15' },
  { cityId: 32, nation: 8, name: '부다 붉은 고딕 성탑', bonus: { atk: 0.08, defBonus: 0.10 }, desc: '공격 +8% · 방진 방어력 +10%' },
  { cityId: 36, nation: 9, name: '파리 왕실 스테인드 대성당', bonus: { claim: 20, duel: 0.16, desireBonus: 5 }, desc: '정통성 +20 · 일기토 +16% · 욕망 +5' },
];

export const WONDER_BY_CITY = Object.fromEntries(WONDERS.map((w) => [w.cityId, w]));

export function computeWonderBonuses(s) {
  const out = { tax: 0, food: 0, atk: 0, flank: 0, charge: 0, siege: 0, duel: 0, recruit: 0, claim: 0, allure: 0, desireBonus: 0, trustBonus: 0, defBonus: 0, winterSafe: false, owned: [] };
  const levels = s.wonderLevels || {};
  for (const w of WONDERS) {
    if (s.cities[w.cityId]?.owner === s.playerNation) {
      const lv = Math.max(1, Math.min(3, levels[w.cityId] || 1));
      const mult = 1 + (lv - 1) * 0.45;
      out.owned.push({ ...w, level: lv });
      for (const [k, v] of Object.entries(w.bonus)) {
        if (k === 'winterSafe') out.winterSafe = true;
        else out[k] = (out[k] || 0) + (typeof v === 'number' ? v * mult : v);
      }
    }
  }
  return out;
}
