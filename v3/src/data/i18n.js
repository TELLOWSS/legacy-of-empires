// 제국의 혈통 V3.7 — 글로벌 Steam용 KR / EN i18n 기반 레이어
const LANG_KEY = 'bloodline_v3_lang';

const DICT = {
  ko: {
    brandTitle: '제국의 혈통',
    brandSub: '동방에서 유럽까지 — 10대 제국 · 40거점 · 10인의 치명적 권력자',
    ageEyebrow: '19+ ADULT ONLY · 성인 전용 작품',
    ageTitle: '만 19세 이상 연령 확인',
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
    talk: '심야 접견',
    feast: '밀실 야연',
    bribe: '황금 밀약',
    night: '침전 19+ 밀회',
    marry: '정실 책봉',
    conceive: '후계자 잉태',
    banquet: '황실 대연회',
    promiseTitle: '고유 서약 결단',
    rivalBadge: '숙적',
    langLabel: '언어',
  },
  en: {
    brandTitle: 'Legacy of Empires',
    brandSub: 'East Asia to Europe — 10 Empires · 40 Strongholds · 10 Sovereign Heroines',
    ageEyebrow: '19+ ADULT ONLY · MATURE DRAMA',
    ageTitle: 'Age Verification (19+)',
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
    talk: 'Audience',
    feast: 'Private Feast',
    bribe: 'Golden Pact',
    night: 'Chamber (19+)',
    marry: 'Crown Queen',
    conceive: 'Bear Heir',
    banquet: 'Grand Banquet',
    promiseTitle: 'Royal Vow',
    rivalBadge: 'RIVAL',
    langLabel: 'Language',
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
