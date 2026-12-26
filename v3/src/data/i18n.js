// 제국의 혈통 V3.7 — 글로벌 Steam용 KR / EN i18n 레이어 (전 핵심 UI · 세력명 · 인물명 · 칙령 · 전투 지원)
const LANG_KEY = 'bloodline_v3_lang';

const NATION_EN = ['Goryeo', 'Mongol', 'Jin', 'Southern Song', 'Japan', 'Khwarazm', 'Kievan Rus', 'Byzantium', 'Hungary', 'France'];
const HEROINE_EN = ['Seoyeon', 'Arna', 'Yeonhwa', 'Soran', 'Ayame', 'Sharia', 'Yelena', 'Theodora', 'Valeria', 'Camilla'];

const DICT = {
  ko: {
    brandTitle: '제국의 혈통',
    brandSub: '동방에서 유럽까지 — 10대 제국 · 40거점 · 10인의 치명적 권력자',
    ageEyebrow: '19+ ADULT ONLY · 성인 전용 작품',
    ageTitle: '만 19세 이상 연령 확인',
    ageDesc: '본 작품 「제국의 혈통」은 성인 간 합의된 관능 로맨스·궁중 치정·배신·전쟁 서사를 다루는 성인 전용(19+) 전략 시뮬레이션입니다. 만 19세 이상 성인만 입장할 수 있습니다.',
    ageEnter: '만 19세 이상 · 입장',
    ageLeave: '나가기',
    continueBtn: '이어하기',
    metaGallery: '영구 갤러리',
    titleOpts: '세부 설정',
    startBtn: '패업 시작',
    regionEast: '동방 · 비단길 (6)',
    regionWest: '러시아 · 비잔티움 · 유럽 (4)',
    navMap: '지도',
    navBattle: '전투',
    navCourt: '궁정',
    navDynasty: '혈통·창고',
    navArchive: '서고',
    apManual: '칙령',
    apDecree: '반자동',
    apWatch: '오토',
    nextSeason: '다음 계절',
    toCourt: '밤의 궁정으로 →',
    recruit: '징병',
    farm: '둔전',
    trade: '교역',
    tax: '세율',
    taxLow: '하',
    taxMid: '중',
    taxHigh: '상',
    diploBtn: '외교·첩보',
    revealWest: '서방 정찰',
    allOpen: '전역 해방',
    attackBtn: '출정',
    fortifyBtn: '성곽 보수',
    retreatBtn: '퇴각',
    speedBtn: '배속',
    talk: '심야 접견',
    feast: '밀실 야연',
    bribe: '황금 밀약',
    night: '침전 19+ 밀회',
    marry: '정실 책봉',
    conceive: '후계자 잉태',
    banquet: '황실 대연회',
    giftHead: '보물창고 선물하기',
    memHead: '기억된 밀회 기록',
    promiseTitle: '고유 서약 결단',
    rivalBadge: '숙적',
    langLabel: '언어',
    decreeTitle: '군주 칙령 반자동 & 감상 오토',
    decreeManual: '수동 지휘',
    decreeSemi: '칙령 반자동 ★',
    decreeWatch: '감상 오토',
    closeBtn: '닫기',
    applyClose: '설정 적용하고 돌아가기',
    footerNote: '19+ 성인 전용 정복 · 치정 · 관능 드라마 (Steam PC · Mobile PWA V3.7)',
  },
  en: {
    brandTitle: 'Legacy of Empires',
    brandSub: 'East Asia to Europe — 10 Empires · 40 Strongholds · 10 Sovereign Heroines',
    ageEyebrow: '19+ ADULT ONLY · MATURE DRAMA',
    ageTitle: 'Age Verification (19+)',
    ageDesc: 'Legacy of Empires is an adult-only (19+) strategy simulation featuring consensual sensual romance, court intrigue, jealousy, betrayal, and conquest. All characters are adults aged 26–32.',
    ageEnter: 'I am 19+ · Enter',
    ageLeave: 'Exit',
    continueBtn: 'Continue',
    metaGallery: 'Gallery',
    titleOpts: 'Options',
    startBtn: 'Begin Conquest',
    regionEast: 'East & Silk Road (6)',
    regionWest: 'Rus · Byzantium · Europe (4)',
    navMap: 'Map',
    navBattle: 'Battle',
    navCourt: 'Court',
    navDynasty: 'Dynasty',
    navArchive: 'Archive',
    apManual: 'Decree',
    apDecree: 'Semi-Auto',
    apWatch: 'Watch',
    nextSeason: 'Next Season',
    toCourt: 'Night Court →',
    recruit: 'Levy',
    farm: 'Farm',
    trade: 'Trade',
    tax: 'Tax',
    taxLow: 'Low',
    taxMid: 'Mid',
    taxHigh: 'High',
    diploBtn: 'Diplomacy',
    revealWest: 'Scout West',
    allOpen: 'Map Open',
    attackBtn: 'Attack',
    fortifyBtn: 'Fortify',
    retreatBtn: 'Retreat',
    speedBtn: 'Speed',
    talk: 'Audience',
    feast: 'Private Feast',
    bribe: 'Golden Pact',
    night: 'Chamber (19+)',
    marry: 'Crown Queen',
    conceive: 'Bear Heir',
    banquet: 'Grand Banquet',
    giftHead: 'Give Relic Gift',
    memHead: 'Court Memories',
    promiseTitle: 'Royal Vow',
    rivalBadge: 'RIVAL',
    langLabel: 'Language',
    decreeTitle: 'Royal Decree Semi-Auto & Watch Mode',
    decreeManual: 'Manual',
    decreeSemi: 'Decree Auto ★',
    decreeWatch: 'Watch Mode',
    closeBtn: 'Close',
    applyClose: 'Apply & Return',
    footerNote: '19+ Adult Conquest · Intrigue · Romance (Steam PC · Mobile PWA V3.7)',
  },
};

export function getLang() {
  if (typeof localStorage === 'undefined') return 'ko';
  const v = localStorage.getItem(LANG_KEY);
  return v === 'en' ? 'en' : 'ko';
}

export function setLang(lang) {
  const next = lang === 'en' ? 'en' : 'ko';
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(LANG_KEY, next); } catch {}
  }
  return next;
}

export function t(key, fallback = '') {
  const lang = getLang();
  return DICT[lang]?.[key] ?? DICT.ko[key] ?? fallback ?? key;
}

export function nationLabel(id, koFallback) {
  return getLang() === 'en' ? (NATION_EN[id] || koFallback) : koFallback;
}

export function heroineLabel(id, koFallback) {
  return getLang() === 'en' ? (HEROINE_EN[id] || koFallback) : koFallback;
}
