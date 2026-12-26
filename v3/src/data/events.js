// 제국의 혈통 V3.0 — 스캔들 · 질투 · 암살 · 계절 사건 · 5대 대업 · Steam 도전과제 매핑
export const SCANDAL_TEMPLATES = [
  {
    id: 'rumor', title: '금지된 밀회, 새벽의 목격자',
    body: (hName) => `${hName}의 침전에서 새벽에 빠져나오는 그림자가 목격됐다. 궁정의 시선이 일제히 용상에 꽂힌다.`,
    choices: [
      { label: '관계를 공개하고 정면 돌파한다', desc: '욕망·신뢰 +10 · 안정 -12 · 소문 초기화', key: 'public' },
      { label: '금 450으로 목격자의 입을 막는다', desc: '금 -450 · 소문 -45', key: 'bribe' },
      { label: '냉정하게 부인한다', desc: '신뢰 -15 · 경계 +16 · 안정 +6', key: 'deny' },
    ],
  },
  {
    id: 'jealousy', title: '두 여인의 칼날 — 궁중 수라장',
    body: (rName, tName) => `달빛 창살 너머 ${rName}와 ${tName}가 마주 섰다. 탁자엔 단검으로 꽂힌 밀서. “오늘 밤 누구의 침전에 등불을 켜실지 고르십시오.”`,
    choices: [
      { label: (r) => `${r}의 손을 들어 준다`, desc: '지목 인물 질투 -30·신뢰 +10 / 상대 질투 +25', key: 'pick_rival' },
      { label: (_, t) => `${t}의 편에 선다`, desc: '지목 인물 욕망 +12·신뢰 +10 / 상대 질투 +28', key: 'pick_target' },
      { label: '권력과 황금(금 600)으로 제압한다', desc: '금 -600 · 둘 다 질투 -20 · 명성 +8', key: 'command' },
    ],
  },
  {
    id: 'assassination', title: '독잔의 밤 — 침전의 배신',
    body: (hName) => `${hName}의 눈빛이 차갑게 식었다. 입술 가까이 닿은 술잔에서 미세한 쓴내가 스친다!`,
    choices: [
      { label: '단숨에 손목을 꺾고 제압한다', desc: '생존 · 경계 -20 · 관계 균열', key: 'overpower' },
      { label: '잔을 밀고 진심을 묻는다', desc: '신뢰 +14 · 욕망 +12 · 안정 -6', key: 'confront' },
      { label: '위병을 불러 냉혹하게 유폐한다', desc: '관계 단절 · 안정 +8 · 상대국 분노', key: 'imprison' },
    ],
  },
];

export const SEASON_EVENTS = [
  {
    id: 'silk_caravan', title: '유라시아 비밀 대상단',
    body: '서쪽 비단길에서 넘어온 대상단이 희귀한 향유와 이국 보석, 병기를 꺼내 놓았다.',
    choices: [
      { label: '보화와 향유를 매입한다 (금 -300)', desc: '열린 인연 전원 욕망 +8 · 명성 +4', key: 'perfume' },
      { label: '병기를 징발해 군비에 보탠다', desc: '병력 +750 · 안정 -4', key: 'arms' },
      { label: '통행세만 거두고 보낸다', desc: '금 +620', key: 'tax' },
    ],
  },
  {
    id: 'royal_banquet', title: '달빛 궁중 야연',
    body: '풍년으로 창고가 넘친 밤. 대신들은 비축을, 후궁들은 황금빛 야연을 청한다.',
    choices: [
      { label: '화려한 궁중 야연을 연다 (식량 -420)', desc: '안정 +10 · 열린 인연 욕망 +10·질투 -8', key: 'banquet' },
      { label: '군량 창고에 비축한다', desc: '식량 +1,200', key: 'store' },
    ],
  },
];

export const ERA_GOALS = [
  { id: 0, title: '천하 패권', desc: '40거점 중 22곳 이상 정복 (유라시아 패자)' },
  { id: 1, title: '황금 제국', desc: '국고 18,000 · 식량 14,000 · 안정 85+ 4계절 유지' },
  { id: 2, title: '만국의 연인', desc: '5명 이상의 성인 귀부인과 연인·정실 성사' },
  { id: 3, title: '영원한 혈통', desc: '제3대 이상 계승 달성' },
  { id: 4, title: '유라시아 보물왕', desc: '전리품 · 가보 10종 이상 수집' },
];

export const DIFFICULTIES = [
  { id: 0, name: '초보', atk: 1.24, def: 0.78, econ: 1.18, aiCap: 1200, aiAggro: 0.0, desc: '쾌속 정복과 풍성한 밀회·보물 수집' },
  { id: 1, name: '표준', atk: 1.00, def: 1.04, econ: 0.96, aiCap: 1950, aiAggro: 0.22, desc: '반격·외교·치정이 균형 잡힌 본편' },
  { id: 2, name: '전략가', atk: 0.87, def: 1.28, econ: 0.88, aiCap: 2700, aiAggro: 0.30, desc: '혹독한 공성과 유라시아 반격 동맹' },
  { id: 3, name: '패왕', atk: 0.79, def: 1.44, econ: 0.80, aiCap: 3350, aiAggro: 0.40, desc: '방심하면 수도를 잃는 극한의 패권전' },
];

export const STEAM_ACHIEVEMENTS = [
  { id: 'ACH_FIRST_CAPTURE', name: '첫 성문을 열다', desc: '최초의 적 거점 함락' },
  { id: 'ACH_REACH_WEST', name: '유라시아의 지평선', desc: '러시아·비잔티움·유럽 안개 해방' },
  { id: 'ACH_GREEK_FIRE', name: '초록빛 심판', desc: '그리스의 불 화통 장착 후 공성 실행' },
  { id: 'ACH_FIRST_NIGHT', name: '등불이 꺼지는 밤', desc: '최초의 19+ 비밀 침전 경험' },
  { id: 'ACH_ANTIDOTE_SAVE', name: '독잔의 역전', desc: '해독 영약으로 암살 위기 역전 생존' },
  { id: 'ACH_FIVE_LOVERS', name: '만국의 연인', desc: '5명 이상의 연인·정실 성사' },
  { id: 'ACH_RELIC_MASTER', name: '전리품 수집가', desc: '보물·가보 10종 이상 수집' },
  { id: 'ACH_GEN3', name: '영원한 혈통', desc: '제3대 군주 즉위' },
  { id: 'ACH_CONQUEROR', name: '유라시아 패왕', desc: '거점 22곳 이상 정복' },
];
