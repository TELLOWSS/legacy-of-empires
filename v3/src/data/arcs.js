// 제국의 혈통 V3.5 — 10인 성인 히로인 3막 서사 (선대 이름 하드코딩 제거 + 보상 단일 데이터화!)

export const HEROINE_ARCS = {
  0: {
    act2: (name) => ({
      title: '제2막 · 불타는 실록과 반역자의 밀서',
      setting: '심야 개경 비밀 서고',
      body: `권신들이 부친이 남긴 비밀 실록을 탈취해 반란을 모의하고 있다. ${name}은(는) 촛불을 끄며 칼끝 같은 눈빛으로 당신을 바라본다.`,
      a: { label: `${name}과(와) 함께 역도들을 숙청한다`, d: { trust: 18, desire: 10, guard: -16 }, s: { prestige: 8, stability: -6 } },
      b: { label: '실록을 태우고 그녀만 보호한다', d: { trust: 12, desire: 22, guard: -18 }, s: { scandalHeat: 16 } },
    }),
    act3: (name) => ({
      title: '제3막 · 봉인 해제, 두 사람의 실록',
      setting: '새벽빛 대정전 옥좌 앞',
      body: `모든 비밀이 풀렸다. ${name}이(가) 빈 비단 책장을 펼치며 미소 짓는다. “이제 어떤 역사를 적으실 건가요, 전하?”`,
      a: { label: '공동 통치의 황후로 새 실록을 쓴다', d: { trust: 20, desire: 18, guard: -25 }, s: { prestige: 16, gold: 900, permTax: 0.06 }, marry: true },
      b: { label: '권력을 넘어 밤의 영원한 연인으로 남는다', d: { desire: 28, trust: 14, jealousy: -30 }, s: { gold: 600 }, lover: true },
    }),
  },
  1: {
    act2: (name) => ({
      title: '제2막 · 늑대 부족의 분열',
      setting: '폭풍 치는 카라코룸 능선',
      body: `옛 부족 원로들이 ${name}의 고삐를 꺾으려 반란을 준비한다. 그녀가 칼자루를 쥐고 당신의 선택을 기다린다.`,
      a: { label: `${name}과(와) 나란히 출격해 진압한다`, d: { trust: 18, desire: 12, guard: -16 }, s: { troops: 600 } },
      b: { label: '황금 500으로 원로들을 매수한다', d: { trust: 14, desire: 10, guard: -14 }, s: { gold: -500, stability: 10 } },
    }),
    act3: (name) => ({
      title: '제3막 · 초원과 제국의 맹세',
      setting: '별빛 쏟아지는 붉은 게르',
      body: `${name}이(가) 당신의 팔에 은팔찌를 채워 주었다. “동방과 서방 끝까지, 네 말과 나란히 달릴게.”`,
      a: { label: '초원의 공동 대칸으로 맹세한다', d: { trust: 20, desire: 20, guard: -25 }, s: { troops: 900, prestige: 14 }, marry: true },
      b: { label: '자유로운 야성의 밤을 맹세한다', d: { desire: 30, trust: 14, jealousy: -25 }, s: { prestige: 8 }, lover: true },
    }),
  },
};

export function formatEffectDesc(opt) {
  const parts = [];
  const d = opt.d || {};
  const s = opt.s || {};
  if (d.desire) parts.push(`욕망 ${d.desire > 0 ? '+' : ''}${d.desire}`);
  if (d.trust) parts.push(`신뢰 ${d.trust > 0 ? '+' : ''}${d.trust}`);
  if (d.guard) parts.push(`경계 ${d.guard > 0 ? '+' : ''}${d.guard}`);
  if (d.jealousy) parts.push(`질투 ${d.jealousy > 0 ? '+' : ''}${d.jealousy}`);
  if (s.permTax) parts.push(`세수 영구 +${Math.round(s.permTax * 100)}%`);
  if (s.gold) parts.push(`금 ${s.gold > 0 ? '+' : ''}${s.gold}`);
  if (s.troops) parts.push(`병력 +${s.troops}`);
  if (s.prestige) parts.push(`명성 ${s.prestige > 0 ? '+' : ''}${s.prestige}`);
  if (s.stability) parts.push(`안정 ${s.stability > 0 ? '+' : ''}${s.stability}`);
  if (s.scandalHeat) parts.push(`소문 +${s.scandalHeat}`);
  if (opt.marry) parts.push('정실 승격');
  else if (opt.lover) parts.push('연인 성사');
  return parts.join(' · ');
}

export function getHeroineArc(id, act, hName, nationName) {
  const custom = HEROINE_ARCS[id];
  let arc;
  if (custom && act === 2) arc = custom.act2(hName);
  else if (custom && act === 3) arc = custom.act3(hName);
  else if (act === 2) {
    arc = {
      title: `제2막 · ${hName}의 고국 밀서`,
      setting: `${nationName}의 그림자 회랑`,
      body: `옛 ${nationName}의 귀족들이 ${hName}에게 반란의 밀서를 보내왔다. 그녀는 불타는 촛불 위에서 밀서를 흔들며 당신의 눈빛을 읽는다.`,
      a: { label: '밀서를 쥐고 그녀와 함께 적을 친다', d: { trust: 18, desire: 12, guard: -18 }, s: { prestige: 10, troops: 450 } },
      b: { label: '밀서를 태우고 밤새 그녀를 품는다', d: { trust: 12, desire: 24, guard: -20 }, s: { scandalHeat: 14 } },
    };
  } else {
    arc = {
      title: `제3막 · ${hName}, 영원한 서약`,
      setting: `황혼 깃든 제국의 누각`,
      body: `전쟁과 의심의 긴 밤을 지나, ${hName}가 처음으로 완전한 미소를 보이며 당신에게 다가섰다. “이제 이 제국의 끝까지 당신 곁에 남겠습니다.”`,
      a: { label: '제국의 공동 황후로 정식 맹세한다', d: { trust: 22, desire: 20, guard: -28 }, s: { prestige: 16, gold: 850 }, marry: true },
      b: { label: '금지된 밤의 연인으로 영원히 묶는다', d: { desire: 30, trust: 16, jealousy: -30 }, s: { prestige: 10 }, lover: true },
    };
  }
  return {
    ...arc,
    a: { ...arc.a, desc: formatEffectDesc(arc.a) },
    b: { ...arc.b, desc: formatEffectDesc(arc.b) },
  };
}
