// 제국의 혈통 V2 — 세계 데이터 (6대 동등 주인공 세력, 24개 핵심 거점, 명시적 육/해 진격로 그래프)
// 모든 인명·세력 서사는 1184년 동아시아·중앙아시아 모티브의 독자적 가상 역사 설정입니다.

export const START_YEAR = 1184;
export const SEASONS = ['봄', '여름', '가을', '겨울'];

export const NATIONS = [
  {
    id: 0,
    key: 'goryeo',
    name: '고려',
    short: '고려',
    rulerTitle: '국왕',
    defaultRuler: '왕현',
    color: '#5ec9a7',
    dark: '#14332a',
    doctrine: '산성 항전',
    bonusCmd: '방어',
    bonusMult: 1.22,
    econ: { tax: 1.0, harvest: 1.08, upkeep: 0.72, recruit: 1.0 },
    units: ['신보군 보병', '신기군 기병', '고려 궁병', '공성 기술병'],
    mix: [0.46, 0.18, 0.30, 0.06],
    generals: ['김윤', '최충', '박석'],
    startGold: 3600,
    startFood: 6800,
    startTroops: 3800,
    rulerAge: 29,
    summary: '험준한 산성과 단단한 궁병, 그리고 서고 깊숙이 숨겨진 궁중 암투의 나라.',
    fantasy: '무너져가는 왕권을 다잡아 북방의 강자를 꺾고, 봉인된 실록의 주인이 되어라.',
    prologue: '1184년 봄, 개경. 무신과 권신들의 시선이 용상을 노린다. 국경 너머 금나라의 철기병이 내려다보는 밤, 당신은 칼을 들어 북진할 것인가—아니면 가장 가까운 침전에서 비밀을 거래할 것인가.',
    sealPath: 'M3 18L7 9L12 14L17 6L21 18H3M4 21H20',
  },
  {
    id: 1,
    key: 'mongol',
    name: '몽골',
    short: '몽골',
    rulerTitle: '대칸',
    defaultRuler: '테무르',
    color: '#f2b84b',
    dark: '#3c2b0e',
    doctrine: '초원 기동전',
    bonusCmd: '우회',
    bonusMult: 1.26,
    econ: { tax: 0.88, harvest: 0.96, upkeep: 1.08, recruit: 1.32 },
    units: ['초원 창병', '흑마 기병', '기마 궁수', '공성 장인'],
    mix: [0.14, 0.40, 0.40, 0.06],
    generals: ['보오르', '수부타', '젤메'],
    startGold: 3200,
    startFood: 6400,
    startTroops: 4100,
    rulerAge: 26,
    summary: '압도적인 기마 궁술과 빠른 징병으로 대륙을 삼키는 초원의 늑대.',
    fantasy: '바람처럼 달리고 폭풍처럼 베어라. 정복한 모든 왕궁의 주인이 당신을 우러르게 만들어라.',
    prologue: '1184년 봄, 카라코룸. 흩어진 부족들의 피가 아직 식지 않은 초원. 금나라와 호라즘의 황금 성곽들이 지평선 너머에 번쩍인다. 한 번 고삐를 쥐면, 세상은 불꽃과 비단으로 무릎 꿇을 것이다.',
    sealPath: 'M4 17Q6 7 20 5L15 10L20 14L12 13L7 19',
  },
  {
    id: 2,
    key: 'jin',
    name: '금',
    short: '금',
    rulerTitle: '황제',
    defaultRuler: '완안령',
    color: '#f07160',
    dark: '#3c1814',
    doctrine: '철갑 돌파',
    bonusCmd: '돌격',
    bonusMult: 1.24,
    econ: { tax: 1.08, harvest: 1.0, upkeep: 0.92, recruit: 1.15 },
    units: ['여진 중보병', '철갑 기병', '여진 강궁', '화포 공성대'],
    mix: [0.30, 0.48, 0.16, 0.06],
    generals: ['포선', '완안진', '독고령'],
    startGold: 4100,
    startFood: 6600,
    startTroops: 4200,
    rulerAge: 31,
    summary: '중원의 패권과 무적의 철갑 기병을 거머쥔 야심의 제국.',
    fantasy: '남쪽의 황금과 북쪽의 야성, 동쪽의 명예를 모두 밟고 철의 황조를 영원히 각인시켜라.',
    prologue: '1184년 봄, 중도. 붉은 성루 아래 철갑 기병들이 대지를 울린다. 허나 북쪽 초원에 늑대가 깨어나고, 남송의 궁정은 은밀한 금화를 흩뿌린다. 패자의 자리는 정복으로만 지킬 수 있다.',
    sealPath: 'M12 3L20 7V14L12 21L4 14V7ZM8 10H16M12 7V17',
  },
  {
    id: 3,
    key: 'song',
    name: '남송',
    short: '남송',
    rulerTitle: '황제',
    defaultRuler: '조윤',
    color: '#6bb8ff',
    dark: '#142a40',
    doctrine: '쇠뇌·공성 기술전',
    bonusCmd: '화살',
    bonusMult: 1.25,
    econ: { tax: 1.28, harvest: 1.22, upkeep: 0.96, recruit: 0.88 },
    units: ['송 근위보병', '강남 기병', '신비 쇠뇌병', '회회 포병'],
    mix: [0.34, 0.10, 0.42, 0.14],
    generals: ['악헌', '맹공', '장호'],
    startGold: 4600,
    startFood: 7600,
    startTroops: 3400,
    rulerAge: 28,
    summary: '눈부신 황금·비단·쇠뇌 기술이 넘쳐나는 풍요와 향락의 강남 제국.',
    fantasy: '금화의 비로 적의 충성을 사고, 수천 발의 쇠뇌와 정교한 공성기로 북벌을 완성하라.',
    prologue: '1184년 봄, 임안. 서호 위에 떠 있는 수천 개의 연등과 비단 향기 뒤로, 굴욕의 강화가 신하들의 입에 오른다. 그대는 풍요에 취한 황제로 남을 것인가, 북쪽 잃어버린 땅과 여인들을 되찾을 것인가.',
    sealPath: 'M3 11Q6 8 9 11T15 11T21 11M3 16Q6 13 9 16T15 16T21 16M12 3V7',
  },
  {
    id: 4,
    key: 'japan',
    name: '일본',
    short: '일본',
    rulerTitle: '정권주',
    defaultRuler: '타이라노 켄',
    color: '#cf9cf2',
    dark: '#2c1b3b',
    doctrine: '무가의 결속',
    bonusCmd: '일기토',
    bonusMult: 1.28,
    econ: { tax: 1.12, harvest: 0.94, upkeep: 0.80, recruit: 0.96 },
    units: ['보행 무사', '기마 무사', '궁술 무사', '해상 공성대'],
    mix: [0.38, 0.28, 0.26, 0.08],
    generals: ['미나모토 류', '호조 신', '사사키 렌'],
    startGold: 3800,
    startFood: 6200,
    startTroops: 3600,
    rulerAge: 27,
    summary: '칼날 같은 충성과 격정적인 가문 항쟁, 바다 건너 대륙을 노리는 열도 패자.',
    fantasy: '붉은 단풍 아래 흩어진 칼을 하나로 묶고, 현해탄을 건너 고려와 남송의 왕좌를 겨눠라.',
    prologue: '1184년 봄, 교토. 귀족의 발 너머로 비파 소리가 끊기고, 무사 가문의 피바람이 밤바람을 가른다. 섬나라의 칼끝이 이제 바다 건너 대륙의 성문과 금지된 인연을 향해 뻗는다.',
    sealPath: 'M12 3L15 9L21 12L15 15L12 21L9 15L3 12L9 9Z',
  },
  {
    id: 5,
    key: 'khwarazm',
    name: '호라즘',
    short: '호라즘',
    rulerTitle: '샤',
    defaultRuler: '알라딘',
    color: '#e6d870',
    dark: '#383311',
    doctrine: '비단길 기동전',
    bonusCmd: '우회',
    bonusMult: 1.23,
    econ: { tax: 1.32, harvest: 0.88, upkeep: 1.0, recruit: 0.92 },
    units: ['사막 창보병', '튀르크 기병', '궁기병', '화염 공성대'],
    mix: [0.22, 0.42, 0.28, 0.08],
    generals: ['잘랄', '테무르 멜', '이브라힘'],
    startGold: 4800,
    startFood: 5900,
    startTroops: 3700,
    rulerAge: 32,
    summary: '황금과 향료의 비단길을 쥔 중앙아시아의 거상 제국.',
    fantasy: '향유와 독잔이 오가는 궁정에서 세계의 부를 독점하고, 동방의 황제들을 무릎 꿇려라.',
    prologue: '1184년 봄, 우르겐치. 터키석 돔 아래 향료 상단의 금화가 산처럼 쌓인다. 동쪽의 늑대와 철기병이 이 부를 탐내며 칼을 가는 밤—먼저 그들의 심장을 찌를 자는 누구인가.',
    sealPath: 'M11 3A9 9 0 1 0 21 14A10 10 0 0 1 11 3Z',
  },
];

// 24개 핵심 전략 거점 (세력당 4개) — map.webp (1000×480) 지형 위 정밀 배치
export const CITIES = [
  // 고려 (0..3)
  { id: 0, name: '개경', origin: 0, x: 744, y: 224, capital: true, terrain: '산악', baseWall: 85, econ: 110, farm: 95, pop: 185000 },
  { id: 1, name: '서경', origin: 0, x: 706, y: 180, capital: false, terrain: '산악', baseWall: 70, econ: 82, farm: 88, pop: 118000 },
  { id: 2, name: '의주', origin: 0, x: 704, y: 132, capital: false, terrain: '산악', baseWall: 65, econ: 68, farm: 70, pop: 74000 },
  { id: 3, name: '남경', origin: 0, x: 760, y: 274, capital: false, terrain: '평원', baseWall: 55, econ: 94, farm: 105, pop: 102000 },

  // 몽골 (4..7)
  { id: 4, name: '카라코룸', origin: 1, x: 460, y: 108, capital: true, terrain: '평원', baseWall: 45, econ: 88, farm: 78, pop: 92000 },
  { id: 5, name: '오논', origin: 1, x: 556, y: 78, capital: false, terrain: '평원', baseWall: 30, econ: 58, farm: 72, pop: 58000 },
  { id: 6, name: '케룰렌', origin: 1, x: 646, y: 66, capital: false, terrain: '평원', baseWall: 35, econ: 62, farm: 65, pop: 61000 },
  { id: 7, name: '셀렝게', origin: 1, x: 364, y: 80, capital: false, terrain: '평원', baseWall: 40, econ: 64, farm: 68, pop: 64000 },

  // 금 (8..11)
  { id: 8, name: '중도', origin: 2, x: 540, y: 204, capital: true, terrain: '성곽', baseWall: 95, econ: 128, farm: 98, pop: 240000 },
  { id: 9, name: '상경', origin: 2, x: 616, y: 132, capital: false, terrain: '평원', baseWall: 60, econ: 76, farm: 80, pop: 95000 },
  { id: 10, name: '요양', origin: 2, x: 626, y: 180, capital: false, terrain: '성곽', baseWall: 78, econ: 88, farm: 84, pop: 112000 },
  { id: 11, name: '개봉', origin: 2, x: 486, y: 254, capital: false, terrain: '성곽', baseWall: 82, econ: 108, farm: 104, pop: 175000 },

  // 남송 (12..15)
  { id: 12, name: '임안', origin: 3, x: 590, y: 334, capital: true, terrain: '성곽', baseWall: 90, econ: 150, farm: 132, pop: 295000 },
  { id: 13, name: '건강', origin: 3, x: 534, y: 298, capital: false, terrain: '성곽', baseWall: 78, econ: 122, farm: 116, pop: 186000 },
  { id: 14, name: '성도', origin: 3, x: 392, y: 318, capital: false, terrain: '산악', baseWall: 74, econ: 106, farm: 124, pop: 162000 },
  { id: 15, name: '복주', origin: 3, x: 596, y: 398, capital: false, terrain: '성곽', baseWall: 68, econ: 116, farm: 108, pop: 140000 },

  // 일본 (16..19)
  { id: 16, name: '교토', origin: 4, x: 884, y: 298, capital: true, terrain: '산악', baseWall: 76, econ: 118, farm: 94, pop: 172000 },
  { id: 17, name: '가마쿠라', origin: 4, x: 942, y: 234, capital: false, terrain: '산악', baseWall: 68, econ: 92, farm: 82, pop: 115000 },
  { id: 18, name: '하카타', origin: 4, x: 818, y: 356, capital: false, terrain: '성곽', baseWall: 64, econ: 108, farm: 86, pop: 104000 },
  { id: 19, name: '나라', origin: 4, x: 900, y: 358, capital: false, terrain: '산악', baseWall: 58, econ: 86, farm: 88, pop: 89000 },

  // 호라즘 (20..23)
  { id: 20, name: '우르겐치', origin: 5, x: 112, y: 188, capital: true, terrain: '사막', baseWall: 82, econ: 138, farm: 76, pop: 210000 },
  { id: 21, name: '사마르칸트', origin: 5, x: 204, y: 234, capital: false, terrain: '사막', baseWall: 86, econ: 146, farm: 84, pop: 198000 },
  { id: 22, name: '부하라', origin: 5, x: 144, y: 274, capital: false, terrain: '사막', baseWall: 74, econ: 118, farm: 78, pop: 142000 },
  { id: 23, name: '헤라트', origin: 5, x: 228, y: 332, capital: false, terrain: '사막', baseWall: 70, econ: 104, farm: 72, pop: 118000 },
];

// [from, to, kind] — kind: 'land' | 'sea'
export const ROADS = [
  // 고려 내부 + 북방
  [0, 1, 'land'], [0, 3, 'land'], [1, 2, 'land'],
  [2, 10, 'land'], [2, 9, 'land'],
  // 몽골 내부 + 국경
  [4, 5, 'land'], [4, 7, 'land'], [5, 6, 'land'],
  [6, 9, 'land'], [5, 9, 'land'], [4, 8, 'land'],
  [7, 20, 'land'], [7, 21, 'land'],
  // 금 내부 + 남송·호라즘
  [8, 9, 'land'], [8, 10, 'land'], [8, 11, 'land'], [9, 10, 'land'],
  [11, 13, 'land'], [11, 14, 'land'], [11, 21, 'land'],
  // 남송 내부
  [12, 13, 'land'], [12, 15, 'land'], [13, 14, 'land'],
  [14, 23, 'land'],
  // 일본 내부
  [16, 17, 'land'], [16, 18, 'land'], [16, 19, 'land'], [18, 19, 'land'],
  // 호라즘 내부
  [20, 21, 'land'], [20, 22, 'land'], [21, 22, 'land'], [21, 23, 'land'], [22, 23, 'land'],
  // 해상 항로 (점선)
  [3, 18, 'sea'], [12, 18, 'sea'], [15, 18, 'sea'], [3, 12, 'sea'],
];

export function buildAdjacency() {
  const adj = Array.from({ length: CITIES.length }, () => []);
  for (const [a, b, kind] of ROADS) {
    adj[a].push({ to: b, kind });
    adj[b].push({ to: a, kind });
  }
  return adj;
}

export const ADJ = buildAdjacency();

export const TERRAIN_MOD = {
  평원: { flank: 1.32, charge: 1.05, volley: 1.0, siege: 1.0, desc: '기병 우회 극대화' },
  산악: { flank: 0.72, charge: 0.92, volley: 1.15, siege: 0.9, desc: '기병 약화 · 수성 유리' },
  성곽: { flank: 0.85, charge: 0.80, volley: 0.95, siege: 1.42, desc: '성벽 파괴 필수' },
  사막: { flank: 1.18, charge: 0.95, volley: 0.92, siege: 1.05, desc: '보급 소모 증가' },
};

export const WEATHERS = [
  { name: '맑음', volley: 1.0, flank: 1.0, siege: 1.0, supplyCost: 1.0, icon: '☀' },
  { name: '비', volley: 0.68, flank: 0.90, siege: 0.88, supplyCost: 1.15, icon: '🌧' },
  { name: '강풍', volley: 0.65, flank: 1.05, siege: 0.92, supplyCost: 1.0, icon: '💨' },
  { name: '눈보라', volley: 0.85, flank: 0.68, siege: 0.80, supplyCost: 1.35, icon: '❄' },
];
