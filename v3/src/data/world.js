// 제국의 혈통 V3.0 — 대유라시아 10대 세력 · 40거점 · 3단계 안개(Fog-of-War) 권역 데이터
// 모든 인물·세력 서사는 1184년 유라시아 모티브의 독자적 가상 역사 설정입니다.

export const START_YEAR = 1184;
export const SEASONS = ['봄', '여름', '가을', '겨울'];
export const MAP_W = 1400;
export const MAP_H = 580;

// region: 'east' (동아시아) | 'silk' (비단길) | 'west' (러시아·비잔티움·유럽)
export const NATIONS = [
  {
    id: 0, key: 'goryeo', name: '고려', region: 'east',
    rulerTitle: '국왕', defaultRuler: '왕현', color: '#5ec9a7',
    doctrine: '산성 항전', bonusCmd: '방어', bonusMult: 1.22,
    econ: { tax: 1.0, harvest: 1.08, upkeep: 0.72, recruit: 1.0 },
    units: ['신보군 보병', '신기군 기병', '고려 궁병', '공성 기술병'],
    mix: [0.46, 0.18, 0.30, 0.06], generals: ['김윤', '최충', '박석'],
    startGold: 3600, startFood: 6800, startTroops: 3800, rulerAge: 29,
    fantasy: '무너져가는 왕권을 다잡아 북방의 강자를 꺾고, 봉인된 실록의 주인이 되어라.',
    prologue: '1184년 봄, 개경. 권신들의 칼끝 너머 금나라의 철기병과 먼 서쪽 비단길이 열린다.',
    sealPath: 'M3 18L7 9L12 14L17 6L21 18H3M4 21H20',
  },
  {
    id: 1, key: 'mongol', name: '몽골', region: 'east',
    rulerTitle: '대칸', defaultRuler: '테무르', color: '#f2b84b',
    doctrine: '초원 기동전', bonusCmd: '우회', bonusMult: 1.26,
    econ: { tax: 0.88, harvest: 0.96, upkeep: 1.08, recruit: 1.32 },
    units: ['초원 창병', '흑마 기병', '기마 궁수', '공성 장인'],
    mix: [0.14, 0.40, 0.40, 0.06], generals: ['보오르', '수부타', '젤메'],
    startGold: 3200, startFood: 6400, startTroops: 4100, rulerAge: 26,
    fantasy: '바람처럼 달리고 폭풍처럼 베어라. 초원에서 러시아와 유럽의 성문까지 무릎 꿇려라.',
    prologue: '1184년 봄, 카라코룸. 한 번 고삐를 쥐면 동쪽 바다부터 서쪽 유럽까지 불꽃과 비단으로 열릴 것이다.',
    sealPath: 'M4 17Q6 7 20 5L15 10L20 14L12 13L7 19',
  },
  {
    id: 2, key: 'jin', name: '금', region: 'east',
    rulerTitle: '황제', defaultRuler: '완안령', color: '#f07160',
    doctrine: '철갑 돌파', bonusCmd: '돌격', bonusMult: 1.24,
    econ: { tax: 1.08, harvest: 1.0, upkeep: 0.92, recruit: 1.15 },
    units: ['여진 중보병', '철갑 기병', '여진 강궁', '화포 공성대'],
    mix: [0.30, 0.48, 0.16, 0.06], generals: ['포선', '완안진', '독고령'],
    startGold: 4100, startFood: 6600, startTroops: 4200, rulerAge: 31,
    fantasy: '남쪽의 황금과 북쪽의 야성, 저 서쪽 제국의 왕관까지 모두 철의 황조에 복속시켜라.',
    prologue: '1184년 봄, 중도. 붉은 성루 아래 철갑 기병들이 대지를 울린다.',
    sealPath: 'M12 3L20 7V14L12 21L4 14V7ZM8 10H16M12 7V17',
  },
  {
    id: 3, key: 'song', name: '남송', region: 'east',
    rulerTitle: '황제', defaultRuler: '조윤', color: '#6bb8ff',
    doctrine: '쇠뇌·공성 기술전', bonusCmd: '화살', bonusMult: 1.25,
    econ: { tax: 1.28, harvest: 1.22, upkeep: 0.96, recruit: 0.88 },
    units: ['송 근위보병', '강남 기병', '신비 쇠뇌병', '회회 포병'],
    mix: [0.34, 0.10, 0.42, 0.14], generals: ['악헌', '맹공', '장호'],
    startGold: 4600, startFood: 7600, startTroops: 3400, rulerAge: 28,
    fantasy: '금화의 비로 적의 충성을 사고, 수천 발의 쇠뇌와 정교한 화포로 대륙을 정복하라.',
    prologue: '1184년 봄, 임안. 수천 개의 연등 뒤로 북벌과 서역 원정의 불꽃이 타오른다.',
    sealPath: 'M3 11Q6 8 9 11T15 11T21 11M3 16Q6 13 9 16T15 16T21 16M12 3V7',
  },
  {
    id: 4, key: 'japan', name: '일본', region: 'east',
    rulerTitle: '정권주', defaultRuler: '타이라노 켄', color: '#cf9cf2',
    doctrine: '무가의 결속', bonusCmd: '일기토', bonusMult: 1.28,
    econ: { tax: 1.12, harvest: 0.94, upkeep: 0.80, recruit: 0.96 },
    units: ['보행 무사', '기마 무사', '궁술 무사', '해상 공성대'],
    mix: [0.38, 0.28, 0.26, 0.08], generals: ['미나모토 류', '호조 신', '사사키 렌'],
    startGold: 3800, startFood: 6200, startTroops: 3600, rulerAge: 27,
    fantasy: '칼날 같은 결속으로 바다를 건너 대륙의 성문과 저 먼 서방까지 뻗어라.',
    prologue: '1184년 봄, 교토. 비파 소리가 끊긴 밤, 무사의 칼끝이 대륙을 겨눈다.',
    sealPath: 'M12 3L15 9L21 12L15 15L12 21L9 15L3 12L9 9Z',
  },
  {
    id: 5, key: 'khwarazm', name: '호라즘', region: 'silk',
    rulerTitle: '샤', defaultRuler: '알라딘', color: '#e6d870',
    doctrine: '비단길 기동전', bonusCmd: '우회', bonusMult: 1.23,
    econ: { tax: 1.32, harvest: 0.88, upkeep: 1.0, recruit: 0.92 },
    units: ['사막 창보병', '튀르크 기병', '궁기병', '화염 공성대'],
    mix: [0.22, 0.42, 0.28, 0.08], generals: ['잘랄', '테무르 멜', '이브라힘'],
    startGold: 4800, startFood: 5900, startTroops: 3700, rulerAge: 32,
    fantasy: '동방의 비단과 서방의 보석, 두 세계의 숨통을 쥔 거상 제국으로 군림하라.',
    prologue: '1184년 봄, 우르겐치. 동방의 늑대와 서방의 루스 공국이 동시에 이 부를 노린다.',
    sealPath: 'M11 3A9 9 0 1 0 21 14A10 10 0 0 1 11 3Z',
  },
  {
    id: 6, key: 'rus', name: '러시아(루스)', region: 'west',
    rulerTitle: '대공', defaultRuler: '블라디미르', color: '#9cc8f5',
    doctrine: '설원 철벽 방진', bonusCmd: '방어', bonusMult: 1.25,
    econ: { tax: 0.95, harvest: 0.96, upkeep: 0.82, recruit: 1.18 },
    units: ['루스 도끼병', '드루지나 기병', '북방 궁수', '목조 공성탑'],
    mix: [0.40, 0.28, 0.24, 0.08], generals: ['이고르', '올레그', '드미트리'],
    startGold: 3500, startFood: 6400, startTroops: 3800, rulerAge: 30,
    fantasy: '눈보라를 등에 업고 비잔티움의 황금 돔과 동방의 초원을 동시에 정복하라.',
    prologue: '1184년 봄, 키예프. 얼어붙은 드네프르 강 너머로 붉은 깃발의 정복자들이 다가온다.',
    sealPath: 'M12 2L14.5 9H22L16 13.5L18.5 21L12 16.5L5.5 21L8 13.5L2 9H9.5Z',
  },
  {
    id: 7, key: 'byzantium', name: '비잔티움', region: 'west',
    rulerTitle: '바실레우스', defaultRuler: '알렉시오스', color: '#c480e8',
    doctrine: '그리스의 불 공성', bonusCmd: '공성', bonusMult: 1.30,
    econ: { tax: 1.36, harvest: 1.05, upkeep: 0.98, recruit: 0.84 },
    units: ['바랑기안 근위병', '카타프락트 기병', '제국 궁수', '그리스 불 화통대'],
    mix: [0.34, 0.30, 0.18, 0.18], generals: ['벨리사리', '니케포르', '요안니스'],
    startGold: 5200, startFood: 6400, startTroops: 3500, rulerAge: 33,
    fantasy: '초록빛 그리스의 불로 적의 성문을 태우고 옛 로마의 영광을 동방까지 되찾아라.',
    prologue: '1184년 봄, 콘스탄티노플. 황금 돔 아래 자주빛 비단과 화염의 비기가 제국을 지킨다.',
    sealPath: 'M12 3V21M3 12H21M7 7L17 17M17 7L7 17',
  },
  {
    id: 8, key: 'easteurope', name: '동유럽 기사국', region: 'west',
    rulerTitle: '대공', defaultRuler: '벨라', color: '#e89566',
    doctrine: '중장 창기병 돌격', bonusCmd: '돌격', bonusMult: 1.27,
    econ: { tax: 1.04, harvest: 1.12, upkeep: 0.92, recruit: 1.02 },
    units: ['할버드 창병', '붉은 창기병', '석궁병', '트레뷰셋 공성대'],
    mix: [0.28, 0.44, 0.20, 0.08], generals: ['야노시', '라슬로', '마르코'],
    startGold: 3900, startFood: 6700, startTroops: 3900, rulerAge: 29,
    fantasy: '폭풍우 치는 고딕 성곽에서 출격해 동방의 야성과 서유럽의 왕관을 모두 거머쥐어라.',
    prologue: '1184년 봄, 부다. 붉은 십자 방패를 든 기사들이 대륙을 가를 날을 기다린다.',
    sealPath: 'M12 3L19 7V13C19 17.5 15.8 20.4 12 22C8.2 20.4 5 17.5 5 13V7L12 3Z',
  },
  {
    id: 9, key: 'westeurope', name: '서유럽 왕실', region: 'west',
    rulerTitle: '황제', defaultRuler: '프리드리히', color: '#6b9ef5',
    doctrine: '판금 기사단 결전', bonusCmd: '일기토', bonusMult: 1.28,
    econ: { tax: 1.22, harvest: 1.10, upkeep: 1.04, recruit: 0.94 },
    units: ['중장 보병', '판금 성기사', '장궁병', '대공성 투석기'],
    mix: [0.30, 0.36, 0.22, 0.12], generals: ['리샤르', '롤랑', '하인리히'],
    startGold: 4700, startFood: 6500, startTroops: 3800, rulerAge: 31,
    fantasy: '성검의 영광으로 동방의 비단길과 모든 제국의 보물을 하나로 통합하라.',
    prologue: '1184년 봄, 파리·아헨. 스테인드글라스 아래 화려한 귀족의 밀회와 성전의 야망이 꿈틀거린다.',
    sealPath: 'M12 2C12 7 7 9 7 14C7 16.5 9 18 11 18V22H13V18C15 18 17 16.5 17 14C17 9 12 7 12 2Z',
  },
];

// 40개 핵심 전략 거점 (10세력 × 4거점) — 1400×580 실측 유라시아 유화 원판 정밀 매핑
export const CITIES = [
  // 0 고려 (동아시아 · 한반도)
  { id: 0, name: '개경', origin: 0, region: 'east', x: 1192, y: 336, capital: true, terrain: '산악', baseWall: 85, econ: 110, farm: 95, pop: 185000 },
  { id: 1, name: '서경', origin: 0, region: 'east', x: 1204, y: 292, capital: false, terrain: '산악', baseWall: 70, econ: 82, farm: 88, pop: 118000 },
  { id: 2, name: '의주', origin: 0, region: 'east', x: 1184, y: 258, capital: false, terrain: '산악', baseWall: 65, econ: 68, farm: 70, pop: 74000 },
  { id: 3, name: '남경', origin: 0, region: 'east', x: 1228, y: 372, capital: false, terrain: '평원', baseWall: 55, econ: 94, farm: 105, pop: 102000 },

  // 1 몽골 (바이칼 남부 초원)
  { id: 4, name: '카라코룸', origin: 1, region: 'east', x: 965, y: 224, capital: true, terrain: '평원', baseWall: 45, econ: 88, farm: 78, pop: 92000 },
  { id: 5, name: '오논', origin: 1, region: 'east', x: 1038, y: 200, capital: false, terrain: '평원', baseWall: 32, econ: 58, farm: 72, pop: 58000 },
  { id: 6, name: '케룰렌', origin: 1, region: 'east', x: 1092, y: 222, capital: false, terrain: '평원', baseWall: 35, econ: 62, farm: 65, pop: 61000 },
  { id: 7, name: '셀렝게', origin: 1, region: 'silk', x: 916, y: 198, capital: false, terrain: '평원', baseWall: 40, econ: 64, farm: 68, pop: 64000 },

  // 2 금 (만주 · 화북)
  { id: 8, name: '중도', origin: 2, region: 'east', x: 1084, y: 294, capital: true, terrain: '성곽', baseWall: 95, econ: 128, farm: 98, pop: 240000 },
  { id: 9, name: '상경', origin: 2, region: 'east', x: 1148, y: 226, capital: false, terrain: '평원', baseWall: 60, econ: 76, farm: 80, pop: 95000 },
  { id: 10, name: '요양', origin: 2, region: 'east', x: 1142, y: 274, capital: false, terrain: '성곽', baseWall: 78, econ: 88, farm: 84, pop: 112000 },
  { id: 11, name: '개봉', origin: 2, region: 'east', x: 1072, y: 352, capital: false, terrain: '성곽', baseWall: 82, econ: 108, farm: 104, pop: 175000 },

  // 3 남송 (강남 · 사천 · 복건)
  { id: 12, name: '임안', origin: 3, region: 'east', x: 1148, y: 416, capital: true, terrain: '성곽', baseWall: 90, econ: 150, farm: 132, pop: 295000 },
  { id: 13, name: '건강', origin: 3, region: 'east', x: 1118, y: 384, capital: false, terrain: '성곽', baseWall: 78, econ: 122, farm: 116, pop: 186000 },
  { id: 14, name: '성도', origin: 3, region: 'east', x: 985, y: 392, capital: false, terrain: '산악', baseWall: 74, econ: 106, farm: 124, pop: 162000 },
  { id: 15, name: '복주', origin: 3, region: 'east', x: 1114, y: 468, capital: false, terrain: '성곽', baseWall: 68, econ: 116, farm: 108, pop: 140000 },

  // 4 일본 (열도 실측)
  { id: 16, name: '교토', origin: 4, region: 'east', x: 1302, y: 352, capital: true, terrain: '산악', baseWall: 76, econ: 118, farm: 94, pop: 172000 },
  { id: 17, name: '가마쿠라', origin: 4, region: 'east', x: 1358, y: 322, capital: false, terrain: '산악', baseWall: 68, econ: 92, farm: 82, pop: 115000 },
  { id: 18, name: '하카타', origin: 4, region: 'east', x: 1268, y: 396, capital: false, terrain: '성곽', baseWall: 64, econ: 108, farm: 86, pop: 104000 },
  { id: 19, name: '나라', origin: 4, region: 'east', x: 1316, y: 404, capital: false, terrain: '산악', baseWall: 58, econ: 86, farm: 88, pop: 89000 },

  // 5 호라즘 (중앙아시아 비단길)
  { id: 20, name: '우르겐치', origin: 5, region: 'silk', x: 614, y: 314, capital: true, terrain: '사막', baseWall: 82, econ: 138, farm: 76, pop: 210000 },
  { id: 21, name: '사마르칸트', origin: 5, region: 'silk', x: 684, y: 326, capital: false, terrain: '사막', baseWall: 86, econ: 146, farm: 84, pop: 198000 },
  { id: 22, name: '부하라', origin: 5, region: 'silk', x: 644, y: 354, capital: false, terrain: '사막', baseWall: 74, econ: 118, farm: 78, pop: 142000 },
  { id: 23, name: '헤라트', origin: 5, region: 'silk', x: 636, y: 394, capital: false, terrain: '사막', baseWall: 70, econ: 104, farm: 72, pop: 118000 },

  // 6 러시아(키예프 루스)
  { id: 24, name: '키예프', origin: 6, region: 'west', x: 368, y: 244, capital: true, terrain: '설원', baseWall: 76, econ: 112, farm: 92, pop: 140000 },
  { id: 25, name: '노브고로드', origin: 6, region: 'west', x: 372, y: 134, capital: false, terrain: '설원', baseWall: 68, econ: 124, farm: 78, pop: 95000 },
  { id: 26, name: '모스크바', origin: 6, region: 'west', x: 436, y: 178, capital: false, terrain: '설원', baseWall: 64, econ: 96, farm: 86, pop: 88000 },
  { id: 27, name: '사라이', origin: 6, region: 'west', x: 508, y: 250, capital: false, terrain: '평원', baseWall: 58, econ: 102, farm: 84, pop: 106000 },

  // 7 비잔티움 (흑해 · 보스포루스 · 아나톨리아)
  { id: 28, name: '콘스탄티노플', origin: 7, region: 'west', x: 354, y: 336, capital: true, terrain: '성곽', baseWall: 100, econ: 175, farm: 104, pop: 360000 },
  { id: 29, name: '니케아', origin: 7, region: 'west', x: 412, y: 376, capital: false, terrain: '산악', baseWall: 78, econ: 118, farm: 98, pop: 125000 },
  { id: 30, name: '테살로니카', origin: 7, region: 'west', x: 298, y: 368, capital: false, terrain: '성곽', baseWall: 74, econ: 126, farm: 94, pop: 145000 },
  { id: 31, name: '트라페준타', origin: 7, region: 'west', x: 466, y: 338, capital: false, terrain: '산악', baseWall: 72, econ: 110, farm: 82, pop: 96000 },

  // 8 동유럽 기사국 (중부 · 동유럽 · 발칸)
  { id: 32, name: '부다', origin: 8, region: 'west', x: 270, y: 276, capital: true, terrain: '성곽', baseWall: 82, econ: 124, farm: 108, pop: 142000 },
  { id: 33, name: '크라쿠프', origin: 8, region: 'west', x: 276, y: 224, capital: false, terrain: '성곽', baseWall: 74, econ: 116, farm: 102, pop: 118000 },
  { id: 34, name: '프라하', origin: 8, region: 'west', x: 224, y: 228, capital: false, terrain: '고딕성', baseWall: 78, econ: 132, farm: 100, pop: 135000 },
  { id: 35, name: '두브로브니크', origin: 8, region: 'west', x: 246, y: 336, capital: false, terrain: '성곽', baseWall: 72, econ: 128, farm: 86, pop: 98000 },

  // 9 서유럽 왕실 (프랑스 · 라인란트 · 북이탈리아)
  { id: 36, name: '파리', origin: 9, region: 'west', x: 128, y: 256, capital: true, terrain: '고딕성', baseWall: 88, econ: 162, farm: 128, pop: 280000 },
  { id: 37, name: '아헨', origin: 9, region: 'west', x: 166, y: 206, capital: false, terrain: '고딕성', baseWall: 78, econ: 136, farm: 106, pop: 140000 },
  { id: 38, name: '밀라노', origin: 9, region: 'west', x: 194, y: 294, capital: false, terrain: '고딕성', baseWall: 82, econ: 148, farm: 112, pop: 176000 },
  { id: 39, name: '마르세유', origin: 9, region: 'west', x: 142, y: 322, capital: false, terrain: '성곽', baseWall: 70, econ: 138, farm: 98, pop: 124000 },
];

export const ROADS = [
  // 고려
  [0, 1, 'land'], [0, 3, 'land'], [1, 2, 'land'], [2, 10, 'land'], [2, 9, 'land'],
  // 몽골
  [4, 5, 'land'], [4, 7, 'land'], [5, 6, 'land'], [6, 9, 'land'], [5, 9, 'land'], [4, 8, 'land'],
  [7, 20, 'land'], [7, 21, 'land'], [7, 26, 'land'],
  // 금
  [8, 9, 'land'], [8, 10, 'land'], [8, 11, 'land'], [9, 10, 'land'],
  [11, 13, 'land'], [11, 14, 'land'], [11, 21, 'land'],
  // 남송
  [12, 13, 'land'], [12, 15, 'land'], [13, 14, 'land'], [14, 23, 'land'],
  // 일본
  [16, 17, 'land'], [16, 18, 'land'], [16, 19, 'land'], [18, 19, 'land'],
  // 호라즘 (비단길 관문)
  [20, 21, 'land'], [20, 22, 'land'], [21, 22, 'land'], [21, 23, 'land'], [22, 23, 'land'],
  // 호라즘 → 러시아 & 비잔티움
  [20, 27, 'land'], [22, 31, 'land'], [23, 29, 'land'],
  // 러시아(루스)
  [24, 25, 'land'], [24, 26, 'land'], [24, 27, 'land'], [25, 26, 'land'], [26, 27, 'land'],
  [24, 33, 'land'], [24, 32, 'land'], [24, 28, 'sea'],
  // 비잔티움
  [28, 29, 'land'], [28, 30, 'land'], [29, 31, 'land'], [28, 31, 'sea'],
  [28, 35, 'sea'], [30, 35, 'land'],
  // 동유럽 기사국
  [32, 33, 'land'], [32, 34, 'land'], [32, 35, 'land'], [33, 34, 'land'],
  [34, 37, 'land'], [32, 38, 'land'], [35, 38, 'sea'],
  // 서유럽 왕실
  [36, 37, 'land'], [36, 38, 'land'], [36, 39, 'land'], [37, 38, 'land'], [38, 39, 'land'],
  // 동아시아 해상 항로
  [3, 18, 'sea'], [12, 18, 'sea'], [15, 18, 'sea'], [3, 12, 'sea'],
];

export const ADJ = Array.from({ length: CITIES.length }, () => []);
for (const [a, b, kind] of ROADS) {
  ADJ[a].push({ to: b, kind });
  ADJ[b].push({ to: a, kind });
}

export const TERRAIN_MOD = {
  평원: { flank: 1.32, charge: 1.05, volley: 1.0, siege: 1.0, desc: '기병 우회 극대화' },
  산악: { flank: 0.72, charge: 0.92, volley: 1.15, siege: 0.9, desc: '기병 약화 · 수성 유리' },
  성곽: { flank: 0.85, charge: 0.80, volley: 0.95, siege: 1.42, desc: '성벽 파괴 필수' },
  사막: { flank: 1.18, charge: 0.95, volley: 0.92, siege: 1.05, desc: '보급 소모 증가' },
  설원: { flank: 0.78, charge: 0.92, volley: 0.88, siege: 1.05, desc: '혹한 · 보급 소모 급증' },
  고딕성: { flank: 0.76, charge: 0.78, volley: 0.96, siege: 1.48, desc: '이중 석성 · 공성 필수' },
};

export const WEATHERS = [
  { name: '맑음', volley: 1.0, flank: 1.0, siege: 1.0, supplyCost: 1.0 },
  { name: '비', volley: 0.68, flank: 0.90, siege: 0.88, supplyCost: 1.15 },
  { name: '강풍', volley: 0.65, flank: 1.05, siege: 0.92, supplyCost: 1.0 },
  { name: '눈보라', volley: 0.82, flank: 0.66, siege: 0.80, supplyCost: 1.38 },
];
