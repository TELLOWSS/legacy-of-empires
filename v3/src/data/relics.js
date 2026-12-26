// 제국의 혈통 V3.0 — 전리품 · 전설 병기 · 관능 선물 · 왕조 가보 · 암투 도구 (24종!)
export const RARITY_META = {
  common: { label: '명품', color: '#c4b08e', glow: 'rgba(196,176,142,0.35)' },
  rare: { label: '진품', color: '#6cb8ff', glow: 'rgba(108,184,255,0.42)' },
  epic: { label: '제국 보물', color: '#f2b84b', glow: 'rgba(242,184,75,0.52)' },
  legend: { label: '전설 유물', color: '#ff6e5e', glow: 'rgba(255,110,94,0.65)' },
};

// category: 'weapon' | 'gift' | 'heirloom' | 'tool'
export const RELICS = [
  // ① 병기 · 명마 (전장 장착)
  { id: 'wp_bow', name: '고려 각궁', cat: 'weapon', origin: 0, rarity: 'rare', effect: { volley: 0.16, atk: 0.06 }, desc: '화살비 +16%, 공격 +6%' },
  { id: 'wp_steed', name: '초원의 흑마', cat: 'weapon', origin: 1, rarity: 'legend', effect: { flank: 0.24, atk: 0.10 }, desc: '기병 우회 +24%, 공격 +10%' },
  { id: 'wp_mace', name: '철부도 중창', cat: 'weapon', origin: 2, rarity: 'epic', effect: { charge: 0.20, atk: 0.08 }, desc: '돌격 +20%, 공격 +8%' },
  { id: 'wp_damascus', name: '다마스쿠스 곡도', cat: 'weapon', origin: 5, rarity: 'legend', effect: { duel: 0.22, atk: 0.12 }, desc: '일기토 승률 +22%, 공격 +12%' },
  { id: 'wp_greekfire', name: '그리스의 불 화통', cat: 'weapon', origin: 7, rarity: 'legend', effect: { siege: 0.45, greekFire: true }, desc: '공성 +45% · 초록빛 화염 VFX 해금!' },
  { id: 'wp_excal', name: '성전사의 대검', cat: 'weapon', origin: 9, rarity: 'legend', effect: { duel: 0.28, atk: 0.14 }, desc: '일기토 +28%, 공격 +14%' },

  // ② 관능 · 궁중 선물 (히로인 취향 선물 시 욕망·신뢰 2배!)
  { id: 'gift_jade', name: '천년 비취 옥비녀', cat: 'gift', origin: 0, rarity: 'epic', favFor: 0, d: { desire: 16, trust: 18, guard: -18 }, desc: '서연 최애 선물 · 비취빛 고결함' },
  { id: 'gift_fur', name: '설산 은여우 모피', cat: 'gift', origin: 1, rarity: 'rare', favFor: 1, d: { desire: 18, trust: 14, guard: -16 }, desc: '아르나 최애 선물 · 야성적 품격' },
  { id: 'gift_seal', name: '적금 용문 인장', cat: 'gift', origin: 2, rarity: 'epic', favFor: 2, d: { desire: 15, trust: 20, guard: -22 }, desc: '연화 최애 선물 · 가문의 명예' },
  { id: 'gift_wine', name: '황실 매화주', cat: 'gift', origin: 3, rarity: 'common', favFor: 3, d: { desire: 20, trust: 12, guard: -12 }, desc: '소란 최애 선물 · 붉은 취기' },
  { id: 'gift_pearl', name: '흑진주 비파', cat: 'gift', origin: 4, rarity: 'rare', favFor: 4, d: { desire: 19, trust: 16, guard: -14 }, desc: '아야메 최애 선물 · 달빛 선율' },
  { id: 'gift_perfume', name: '사마르칸트 장미 향유', cat: 'gift', origin: 5, rarity: 'epic', favFor: 5, d: { desire: 24, trust: 12, guard: -14 }, desc: '샤리아 최애 선물 · 매혹의 향' },
  { id: 'gift_ruby_brooch', name: '루스 백담비·루비 브로치', cat: 'gift', origin: 6, rarity: 'epic', favFor: 6, d: { desire: 20, trust: 18, guard: -20 }, desc: '옐레나 최애 선물 · 얼음을 녹이는 홍옥' },
  { id: 'gift_emerald', name: '황후의 에메랄드 귀걸이', cat: 'gift', origin: 7, rarity: 'legend', favFor: 7, d: { desire: 24, trust: 20, guard: -22 }, desc: '테오도라 최애 선물 · 제국의 광채' },
  { id: 'gift_velvet_cloak', name: '비단길 딥그린 망토', cat: 'gift', origin: 8, rarity: 'rare', favFor: 8, d: { desire: 18, trust: 18, guard: -18 }, desc: '발레리아 최애 선물 · 기사의 격정' },
  { id: 'gift_sapphire', name: '로열 사파이어 티아라', cat: 'gift', origin: 9, rarity: 'legend', favFor: 9, d: { desire: 26, trust: 20, guard: -20 }, desc: '카밀라 최애 선물 · 왕실의 금지된 보석' },

  // ③ 왕조 가보 (세대 영구 상속)
  { id: 'hl_sillok', name: '봉인된 개경 실록', cat: 'heirloom', origin: 0, rarity: 'epic', bonus: { claim: 12, tax: 0.06 }, desc: '세대 계승 정통성 +12 · 세수 +6%' },
  { id: 'hl_paiza', name: '대칸의 황금 패자', cat: 'heirloom', origin: 1, rarity: 'legend', bonus: { claim: 18, tax: 0.08 }, desc: '세대 계승 정통성 +18 · 세수 +8%' },
  { id: 'hl_crown', name: '콘스탄티노플 황금 관', cat: 'heirloom', origin: 7, rarity: 'legend', bonus: { claim: 22, tax: 0.12 }, desc: '세대 계승 정통성 +22 · 세수 +12%' },
  { id: 'hl_orb', name: '서유럽 제국의 보주', cat: 'heirloom', origin: 9, rarity: 'legend', bonus: { claim: 24, tax: 0.14 }, desc: '세대 계승 정통성 +24 · 세수 +14%' },

  // ④ 비기 · 암투 도구 (1회성 전략)
  { id: 'tl_antidote', name: '만병 해독 영약', cat: 'tool', origin: 3, rarity: 'epic', desc: '독잔 암살 발동 시 자동 생존 · 신뢰 +12 역전!' },
  { id: 'tl_seal_fake', name: '비밀 위조 인장', cat: 'tool', origin: 5, rarity: 'rare', desc: '사용 시 궁정 소문 −40 즉시 소각' },
  { id: 'tl_incense', name: '침전의 붉은 최음 향로', cat: 'tool', origin: 5, rarity: 'epic', desc: '사용 시 열린 인연 전원 욕망 +12 · 소문 +18' },
  { id: 'tl_spyglass', name: '베네치아 첩보 망원경', cat: 'tool', origin: 8, rarity: 'rare', desc: '사용 시 전 세력 외교 +8 · 적 의도 간파 강화' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));
