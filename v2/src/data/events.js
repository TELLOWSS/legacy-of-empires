// 제국의 혈통 V2 — 동적 궁중 스캔들 / 질투 충돌 / 암살 위기 / 계승 내전 / 왕조 엔딩 데이터

export const SCANDAL_TEMPLATES = [
  {
    id: 'rumor',
    title: '금지된 밀회, 새벽의 목격자',
    body: (hName) => `${hName}의 침전에서 새벽에 나오는 그림자를 시녀 하나가 목격했다. 궁정 곳곳에서 수군거림이 피어나며, 정실 가문과 대신들의 시선이 용상으로 꽂힌다.`,
    choices: [
      { label: '관계를 공개하고 정면 돌파한다', desc: '욕망·신뢰 +10 · 안정 -12 · 소문 초기화', key: 'public' },
      { label: '금 450으로 목격자의 입을 막는다', desc: '금 -450 · 소문 -45 · 비밀 유지', key: 'bribe' },
      { label: '거리를 두며 차갑게 부인한다', desc: '신뢰 -15 · 경계 +16 · 안정 +6', key: 'deny' },
    ],
  },
  {
    id: 'jealousy',
    title: '두 여인의 칼날 — 궁중 수라장',
    body: (rivalName, targetName) => `달빛 창살 너머, ${rivalName}와 ${targetName}가 마주 섰다. 탁자 위에는 단검으로 꽂힌 밀서 한 통. “오늘 밤 전하께서 고르셔야겠습니다. 누구의 침전에 등불을 켜실지.”`,
    choices: [
      { label: (r) => `${r}의 손을 들어 준다`, desc: '지목된 인물 질투 -30·신뢰 +10 / 상대 질투 +25·경계 +14', key: 'pick_rival' },
      { label: (_, t) => `${t}의 편에 선다`, desc: '지목된 인물 욕망 +12·신뢰 +10 / 상대 질투 +28·경계 +18', key: 'pick_target' },
      { label: '권력과 황금(금 600)으로 둘 다 제압한다', desc: '금 -600 · 둘 다 질투 -20 · 명성 +8', key: 'command' },
    ],
  },
  {
    id: 'assassination',
    title: '독잔의 밤 — 침전의 배신',
    body: (hName) => `어둠 속 ${hName}의 눈빛이 차갑게 식었다. 입술 가까이 닿은 술잔에서 미세한 쓴내가 스친다. 믿었던 밤이, 순식간에 생사의 무대로 뒤집힌다.`,
    choices: [
      { label: '단숨에 손목을 꺾고 제압한다', desc: '생존 · 경계 -20 · 병력 손실 없음 · 관계 파국 위험', key: 'overpower' },
      { label: '잔을 밀고 마주 보며 진심을 묻는다', desc: '신뢰 +12 · 욕망 +10 · 안정 -6 (위험한 도박)', key: 'confront' },
      { label: '위병을 불러 냉혹하게 유폐한다', desc: '관계 단절 · 안정 +8 · 상대국 분노', key: 'imprison' },
    ],
  },
];

export const SEASON_EVENTS = [
  {
    id: 'merchant_caravan',
    title: '비단길의 비밀 대상단',
    body: '어둠을 틈타 국경을 넘은 대상단이 이국의 보화와 희귀한 향유, 병기를 내밀었다.',
    choices: [
      { label: '보화와 향유를 매입한다 (금 -300)', desc: '모든 열린 인연 욕망 +8 · 명성 +4', key: 'perfume' },
      { label: '병기를 징발해 군비에 보탠다', desc: '병력 +650 · 안정 -4', key: 'arms' },
      { label: '통행세만 거두고 보낸다', desc: '금 +550', key: 'tax' },
    ],
  },
  {
    id: 'harvest_feast',
    title: '풍년과 궁중 야연',
    body: '올해 수확이 창고를 넘쳤다. 신하들은 백성을 위한 비축을, 후궁들은 달빛 연회를 청한다.',
    choices: [
      { label: '화려한 궁중 야연을 연다 (식량 -400)', desc: '안정 +10 · 열린 인연 욕망 +10·질투 -8', key: 'banquet' },
      { label: '군량 창고에 가득 채운다', desc: '식량 +1,100', key: 'store' },
    ],
  },
  {
    id: 'rebel_spark',
    title: '변경의 첩보와 밀서',
    body: '국경 성주 하나가 적국과 은밀한 서신을 주고받은 정황이 포착됐다.',
    choices: [
      { label: '즉시 숙청해 본보기를 보인다', desc: '안정 +6 · 명성 +5 · 병력 -250', key: 'purge' },
      { label: '역첩보로 적을 교란한다 (금 -250)', desc: '적 최약 세력 병력 -450 · 명성 +6', key: 'counter' },
    ],
  },
];

export const ERA_GOALS = [
  { id: 0, title: '천하 패권', desc: '24개 거점 중 16개 이상을 점령해 대륙의 패자가 된다.' },
  { id: 1, title: '황금 제국', desc: '국고 15,000 · 식량 12,000 · 안정 85 이상을 4계절 유지한다.' },
  { id: 2, title: '만국의 연인', desc: '4명 이상의 성인 귀부인과 연인 또는 혼인 관계를 이룬다.' },
  { id: 3, title: '영원한 혈통', desc: '제3대 이상 계승에 도달하고 왕조를 유지한다.' },
];

export const DIFFICULTIES = [
  { id: 0, name: '초보', atk: 1.25, def: 0.78, econ: 1.20, desc: '화끈한 정복과 밀회를 가볍게 만끽' },
  { id: 1, name: '표준', atk: 1.00, def: 1.00, econ: 1.00, desc: '전술·정치·치정이 균형 잡힌 본편' },
  { id: 2, name: '전략가', atk: 0.90, def: 1.16, econ: 0.94, desc: '까다로운 공성과 매서운 궁중 암투' },
  { id: 3, name: '패왕', atk: 0.80, def: 1.32, econ: 0.86, desc: '한 번의 실수가 왕조를 무너뜨리는 극한' },
];
