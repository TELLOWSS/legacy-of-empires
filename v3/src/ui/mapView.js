// 제국의 혈통 V3.5 — 대유라시아 전략 지도 (보로노이 국경 · 곡선 실크로드 · 건축 성곽 마커 · 도시에 인스펙터)
import { NATIONS, CITIES, ROADS, ADJ, MAP_W, MAP_H, TERRAIN_MOD } from '../data/world.js';
import { WONDER_BY_CITY } from '../data/wonders.js';
import { HEROINES } from '../data/heroines.js';
import { esc, getAttackableTargets, getOwnedCities, armyTotal, isCitySupplied, getCityPincerInfo } from '../engine/state.js';
import { canStartBattle } from '../engine/combat.js';
import { getExpectedRecruit, UNIT_RECRUIT_SPECS } from '../engine/economy.js';
import { CITY_SPECS, hasDoctrine, getMoveReachableCities, getThreatClock, getOwnedGeneralRoster, getFactionGimmick, getGeneralTrait, getEmpireRankings, getRegionalProgress } from '../engine/v6.js';
import { getActivePromiseSummary, getPendingHeroinePromise, HEROINE_PROMISE_SPECS } from '../engine/promises.js';
import { t, nationLabel } from '../data/i18n.js';
import { ico } from './icons.js';

const TERRAIN_FIELD_MAP = { 평원: 'plain', 산악: 'mountain', 사막: 'desert', 설원: 'snow', 고딕성: 'gothic', 성곽: 'gothic' };

// 비단길 주간선(이중 금선 + 흐르는 교역 글로우)
const SILK_TRUNK = new Set([
  '7-20', '7-21', '11-21', '14-23', '20-21', '21-22', '22-23', '8-11', '11-13', '4-7',
]);

// 지형·해협을 감싸는 주요 곡선 제어점 오프셋 (법선 방향, px)
const ROAD_CURVES = {
  '14-23': -52, // 성도 ↔ 헤라트: 티베트 고원 북단 타림·파미르 우회
  '11-21': -30, // 개봉 ↔ 사마르칸트: 하서주랑 북곡선
  '7-26': -24,  // 셀렝게 ↔ 모스크바: 시베리아 남부
  '7-20': -16,
  '7-21': -12,
  '20-27': -18, // 우르겐치 ↔ 사라이: 카스피해 북안
  '22-31': 22,  // 부하라 ↔ 트라페준타: 이란 고원
  '23-29': 20,  // 헤라트 ↔ 니케아
  '3-18': -18,  // 남경 ↔ 하카타: 대한해협
  '12-18': 24,  // 임안 ↔ 하카타: 동중국해
  '15-18': 34,  // 복주 ↔ 하카타: 동중국해 외해
  '3-12': 24,   // 남경 ↔ 임안: 황해
  '24-28': 26,  // 키예프 ↔ 콘스탄티노플: 흑해 서안
  '28-31': 18,  // 콘스탄티노플 ↔ 트라페준타: 흑해 남안
  '28-35': 20,  // 콘스탄티노플 ↔ 두브로브니크: 에게·아드리아
  '35-38': 18,  // 두브로브니크 ↔ 밀라노: 아드리아해
};

// 밀집 권역 라벨 수동 오프셋 [textAnchor, dx, dy] — 40거점 제로 겹침 설계
const LBL_POS = {
  0: ['end', -18, 4],     // 개경
  1: ['start', 13, 4],    // 서경
  2: ['start', 13, 3],    // 의주
  3: ['middle', -4, 22],  // 남경
  4: ['middle', 0, 26],   // 카라코룸
  5: ['middle', 0, -14],  // 오논
  6: ['middle', 0, -14],  // 케룰렌
  7: ['middle', 0, -14],  // 셀렝게
  8: ['end', -19, 4],     // 중도
  9: ['middle', 0, -14],  // 상경
  10: ['middle', -2, 22], // 요양
  11: ['end', -13, 4],    // 개봉
  12: ['start', 18, 12],  // 임안
  13: ['end', -13, 2],    // 건강
  14: ['middle', 0, 22],  // 성도
  15: ['middle', 0, 22],  // 복주
  16: ['middle', -4, -20],// 교토
  17: ['middle', -8, -15],// 가마쿠라
  18: ['middle', -6, 22], // 하카타
  19: ['middle', 6, 22],  // 나라
  20: ['middle', -2, -21],// 우르겐치
  21: ['start', 14, 3],   // 사마르칸트
  22: ['end', -13, 4],    // 부하라
  23: ['middle', 0, 22],  // 헤라트
  24: ['middle', 0, 26],  // 키예프
  25: ['middle', 0, -14], // 노브고로드
  26: ['middle', 0, -14], // 모스크바
  27: ['start', 13, 4],   // 사라이
  28: ['middle', -4, 26], // 콘스탄티노플
  29: ['middle', 0, 22],  // 니케아
  30: ['middle', -4, 22], // 테살로니카
  31: ['start', 13, 4],   // 트라페준타
  32: ['start', 18, 4],   // 부다
  33: ['middle', 14, -14],// 크라쿠프
  34: ['middle', -10, -14],// 프라하
  35: ['end', -12, 8],    // 두브로브니크
  36: ['end', -18, 4],    // 파리
  37: ['middle', 0, -14], // 아헨
  38: ['start', 13, 10],  // 밀라노
  39: ['middle', 0, 22],  // 마르세유
};

function roadKey(a, b) {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

function makeCurvedRoad(ca, cb, kind, idx) {
  const mx = (ca.x + cb.x) / 2;
  const my = (ca.y + cb.y) / 2;
  const dx = cb.x - ca.x;
  const dy = cb.y - ca.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const key = roadKey(ca.id, cb.id);
  const manual = ROAD_CURVES[key];
  const bend = manual != null
    ? manual
    : (kind === 'sea' ? 18 : ((idx % 2 === 0 ? 1 : -1) * Math.min(12, len * 0.08)));
  const cx = mx + nx * bend;
  const cy = my + ny * bend;
  return {
    key,
    d: `M${ca.x},${ca.y} Q${cx.toFixed(1)},${cy.toFixed(1)} ${cb.x},${cb.y}`,
    isSilk: SILK_TRUNK.has(key),
    isSea: kind === 'sea',
  };
}

// ===== 보로노이 세력권 경계 생성기 (1회 계산 후 캐시 — 렌더당 < 0.05ms) =====
function clipPolyHalfPlane(poly, nx, ny, c, edgeTag) {
  // Keep points where p.x*nx + p.y*ny <= c
  const n = poly.length;
  if (!n) return [];
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const da = a.x * nx + a.y * ny - c;
    const db = b.x * nx + b.y * ny - c;
    const aIn = da <= 0;
    const bIn = db <= 0;
    if (aIn && bIn) {
      out.push({ x: b.x, y: b.y, tag: b.tag });
    } else if (aIn && !bIn) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, tag: edgeTag });
    } else if (!aIn && bIn) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, tag: b.tag });
      out.push({ x: b.x, y: b.y, tag: b.tag });
    }
  }
  // Fix tag for newly clipped edge segment (connecting entry->exit uses edgeTag)
  const fixed = [];
  for (let i = 0; i < out.length; i++) {
    const p = out[i];
    const prev = out[(i - 1 + out.length) % out.length];
    const onPlane = Math.abs(p.x * nx + p.y * ny - c) < 0.05;
    const prevOnPlane = Math.abs(prev.x * nx + prev.y * ny - c) < 0.05;
    fixed.push({ x: p.x, y: p.y, tag: onPlane && prevOnPlane ? edgeTag : p.tag });
  }
  return fixed;
}

const VORONOI_CACHE = new Map();
function getVoronoiCells(westOpen) {
  const key = westOpen ? 'all' : 'east';
  if (VORONOI_CACHE.has(key)) return VORONOI_CACHE.get(key);
  const visible = CITIES.filter((c) => westOpen || c.region !== 'west');
  const cells = [];
  for (const ci of visible) {
    // 섬·반도 세력은 과도한 바다 침범 방지
    const rMax = ci.origin === 4 ? 58 : ci.origin === 0 ? 64 : (ci.origin >= 7 || ci.origin === 5) ? 72 : 76;
    const sides = 16;
    let poly = [];
    for (let k = 0; k < sides; k++) {
      const ang = (Math.PI * 2 * k) / sides;
      poly.push({
        x: Math.max(8, Math.min(MAP_W - 8, ci.x + Math.cos(ang) * rMax)),
        y: Math.max(8, Math.min(MAP_H - 8, ci.y + Math.sin(ang) * rMax)),
        tag: -1,
      });
    }
    for (const cj of visible) {
      if (cj.id === ci.id) continue;
      const dx = cj.x - ci.x;
      const dy = cj.y - ci.y;
      if (dx * dx + dy * dy > (rMax * 2.8) ** 2) continue;
      const mx = (ci.x + cj.x) / 2;
      const my = (ci.y + cj.y) / 2;
      const c = mx * dx + my * dy;
      poly = clipPolyHalfPlane(poly, dx, dy, c, cj.id);
      if (!poly.length) break;
    }
    if (poly.length >= 3) {
      cells.push({
        id: ci.id,
        points: poly.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
        edges: poly.map((p, i) => {
          const prev = poly[(i - 1 + poly.length) % poly.length];
          return { x1: prev.x, y1: prev.y, x2: p.x, y2: p.y, nbr: p.tag };
        }),
      });
    }
  }
  VORONOI_CACHE.set(key, cells);
  return cells;
}

// ===== 지형·수도별 정교한 건축 거점 실루엣 =====
function cityEmblemSvg(c, ownerColor, isCap) {
  const fillDark = '#151720';
  if (isCap) {
    // 대수도: 방패형 성채 메달 + 상단 왕관 성가퀴 + 세력 고유 인장(sealPath)
    const seal = NATIONS[c.owner]?.sealPath || '';
    return `
      <path d="M-11,-11 L-9,-17 L-5,-13 L0,-19 L5,-13 L9,-17 L11,-11 Z" fill="${ownerColor}" stroke="#f5dfa0" stroke-width="0.9" stroke-linejoin="round" />
      <circle r="13.5" fill="${fillDark}" stroke="${ownerColor}" stroke-width="2.9" />
      <circle r="10.8" fill="${ownerColor}" fill-opacity="0.18" stroke="#f6e0a2" stroke-width="0.7" stroke-opacity="0.78" />
      <g transform="translate(-7.2,-7.2) scale(0.6)">
        <path d="${seal}" fill="none" stroke="#fff3d4" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
      </g>
    `;
  }
  // 일반 거점: 지형별 미니어처 건축 실루엣
  const icon = (() => {
    switch (c.terrain) {
      case '고딕성':
        return '<path d="M-6,5 V-3 L-4,-7.5 L-2,-3 V-1 L0,-8.5 L2,-1 V-3 L4,-7.5 L6,-3 V5 Z" fill="#f5e6c4" stroke="#18120a" stroke-width="0.7" stroke-linejoin="round"/><rect x="-1.5" y="1" width="3" height="4" fill="#18120a"/>';
      case '성곽':
        return '<path d="M-6,5 V-4 H-3.8 V-2 H-1.5 V-4 H1.5 V-2 H3.8 V-4 H6 V5 Z" fill="#f5e6c4" stroke="#18120a" stroke-width="0.7" stroke-linejoin="round"/><path d="M-2,5 V1.8 A2,2 0 0 1 2,1.8 V5 Z" fill="#18120a"/>';
      case '산악':
        return '<path d="M-7,5 L-2.5,-4.5 L0.5,0.5 L3.2,-3.2 L7,5 Z" fill="#ede0c6" stroke="#18120a" stroke-width="0.7" stroke-linejoin="round"/><path d="M-3.7,-2 L-2.5,-4.5 L-1.2,-2 Z" fill="#fff"/>';
      case '사막':
        return '<path d="M-6,5 V0 Q-5,-5 0,-7 Q5,-5 6,0 V5 Z" fill="#f7e2b2" stroke="#18120a" stroke-width="0.7"/><line x1="0" y1="-9" x2="0" y2="-6.5" stroke="#f7e2b2" stroke-width="1"/><path d="M-1.8,5 V2 A1.8,1.8 0 0 1 1.8,2 V5 Z" fill="#18120a"/>';
      case '설원':
        return '<path d="M-5.5,5 V0 H5.5 V5 Z" fill="#e7f2fc" stroke="#18120a" stroke-width="0.7"/><path d="M-3.5,0 Q-3.5,-4.8 0,-7.5 Q3.5,-4.8 3.5,0 Z" fill="#cde3f8" stroke="#18120a" stroke-width="0.7"/>';
      default: // 평원: 깃발 달린 성문 망루
        return '<rect x="-5" y="-2" width="10" height="7" rx="0.8" fill="#f5e6c4" stroke="#18120a" stroke-width="0.7"/><line x1="0" y1="-2" x2="0" y2="-8" stroke="#f5e6c4" stroke-width="1.2"/><path d="M0,-8 L5.5,-5.8 L0,-3.6 Z" fill="' + ownerColor + '"/>';
    }
  })();
  return `
    <circle r="10.2" fill="${fillDark}" stroke="${ownerColor}" stroke-width="2.3" />
    <circle r="8.2" fill="${ownerColor}" fill-opacity="0.16" />
    ${icon}
  `;
}

// ===== 나침반 로즈 (16방위 앤틱 로즈) =====
function compassRoseSvg() {
  const ticks = Array.from({ length: 16 }, (_, i) => {
    const a = (i * 22.5 * Math.PI) / 180;
    const r0 = i % 4 === 0 ? 19 : i % 2 === 0 ? 22 : 24;
    return `<line x1="${(Math.sin(a) * r0).toFixed(1)}" y1="${(-Math.cos(a) * r0).toFixed(1)}" x2="${(Math.sin(a) * 27).toFixed(1)}" y2="${(-Math.cos(a) * 27).toFixed(1)}" stroke="#e6c77c" stroke-width="${i % 4 === 0 ? 1.4 : 0.7}" opacity="${i % 4 === 0 ? 0.9 : 0.45}"/>`;
  }).join('');
  return `
    <g transform="translate(1322,510)" class="compass-rose" pointer-events="none">
      <circle r="31" fill="rgba(9,11,17,0.68)" stroke="#e2bd6d" stroke-width="0.9" stroke-opacity="0.72"/>
      <circle r="27" fill="none" stroke="#e2bd6d" stroke-width="0.6" stroke-opacity="0.45" stroke-dasharray="2 3"/>
      ${ticks}
      <polygon points="0,-23 4.2,-4.2 0,0 -4.2,-4.2" fill="#f3d88e"/>
      <polygon points="0,-23 4.2,-4.2 0,0" fill="#b78834"/>
      <polygon points="0,23 4.2,4.2 0,0 -4.2,4.2" fill="#c9ba99"/>
      <polygon points="-23,0 -4.2,-4.2 0,0 -4.2,4.2" fill="#c9ba99"/>
      <polygon points="23,0 4.2,-4.2 0,0 4.2,4.2" fill="#c9ba99"/>
      <polygon points="-14,-14 -2.2,-6.5 0,0 -6.5,-2.2" fill="#d9b96f" opacity="0.8"/>
      <polygon points="14,-14 6.5,-2.2 0,0 2.2,-6.5" fill="#d9b96f" opacity="0.8"/>
      <polygon points="-14,14 -6.5,2.2 0,0 -2.2,6.5" fill="#a89878" opacity="0.72"/>
      <polygon points="14,14 2.2,6.5 0,0 6.5,2.2" fill="#a89878" opacity="0.72"/>
      <circle r="3.2" fill="#18120a" stroke="#f5dfa0" stroke-width="1"/>
      <text y="-34" text-anchor="middle" font-size="8.5" font-weight="700" fill="#f3d88e" font-family="serif" letter-spacing="1">N</text>
    </g>
  `;
}

// ===== 지도 외곽 도수 눈금 & 모서리 황동 장식 =====
function atlasFrameSvg() {
  const xTicks = [];
  for (let x = 70; x < MAP_W; x += 70) {
    const major = x % 280 === 0;
    const h = major ? 9 : 4.5;
    xTicks.push(`<line x1="${x}" y1="0" x2="${x}" y2="${h}" /><line x1="${x}" y1="${MAP_H}" x2="${x}" y2="${MAP_H - h}" />`);
  }
  const yTicks = [];
  for (let y = 58; y < MAP_H; y += 58) {
    const major = y % 174 === 0;
    const w = major ? 9 : 4.5;
    yTicks.push(`<line x1="0" y1="${y}" x2="${w}" y2="${y}" /><line x1="${MAP_W}" y1="${y}" x2="${MAP_W - w}" y2="${y}" />`);
  }
  const corners = [
    `M6,34 V6 H34`,
    `M${MAP_W - 34},6 H${MAP_W - 6} V34`,
    `M6,${MAP_H - 34} V${MAP_H - 6} H34`,
    `M${MAP_W - 34},${MAP_H - 6} H${MAP_W - 6} V${MAP_H - 34}`,
  ].map((d) => `<path d="${d}" fill="none" stroke="#e9c878" stroke-width="2.2" opacity="0.72" />`).join('');
  return `
    <g class="atlas-frame" pointer-events="none">
      <rect x="2" y="2" width="${MAP_W - 4}" height="${MAP_H - 4}" fill="none" stroke="#d9b766" stroke-width="1.2" stroke-opacity="0.45" />
      <g stroke="#e2bd6d" stroke-width="0.9" stroke-opacity="0.42">${xTicks.join('')}${yTicks.join('')}</g>
      ${corners}
    </g>
  `;
}

export function renderMapView(s, vt = { zoom: 1, panX: 0, panY: 0 }, mobileInsOpen = false, moveFromCity = null) {
  const pn = NATIONS[s.playerNation];
  const pnState = s.nations[s.playerNation];
  const sel = s.cities[s.selectedCity] || s.cities[0];
  const selOwner = NATIONS[sel.owner];
  const selOwnerState = s.nations[sel.owner];
  const isMine = sel.owner === s.playerNation;
  const westOpen = s.revealedRegions.includes('west');
  const targets = getAttackableTargets(s, s.playerNation);
  const targetMap = new Map(targets.map((x) => [x.city.id, x]));
  const canAtk = !isMine && targetMap.has(sel.id);
  const atkChk = canAtk ? canStartBattle(s, sel.id) : { ok: false, msg: '' };
  const ownedCount = getOwnedCities(s, s.playerNation).length;
  const expRec = getExpectedRecruit(s, sel.id);
  const promSum = getActivePromiseSummary(s);
  const activeYeonProm = (s.promises || []).find((p) => p.kind === 'yeona_pow' && p.era === s.era && (p.status === 'offered' || p.status === 'refused'));
  const cityHProm = !activeYeonProm ? getPendingHeroinePromise(s, sel.origin) : null;
  const cityHPromSpec = cityHProm ? HEROINE_PROMISE_SPECS[sel.origin] : null;
  const moveTargets = (moveFromCity != null && s.cities[moveFromCity]?.owner === s.playerNation)
    ? getMoveReachableCities(s, moveFromCity)
    : [];
  const moveTargetSet = new Set(moveTargets.map((c) => c.id));
  const skirmishSet = new Set((s.lastSeasonBattles || []).map((x) => x.cityId));
  const selSupplied = isCitySupplied(s, sel.id);
  const selPincer = !isMine ? getCityPincerInfo(s, sel.id, s.playerNation) : { count: 0, bonusPct: 0 };
  const selArmy = sel.army || { inf: 0, cav: 0, arc: 0, siege: 0 };
  const selGarrison = armyTotal(selArmy);
  const threat = getThreatClock(s);
  const missions = Array.isArray(s.missions) ? s.missions : [];
  const genRoster = getOwnedGeneralRoster(s);

  // 1) 보로노이 제국 영토 & 국경선
  const vCells = getVoronoiCells(westOpen);
  const terrFillSvg = vCells.map((cell) => {
    const city = s.cities[cell.id];
    const owner = NATIONS[city.owner];
    const isP = city.owner === s.playerNation;
    const isAlly = s.nations[city.owner]?.ally;
    const op = isP ? 0.21 : isAlly ? 0.16 : 0.125;
    return `<polygon points="${cell.points}" fill="${owner.color}" fill-opacity="${op}" class="terr-poly ${isP ? 'mine' : ''}" />`;
  }).join('');

  const borderBack = [];
  const borderFront = [];
  const coastRim = [];
  for (const cell of vCells) {
    const ca = s.cities[cell.id];
    const oa = NATIONS[ca.owner];
    for (const e of cell.edges) {
      const seg = `<line x1="${e.x1.toFixed(1)}" y1="${e.y1.toFixed(1)}" x2="${e.x2.toFixed(1)}" y2="${e.y2.toFixed(1)}" />`;
      if (e.nbr === -1) {
        coastRim.push(`<line x1="${e.x1.toFixed(1)}" y1="${e.y1.toFixed(1)}" x2="${e.x2.toFixed(1)}" y2="${e.y2.toFixed(1)}" stroke="${oa.color}" stroke-opacity="0.28" stroke-width="1.2" />`);
      } else if (e.nbr > cell.id) {
        const cb = s.cities[e.nbr];
        if (!cb || ca.owner === cb.owner) continue;
        const playerBorder = ca.owner === s.playerNation || cb.owner === s.playerNation;
        const enemyAlly = s.nations[ca.owner]?.ally || s.nations[cb.owner]?.ally;
        if (playerBorder && !enemyAlly) {
          borderBack.push(seg);
          borderFront.push(`<line x1="${e.x1.toFixed(1)}" y1="${e.y1.toFixed(1)}" x2="${e.x2.toFixed(1)}" y2="${e.y2.toFixed(1)}" stroke="${pn.color}" class="frontier-line player-front" />`);
        } else {
          borderBack.push(seg);
          borderFront.push(`<line x1="${e.x1.toFixed(1)}" y1="${e.y1.toFixed(1)}" x2="${e.x2.toFixed(1)}" y2="${e.y2.toFixed(1)}" stroke="${oa.color}" class="frontier-line rival-front" />`);
        }
      }
    }
  }
  const territorySvg = `
    <g class="map-territories" pointer-events="none">
      ${terrFillSvg}
      ${coastRim.join('')}
      <g stroke="rgba(8,10,16,0.38)" stroke-width="2.3" stroke-linecap="round">${borderBack.join('')}</g>
      ${borderFront.join('')}
    </g>
  `;

  // 2) 곡선 교역로 · 비단길 이중 금선 · 해상 항로
  const curvedRoads = ROADS.map(([a, b, kind], idx) => {
    const ca = CITIES[a], cb = CITIES[b];
    if (!westOpen && ca.region === 'west' && cb.region === 'west') return null;
    return makeCurvedRoad(ca, cb, kind, idx);
  }).filter(Boolean);

  const roadSvg = `
    <g class="map-roads" pointer-events="none">
      ${curvedRoads.map((r) => `<path d="${r.d}" class="map-road-shadow ${r.isSilk ? 'silk' : ''}" />`).join('')}
      ${curvedRoads.map((r) => `<path d="${r.d}" class="map-road ${r.isSea ? 'sea-route' : r.isSilk ? 'silk-route' : 'land-route'}" />`).join('')}
      ${curvedRoads.filter((r) => r.isSilk).map((r) => `<path d="${r.d}" class="silk-road-flow" />`).join('')}
    </g>
  `;

  // 3) 곡선 진군 리본 화살표 (선택 거점이 협공 대상이면 모든 인접 아군 거점에서 수렴하는 포위 화살표!)
  const marchArrowSvg = targets.flatMap(({ city, fromId }) => {
    if (!westOpen && city.region === 'west') return [];
    const isSelTgt = city.id === sel.id;
    const sources = isSelTgt ? (getCityPincerInfo(s, city.id, s.playerNation).fromIds || [fromId]) : [fromId];
    return sources.map((sid, sIdx) => {
      const fa = CITIES[sid], tb = CITIES[city.id];
      if (!fa || !tb) return '';
      const mx = (fa.x + tb.x) / 2, my = (fa.y + tb.y) / 2;
      const dx = tb.x - fa.x, dy = tb.y - fa.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const pad = city.capital ? 20 : 15.5;
      const endX = tb.x - (dx / len) * pad, endY = tb.y - (dy / len) * pad;
      const startX = fa.x + (dx / len) * (fa.capital ? 16 : 12.5), startY = fa.y + (dy / len) * (fa.capital ? 16 : 12.5);
      const nx = -dy / len, ny = dx / len;
      const curve = Math.min(24, len * 0.17) * (sIdx % 2 === 1 ? -1 : 1);
      const cx = mx + nx * curve, cy = my + ny * curve;
      const d = `M${startX.toFixed(1)},${startY.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${endX.toFixed(1)},${endY.toFixed(1)}`;
      return `
        <path d="${d}" class="march-ribbon-bg ${isSelTgt ? 'active' : ''}" />
        <path d="${d}" class="march-ribbon ${isSelTgt ? 'active' : ''} ${sources.length >= 2 && isSelTgt ? 'pincer' : ''}" marker-end="url(#${isSelTgt ? 'marchHeadGold' : 'marchHeadRed'})" />
        <path d="${d}" class="march-ribbon-flow ${isSelTgt ? 'active' : ''}" />
      `;
    });
  }).join('');

  const moveArrowSvg = moveTargets.map((tc) => {
    const fa = CITIES[moveFromCity], tb = CITIES[tc.id];
    const mx = (fa.x + tb.x) / 2, my = (fa.y + tb.y) / 2;
    const dx = tb.x - fa.x, dy = tb.y - fa.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len, ny = dx / len;
    const cx = mx + nx * 16, cy = my + ny * 16;
    return `<path d="M${fa.x},${fa.y} Q${cx.toFixed(1)},${cy.toFixed(1)} ${tb.x},${tb.y}" class="move-ribbon" />`;
  }).join('');

  // 4) 건축 성곽 거점 노드 + 주둔 병력 칩 + 보급/이동 표식
  const nodeSvg = s.cities.map((c) => {
    if (!westOpen && c.region === 'west') return '';
    const pos = CITIES[c.id];
    const owner = NATIONS[c.owner];
    const ownerSt = s.nations[c.owner];
    const isSel = c.id === sel.id;
    const isAtk = targetMap.has(c.id);
    const isMoveTgt = moveTargetSet.has(c.id);
    const isMoveSrc = moveFromCity === c.id;
    const isRaid = s.raidAlert?.cityId === c.id;
    const isRevolt = c.revolt >= 60;
    const isSkirmish = skirmishSet.has(c.id);
    const isSup = isCitySupplied(s, c.id);
    const isCap = !!c.capital;
    const gar = armyTotal(c.army);
    const garTxt = gar >= 1000 ? `${(gar / 1000).toFixed(1)}k` : `${gar}`;
    const r = isCap ? 14 : 10.5;
    const wallRatio = Math.max(0, Math.min(1, c.wall / Math.max(1, c.maxWall)));
    const circ = 2 * Math.PI * (r + 3.2);
    const dashLen = (circ * wallRatio).toFixed(1);
    const wInfo = WONDER_BY_CITY[c.id];
    const wLv = s.wonderLevels?.[c.id] || 1;
    const hasSealedHeroine = isCap && c.owner !== s.playerNation && s.heroines?.[c.origin] && !s.heroines[c.origin].open;
    const [anchor, lx, ly] = LBL_POS[c.id] || ['middle', 0, r + 15];
    const lblW = Math.max(36, c.name.length * 10.8 + 12);
    const pillX = anchor === 'end' ? lx - lblW + 4 : anchor === 'start' ? lx - 4 : lx - lblW / 2;
    const showPlate = isSel || isAtk || isRaid || isMoveTgt;
    const tipWonder = wInfo ? ` · ◆${wInfo.name}` : '';
    const tipExtra = c.owner === s.playerNation ? `주둔 ${gar.toLocaleString()}${isSup ? '' : '(고립)'}` : ownerSt.ally ? '동맹' : ownerSt.truceUntil > s.t ? '휴전' : `주둔 ${gar.toLocaleString()}`;
    return `
      <g class="map-node ${isSel ? 'sel' : ''} ${isAtk ? 'atk' : ''} ${isMoveTgt ? 'move-tgt' : ''} ${isMoveSrc ? 'move-src' : ''} ${isCap ? 'cap' : ''} ${c.owner === s.playerNation ? 'mine' : ''}"
         transform="translate(${pos.x},${pos.y})" data-act="${isMoveTgt ? 'move-to' : 'select-city'}" data-id="${c.id}"
         data-tip="${esc(c.name)}|${esc(owner.name)}${isCap ? ' 수도' : ''}|${esc(c.terrain)}${esc(tipWonder)}|성벽 ${c.wall}/${c.maxWall}|${esc(tipExtra)}">
        <ellipse cx="0" cy="${r * 0.58}" rx="${r + 2.5}" ry="${r * 0.44}" fill="rgba(0,0,0,0.48)" pointer-events="none" />
        ${isMoveTgt ? `<circle r="${r + 9}" class="move-tgt-ring" />` : ''}
        ${isSkirmish ? `<circle r="${r + 12}" class="skirmish-ring" />` : ''}
        ${isAtk && !isMoveTgt ? `<circle r="${r + 7.5}" class="atk-halo-solid" stroke="${isSel ? '#f7de96' : '#ff6b72'}" />` : ''}
        ${(isRaid || isRevolt) ? `<circle r="${r + 8.5}" class="danger-pulse" />` : ''}
        ${isSel ? `<circle r="${r + 11.5}" class="sel-ring-solid" />` : ''}
        ${wallRatio < 0.995 ? `
          <circle r="${r + 3.2}" fill="none" stroke="rgba(0,0,0,0.55)" stroke-width="2.1" transform="rotate(-90)" />
          <circle r="${r + 3.2}" fill="none" stroke="${wallRatio < 0.4 ? '#ff6464' : '#f2c15d'}" stroke-width="2.1"
                  stroke-dasharray="${dashLen} ${circ.toFixed(1)}" stroke-linecap="round" transform="rotate(-90)" />
        ` : ''}
        ${cityEmblemSvg(c, owner.color, isCap)}
        ${c.spec && CITY_SPECS[c.spec] ? `
          <g transform="translate(${r - 1.5},${-r + 1.5})" pointer-events="none">
            <circle r="5.2" fill="${CITY_SPECS[c.spec].color}" stroke="#0d0f15" stroke-width="0.9" />
            <text y="2.8" text-anchor="middle" font-size="6.8" font-weight="900" fill="#0d0f15">${CITY_SPECS[c.spec].badge}</text>
          </g>
        ` : ''}
        <g transform="translate(0,${r + 5.5})" pointer-events="none" class="gar-chip-g">
          <rect x="-15" y="-5" width="30" height="10" rx="3" fill="${!isSup ? '#6b2a14' : c.owner === s.playerNation ? '#13352b' : 'rgba(12,14,20,0.86)'}" stroke="${!isSup ? '#ff9f43' : owner.color}" stroke-width="0.7" />
          <text y="2.8" text-anchor="middle" class="gar-txt">${garTxt}</text>
        </g>
        ${wInfo ? `
          <g transform="translate(0,${isCap ? -r - 9.5 : -r - 7})" pointer-events="none">
            <path d="M0,-6 L2,-2 L6,0 L2,2 L0,6 L-2,2 L-6,0 L-2,-2 Z" fill="#fbe299" stroke="#231607" stroke-width="0.9" />
            ${wLv > 1 ? `<circle cx="7" cy="2" r="2.2" fill="#ff9f43" stroke="#18120a" stroke-width="0.6"/>` : ''}
            ${wLv > 2 ? `<circle cx="-7" cy="2" r="2.2" fill="#ffe066" stroke="#18120a" stroke-width="0.6"/>` : ''}
          </g>
        ` : ''}
        ${hasSealedHeroine ? `<circle cx="${r - 1.5}" cy="${-r + 1.5}" r="3.6" fill="#e0677a" stroke="#fff2d6" stroke-width="0.9" pointer-events="none"><title>궁정 인물</title></circle>` : ''}
        ${isCap && ownerSt.ally && c.owner !== s.playerNation ? `<circle cx="${-r + 1.5}" cy="${-r + 1.5}" r="4" fill="#5ec9a7" stroke="#0d1b16" stroke-width="1" pointer-events="none" />` : ''}
        ${(isRaid || isRevolt) ? `
          <g transform="translate(${-r + 0.5},${-r + 0.5})" pointer-events="none">
            <circle r="5.4" fill="#d93829" stroke="#ffe4b5" stroke-width="0.9" />
            <text y="3.1" text-anchor="middle" font-size="8.2" font-weight="900" fill="#fff">!</text>
          </g>
        ` : (!isSup && c.owner === s.playerNation ? `
          <g transform="translate(${-r + 0.5},${-r + 0.5})" pointer-events="none">
            <circle r="4.6" fill="#d97706" stroke="#fff" stroke-width="0.8" />
            <text y="2.8" text-anchor="middle" font-size="7" font-weight="900" fill="#fff">!</text>
          </g>
        ` : (c.occupied && c.owner === s.playerNation ? `<circle cx="${-r + 1.5}" cy="${-r + 1.5}" r="3.4" fill="#f2b84b" stroke="#1b1407" stroke-width="0.9" pointer-events="none" />` : ''))}
        ${showPlate ? `<rect x="${pillX}" y="${ly - 10.8}" width="${lblW}" height="14.5" rx="3" fill="rgba(10,12,18,0.88)" stroke="${isMoveTgt ? '#5ec9a7' : isSel ? '#f7df99' : isRaid ? '#ff6464' : '#ff7b7b'}" stroke-width="0.95" pointer-events="none" />` : ''}
        <text x="${lx}" y="${ly}" text-anchor="${anchor}" class="node-lbl ${isCap ? 'cap-lbl' : ''} ${isSel ? 'sel-lbl' : ''}">${esc(c.name)}</text>
      </g>`;
  }).join('');

  // 5) 유화풍 서방 안개(Sculpted Fog Bank + 미지 대륙 인장)
  const fogSvg = !westOpen ? `
    <g class="fog-west-layer" pointer-events="none">
      <defs>
        <linearGradient id="fogDeep" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#090d16" stop-opacity="0.96"/>
          <stop offset="72%" stop-color="#0f1420" stop-opacity="0.90"/>
          <stop offset="100%" stop-color="#191e2a" stop-opacity="0.35"/>
        </linearGradient>
        <linearGradient id="fogMist" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#1a1d28" stop-opacity="0.7"/>
          <stop offset="85%" stop-color="#2c2a2a" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#e8d29e" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path d="M0,0 H560 C538,52 576,118 548,176 C524,226 574,274 544,332 C516,388 564,448 536,508 C520,542 544,562 558,580 H0 Z" fill="url(#fogDeep)" />
      <path d="M0,0 H584 C562,64 598,132 566,192 C540,240 594,292 562,348 C536,396 582,458 552,516 C538,546 560,564 576,580 H0 Z" fill="url(#fogMist)" opacity="0.52" />
      <path d="M560,0 C538,52 576,118 548,176 C524,226 574,274 544,332 C516,388 564,448 536,508 C520,542 544,562 558,580" fill="none" stroke="#e2bd6d" stroke-opacity="0.22" stroke-width="1.1" stroke-dasharray="6 7" />
      <g transform="translate(240,290)" opacity="0.14">
        <circle r="96" fill="none" stroke="#e2bd6d" stroke-width="1.2" />
        <circle r="86" fill="none" stroke="#e2bd6d" stroke-width="0.7" stroke-dasharray="3 5" />
        <line x1="-108" y1="0" x2="108" y2="0" stroke="#e2bd6d" stroke-width="0.8" />
        <line x1="0" y1="-108" x2="0" y2="108" stroke="#e2bd6d" stroke-width="0.8" />
      </g>
      <text x="240" y="256" text-anchor="middle" class="fog-title">미지의 서방 대륙</text>
      <text x="240" y="284" text-anchor="middle" class="fog-sub">러시아(루스) · 비잔티움 · 동유럽 · 서유럽 (16거점)</text>
      <text x="240" y="311" text-anchor="middle" class="fog-sub dim">비단길 돌파 또는 상단 [서방 정찰] 버튼으로 해방</text>
      <path d="M168,327 H312" stroke="#e2bd6d" stroke-opacity="0.38" stroke-width="1" />
    </g>` : '';

  // 6) 곡선 경위선 + 비겹침 권역·해역·산맥 고지도 주석 + 16방위 나침반 + 도수 테두리
  const regionBadges = `
    <g class="map-graticule" pointer-events="none">
      <path d="M0,185 Q700,148 1400,185" />
      <path d="M0,378 Q700,340 1400,378" />
      <path d="M350,0 Q332,290 350,580" />
      <path d="M700,0 L700,580" />
      <path d="M1050,0 Q1068,290 1050,580" />
    </g>
    <text x="1215" y="92" text-anchor="middle" class="reg-label">EAST ASIA · 동아시아</text>
    <text x="760" y="108" text-anchor="middle" class="reg-label">SILK ROAD · 비단길</text>
    ${westOpen ? `<text x="215" y="508" text-anchor="middle" class="reg-label">EUROPE &amp; RUS · 러시아·유럽</text>` : ''}
    <text x="1220" y="486" text-anchor="middle" class="sea-label">동해 · 남중국해</text>
    <text x="824" y="446" text-anchor="middle" class="geo-label">티베트 · 히말라야</text>
    ${westOpen ? `
      <text x="214" y="405" text-anchor="middle" class="sea-label">지중해</text>
      <text x="434" y="294" text-anchor="middle" class="sea-label">흑해</text>
      <text x="546" y="346" text-anchor="middle" class="sea-label">카스피해</text>
    ` : ''}
    ${compassRoseSvg()}
    ${atlasFrameSvg()}
  `;

  // 7) 인스펙터 비주얼 헤더 배너 + 초상화 메달 + 전력 예측 게이지
  const fieldKey = TERRAIN_FIELD_MAP[sel.terrain] || 'plain';
  const insBannerUrl = window.ASSETS?.fields?.[fieldKey] || window.ASSETS?.bg?.field || '';
  const rulerPortrait = window.ASSETS?.rulers?.[sel.owner];
  const heroinePortrait = window.ASSETS?.heroines?.[sel.origin];
  const insPortrait = rulerPortrait || heroinePortrait || '';
  const wallPct = Math.round(Math.max(0, Math.min(100, (sel.wall / Math.max(1, sel.maxWall)) * 100)));
  const loyalPct = Math.round(Math.max(0, Math.min(100, sel.loyal)));
  const selIsSiege = sel.terrain === '성곽' || sel.terrain === '고딕성' || (sel.capital && sel.wall > 25);
  const estWall = selIsSiege ? Math.max(10, sel.wall - (hasDoctrine(s, 'esp_1') ? 18 : 0)) : 0;
  const bEst = Math.max(700, Math.round(selGarrison * 0.95 + selOwnerState.troops * 0.35 + (selIsSiege ? estWall * 6 : 0)));
  const aEst = Math.max(400, Math.round(pnState.troops * (selPincer.count >= 2 ? 1 + selPincer.bonusPct / 100 : 1)));
  const oddsRatio = aEst / Math.max(1, bEst);
  const oddsLabel = oddsRatio >= 1.25 ? '우세' : oddsRatio >= 0.85 ? '박빙' : '고전';
  const oddsCls = oddsRatio >= 1.25 ? 'win' : oddsRatio >= 0.85 ? 'even' : 'lose';
  const oddsBarW = Math.round(Math.max(12, Math.min(88, (aEst / Math.max(1, aEst + bEst)) * 100)));

  return `
  <section class="map-view season-${s.t % 4}">
    <div class="map-stage" id="map-stage">
      <div class="map-pan-layer" id="map-pan-layer" style="transform:translate3d(${vt.panX}px,${vt.panY}px,0) scale(${vt.zoom})">
        <div class="map-canvas-box">
          <img class="map-bg-img" src="${window.ASSETS?.bg?.eurasia || window.ASSETS?.bg?.map || ''}" alt="유라시아 전략 지도" draggable="false" decoding="async" />
          <div class="map-season-veil" aria-hidden="true"></div>
          <svg class="map-svg" viewBox="0 0 ${MAP_W} ${MAP_H}" preserveAspectRatio="xMidYMid meet">
            <defs>
              <marker id="marchHeadRed" viewBox="0 0 12 12" refX="8" refY="6" markerWidth="13" markerHeight="13" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
                <path d="M0.8,0.8 L11.2,6 L0.8,11.2 L3.4,6 Z" fill="#ff6b6b" stroke="#220709" stroke-width="0.9" />
              </marker>
              <marker id="marchHeadGold" viewBox="0 0 12 12" refX="8" refY="6" markerWidth="15.5" markerHeight="15.5" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
                <path d="M0.8,0.8 L11.2,6 L0.8,11.2 L3.4,6 Z" fill="#f9e097" stroke="#2b1c08" stroke-width="0.95" />
              </marker>
            </defs>
            ${territorySvg}
            ${regionBadges}
            ${roadSvg}
            ${marchArrowSvg}
            ${moveArrowSvg}
            ${fogSvg}
            ${nodeSvg}
          </svg>
        </div>
      </div>

      <div id="map-tooltip" class="map-tooltip glass-4" hidden></div>

      <div class="map-top-stack">
        <div class="map-top-left glass-3">
          <span class="dot" style="background:${pn.color}"></span>
          <strong>${esc(nationLabel(pn.id, pn.name))}</strong>
          <span class="conq-chip" title="패업 목표 22거점">${ownedCount}/40</span>
          ${(() => {
            const myRank = getEmpireRankings(s).find((x) => x.isPlayer)?.rank || 1;
            return `<button class="rank-chip" data-act="open-diplo" title="대륙 패권 순위 · 외교 회의실">#${myRank}</button>`;
          })()}
          <div class="conq-mini-bar desk-only"><div style="width:${Math.min(100, Math.round(ownedCount / 22 * 100))}%;background:${pn.color}"></div></div>
          <div class="desk-reg-btns desk-only">
            <button class="mrj-btn" data-act="jump-region" data-region="all">전체</button>
            <button class="mrj-btn" data-act="jump-region" data-region="east">${esc(t('regionBtnEast'))}</button>
            <button class="mrj-btn" data-act="jump-region" data-region="silk">${esc(t('regionBtnSilk'))}</button>
            <button class="mrj-btn" data-act="jump-region" data-region="west" ${!westOpen ? 'disabled' : ''}>${esc(t('regionBtnWest'))}</button>
          </div>
          <button class="btn ghost sm" data-act="open-diplo">${ico('scroll', 13)} ${esc(t('diploBtn'))}</button>
          <button class="btn gold sm" data-act="open-doctrine" title="제국 교리·장수 배치">${ico('compass', 13)} 군략 ${s.techPts || 0}</button>
          ${!westOpen ? `<button class="btn gold sm" data-act="reveal-west">${ico('fog', 13)} ${esc(t('revealWest'))}</button>` : ''}
        </div>

        <div class="mob-ctrl-row">
          <div class="mobile-region-jump glass-3" aria-label="권역 빠른 이동">
            <button class="mrj-btn" data-act="jump-region" data-region="all">전체</button>
            <button class="mrj-btn" data-act="jump-region" data-region="east">${esc(t('regionBtnEast'))}</button>
            <button class="mrj-btn" data-act="jump-region" data-region="silk">${esc(t('regionBtnSilk'))}</button>
            <button class="mrj-btn" data-act="jump-region" data-region="west" ${!westOpen ? 'disabled' : ''}>${esc(t('regionBtnWest'))}</button>
          </div>
          <div class="map-zoom-controls-mob glass-3">
            <button class="icon-btn" data-act="map-zoom" data-dir="fit" title="${esc(t('zoomFit'))}">${ico('fit', 14)}</button>
          </div>
        </div>

        ${moveFromCity != null ? `
          <div class="raid-alert-bar move-mode-bar glass-4">
            <span>${ico('arrow', 13)} <strong>${esc(s.cities[moveFromCity]?.name || '')}</strong> 군단 이동(${hasDoctrine(s, 'mob_1') ? '최대 2칸' : '인접'}): 목적지 아군 거점 클릭</span>
            <button class="mini-pill" data-act="cancel-move">취소</button>
          </div>
        ` : targets.length ? `
          <div class="target-strip glass-2" aria-label="출정 후보 목록">
            <span class="ts-lbl">전선 ${targets.length}</span>
            ${targets.slice(0, 6).map(({ city }) => {
              const p = getCityPincerInfo(s, city.id, s.playerNation);
              const hint = p.count >= 2 ? `협공+${p.bonusPct}%` : (WONDER_BY_CITY[city.id] ? '◆' : `${Math.round(armyTotal(city.army) / 100) / 10}k`);
              return `<button class="tgt-chip ${sel.id === city.id ? 'on' : ''}" data-act="select-city" data-id="${city.id}">${esc(city.name)} <small>${esc(hint)}</small></button>`;
            }).join('')}
          </div>
        ` : ''}

        ${missions.length || threat ? `
          <div class="mission-strip glass-2" aria-label="단기 임무 및 위협">
            ${missions.slice(0, 2).map((ms) => {
              const left = Math.max(0, ms.dueAt - s.t);
              const clickAttr = ms.kind === 'capture' ? `data-act="select-city" data-id="${ms.targetCityId}"` : (ms.kind === 'doctrine' ? `data-act="open-doctrine"` : (ms.kind === 'spec' ? `data-act="jump-spec-city"` : ''));
              return `<button class="ms-chip" ${clickAttr} title="보상: 금+${ms.gold} · 군략+${ms.tech}"><span>목표</span> ${esc(ms.title)} <small>${left}턴</small></button>`;
            }).join('')}
            ${threat ? `<span class="threat-pill ${threat.level}">${esc(threat.text)}</span>` : ''}
          </div>
        ` : ''}

        ${s.lastSeasonBattles?.length ? `
          <button class="skirmish-pill glass-2" data-act="select-city" data-id="${s.lastSeasonBattles[0].cityId}" title="최근 AI 교전 거점으로 이동">
            ${ico('battle', 12)} 지난 계절 교전 ${s.lastSeasonBattles.length}건 · ${esc(s.cities[s.lastSeasonBattles[0].cityId]?.name || '')}
          </button>
        ` : ''}
        ${s.raidAlert ? `
          <div class="raid-alert-bar glass-4">
            <span>${ico('skull', 13)} <strong>반격</strong> ${esc(s.raidAlert.cityName)} (${Math.max(0, s.raidAlert.dueAt - s.t)}턴)</span>
            <div class="ra-btns">
              <button class="mini-pill" data-act="raid-def" data-mode="fortify">수비(식320)</button>
              <button class="mini-pill" data-act="raid-def" data-mode="truce">정전(금520)</button>
              <button class="mini-pill" data-act="raid-def" data-mode="intel">첩보(금280)</button>
            </div>
          </div>
        ` : (promSum ? `<div class="promise-top-pill glass-3 desk-only">${esc(promSum)}</div>` : '')}
      </div>

      <div class="map-zoom-controls glass-3 desk-only">
        <button class="icon-btn" data-act="map-zoom" data-dir="in" title="${esc(t('zoomIn'))}">${ico('zoomIn', 15)}</button>
        <span class="zoom-lbl">${Math.round(vt.zoom * 100)}%</span>
        <button class="icon-btn" data-act="map-zoom" data-dir="out" title="${esc(t('zoomOut'))}">${ico('zoomOut', 15)}</button>
        <button class="icon-btn" data-act="map-zoom" data-dir="fit" title="${esc(t('zoomFit'))}">${ico('fit', 15)}</button>
      </div>

      <div class="map-legend glass-2 desk-only" aria-label="지도 범례">
        <span><i class="lg-dot"></i> ${esc(t('legendNode'))}</span>
        <span><i class="lg-dia"></i> ${esc(t('legendWonder'))}</span>
        <span><i class="lg-silk"></i> 비단길</span>
        <span><i class="lg-sea"></i> 해로</span>
        <span><i class="lg-arrow"></i> ${esc(t('legendArrow'))}</span>
      </div>

      <aside class="map-inspector glass-3 ${mobileInsOpen ? 'mob-open' : 'mob-compact'}" id="map-inspector">
        <div class="ins-banner ${insBannerUrl ? 'has-art' : ''}" ${insBannerUrl ? `style="background-image:url('${insBannerUrl}')"` : ''}>
          <div class="ins-banner-scrim"></div>
          <div class="ins-head">
            <div class="ins-portrait-slot desk-only" style="border-color:${selOwner.color}">
              ${insPortrait ? `<img src="${insPortrait}" alt="${esc(selOwner.name)}" loading="lazy" decoding="async" />` : `<svg viewBox="0 0 24 24" class="ins-seal-fallback"><path d="${selOwner.sealPath}" fill="none" stroke="${selOwner.color}" stroke-width="2" /></svg>`}
              <span class="ins-seal-badge" style="background:${selOwner.color}"><svg viewBox="0 0 24 24"><path d="${selOwner.sealPath}" fill="none" stroke="#101218" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg></span>
            </div>
            <div class="ins-title-group">
              <span class="ins-owner" style="color:${selOwner.color}">${esc(nationLabel(selOwner.id, selOwner.name))}${sel.capital ? '·수도' : ''} · ${esc(sel.terrain)}</span>
              <h3>${esc(sel.name)} <small class="mob-only-meta">${selGarrison.toLocaleString()} · 벽${sel.wall}</small></h3>
            </div>
            <div class="ins-head-right">
              <button class="mini-pill mob-toggle-btn" data-act="toggle-ins">${mobileInsOpen ? '접기 ▼' : '상세 ▲'}</button>
            </div>
          </div>
        </div>
        <div class="ins-detail-body">
          ${!selSupplied ? `<div class="badge-warn">${ico('skull', 12)} 보급 단절 (매턴 병력 −10% · 사기↓)</div>` : ''}
          ${selPincer.count >= 2 ? `<div class="badge-ok">${ico('battle', 12)} 협공 가능 +${selPincer.bonusPct}% (${selPincer.count}방면 포위)</div>` : ''}
          ${sel.revolt >= 70 ? `<div class="badge-warn">${ico('skull', 12)} 반란 위험 ${sel.revolt}%</div>` : ''}
          ${sel.taxHalted ? `<div class="badge-warn">세수 정지</div>` : ''}
          ${WONDER_BY_CITY[sel.id] ? `<div class="wonder-pill">${ico('trophy', 12)} <strong>${esc(WONDER_BY_CITY[sel.id].name)}</strong></div>` : ''}
          <div class="ins-stats">
            <div>
              <span>${esc(t('statWall'))}</span>
              <strong>${sel.wall}/${sel.maxWall}</strong>
              <i class="mini-gauge"><b style="width:${wallPct}%;background:${wallPct < 40 ? '#f06464' : wallPct < 75 ? '#f2b84b' : '#5ec9a7'}"></b></i>
            </div>
            <div><span>경제</span><strong>${sel.econ}</strong></div>
            <div><span>농업</span><strong>${sel.farm}</strong></div>
            <div>
              <span>충성</span>
              <strong>${sel.loyal}%</strong>
              <i class="mini-gauge"><b style="width:${loyalPct}%;background:${loyalPct < 45 ? '#f06464' : loyalPct < 70 ? '#f2b84b' : '#6bb8ff'}"></b></i>
            </div>
          </div>
          <div class="ins-units">
            <div><span>보</span><strong>${(selArmy.inf || 0).toLocaleString()}</strong></div>
            <div><span>기</span><strong>${(selArmy.cav || 0).toLocaleString()}</strong></div>
            <div><span>궁</span><strong>${(selArmy.arc || 0).toLocaleString()}</strong></div>
            <div><span>공</span><strong>${(selArmy.siege || 0).toLocaleString()}</strong></div>
          </div>
          ${isMine ? `
            <div class="spec-row" aria-label="거점 특화 건설">
              ${Object.values(CITY_SPECS).map((sp) => `
                <button class="mini-pill sp-btn ${sel.spec === sp.id ? 'on' : ''}" data-act="spec-city" data-id="${sel.id}" data-spec="${sp.id}" style="--sp-c:${sp.color}" title="${esc(sp.label)} (금 ${sp.gold}) · ${esc(sp.desc)}" ${sel.spec === sp.id || s.dayAP <= 0 || s.gold < sp.gold ? 'disabled' : ''}>${sp.badge}·${sp.label}</button>
              `).join('')}
            </div>
            <div class="spec-hint">${sel.spec && CITY_SPECS[sel.spec] ? `<strong>${esc(CITY_SPECS[sel.spec].label)}</strong> · ${esc(CITY_SPECS[sel.spec].desc)}` : '요새(700) · 병영(650) · 상단(600) · 공방(850)'}</div>
            <div class="gov-row">
              <span class="gov-lbl">태수: <strong>${sel.governor ? `${esc(sel.governor)} (${esc(getGeneralTrait(sel.governor).label)})` : '미배치'}</strong>${sel.governor ? ` · ${esc(getGeneralTrait(sel.governor).govDesc)}` : ''}</span>
              <button class="mini-pill" data-act="cycle-gov" data-id="${sel.id}" title="${sel.governor ? esc(getGeneralTrait(sel.governor).govDesc) : '보유 장수를 태수로 배치'}">${genRoster.length ? '교체' : '없음'}</button>
            </div>
          ` : ''}
          ${activeYeonProm && sel.id === 10 ? `<div class="promise-inline"><strong>${esc(activeYeonProm.title)}</strong><div class="pi-btns"><button class="mini-pill" data-act="prom-act" data-path="return_pows">포로송환</button><button class="mini-pill" data-act="prom-act" data-path="give_to_seoyeon">서연전달</button><button class="mini-pill" data-act="prom-act" data-path="march_zhongdu">중도강행</button></div></div>` : ''}
          ${cityHProm && cityHPromSpec ? `<div class="promise-inline"><strong>${esc(cityHPromSpec.title)}</strong><div class="pi-btns">${cityHPromSpec.paths.map((opt) => `<button class="mini-pill" data-act="prom-h-act" data-hid="${sel.origin}" data-path="${opt.key}" ${opt.ap && s.dayAP < opt.ap ? 'disabled' : ''}>${esc(opt.label)}</button>`).join('')}</div></div>` : ''}
        </div>

        <div class="ins-actions">
          ${isMine ? `
            <div class="unit-rec-row">
              ${Object.entries(UNIT_RECRUIT_SPECS).map(([k, sp]) => {
                const gCost = k === 'cav' ? Math.round(sp.gold * (getFactionGimmick(s.playerNation).cavCostMult || 1)) : sp.gold;
                return `<button class="mini-pill ur-btn" data-act="recruit-unit" data-id="${sel.id}" data-unit="${k}" title="금 ${gCost} · 식 ${sp.food} → ${sp.label} +${sp.gain}" ${s.dayAP <= 0 || s.gold < gCost || s.food < sp.food ? 'disabled' : ''}>+${sp.label}</button>`;
              }).join('')}
            </div>
            <div class="btn-row btn-row-3">
              <button class="btn ${moveFromCity === sel.id ? 'gold' : 'ghost'} sm" data-act="${moveFromCity === sel.id ? 'cancel-move' : 'start-move'}" data-id="${sel.id}" ${selGarrison < 200 ? 'disabled' : ''}>${moveFromCity === sel.id ? '이동 취소' : '군단 이동'}</button>
              <button class="btn ghost sm" data-act="rally-front" data-id="${sel.id}" title="인접 후방 거점 예비 병력 45%를 이곳으로 0-AP 집결">전선 집결</button>
              <button class="btn gold sm" data-act="fortify" data-id="${sel.id}" ${s.dayAP <= 0 ? 'disabled' : ''}>성벽 +24</button>
            </div>
            ${sel.capital && (s.wonderLevels?.[sel.id] || 1) < 3 ? `<button class="btn ghost sm" data-act="upgrade-wonder" data-id="${sel.id}" ${s.dayAP <= 0 || s.gold < 2400 * ((s.wonderLevels?.[sel.id] || 1) + 1) ? 'disabled' : ''}>${ico('trophy', 13)} 불가사의 Lv.${(s.wonderLevels?.[sel.id] || 1) + 1} (${(2400 * ((s.wonderLevels?.[sel.id] || 1) + 1)).toLocaleString()})</button>` : ''}
            <button class="btn ghost sm" data-act="hire-merc" ${s.dayAP <= 0 || s.gold < 2200 || s.food < 600 ? 'disabled' : ''}>${ico('troops', 13)} 용병 +1,900</button>
            ${sel.occupied ? `
              <div class="btn-row">
                <button class="btn ghost sm" data-act="pacify" data-id="${sel.id}" data-mode="1">수탈 +520금</button>
                <button class="btn ghost sm" data-act="pacify" data-id="${sel.id}" data-mode="2">위무 −320금</button>
              </div>
            ` : ''}
          ` : `
            ${canAtk ? `
              <div class="ins-odds">
                <div class="odds-top"><span>전력 ${aEst.toLocaleString()} : ~${bEst.toLocaleString()}</span><strong class="${oddsCls}">${oddsLabel}</strong></div>
                <div class="odds-bar"><i style="width:${oddsBarW}%;background:${pn.color}"></i></div>
              </div>
              <button class="btn crimson" data-act="start-battle" data-id="${sel.id}" ${atkChk.ok ? '' : 'disabled'}>${ico('battle', 15)} 출정 — ${esc(sel.name)}</button>
              ${!atkChk.ok ? `<span class="warn-xs">${esc(atkChk.msg)}</span>` : `<span class="muted xs">${esc(s.cities[selPincer.primaryId ?? targetMap.get(sel.id)?.fromId]?.name || '')} 출발${selPincer.count >= 2 ? ` · ${selPincer.count}방면 협공+${selPincer.bonusPct}%` : ''} · 군량 850</span>`}
            ` : `<span class="muted xs">인접 거점 확보 시 출정 가능</span>`}
            ${selOwnerState.alive ? `
              <div class="btn-row">
                <button class="btn ghost sm" data-act="envoy" data-id="${sel.owner}" ${s.dayAP <= 0 ? 'disabled' : ''}>${esc(t('envoyBtn'))}</button>
                ${selOwnerState.ally
                  ? `<button class="btn danger sm" data-act="break-ally" data-id="${sel.owner}">${esc(t('breakAllyBtn'))}</button>`
                  : `<button class="btn ghost sm" data-act="ally" data-id="${sel.owner}" ${selOwnerState.relation < 78 || s.dayAP <= 0 ? 'disabled' : ''}>${esc(t('allyBtn'))}</button>`}
              </div>
            ` : ''}
          `}
        </div>
        ${s.lastLedger ? `<div class="ledger-mini" title="직전 결산"><span>세+${s.lastLedger.revenue.toLocaleString()}</span><span>식+${s.lastLedger.harvest.toLocaleString()}</span><span>유지−${s.lastLedger.upkeep.toLocaleString()}</span><span>+${s.lastLedger.recruits}</span></div>` : ''}
      </aside>

      <div class="map-bottom-dock glass-4">
        <div class="dock-row-eco">
          <button class="dock-btn" data-act="recruit" title="금 480 · 식량 380 → +${expRec}" ${s.dayAP <= 0 ? 'disabled' : ''}>${ico('troops', 14)}<span>${esc(t('recruit'))} <small class="dock-meta">+${expRec}</small></span></button>
          <button class="dock-btn" data-act="farm" title="금 300" ${s.dayAP <= 0 ? 'disabled' : ''}>${ico('food', 14)}<span>${esc(t('farm'))}</span></button>
          <button class="dock-btn" data-act="trade" title="식량 500" ${s.dayAP <= 0 ? 'disabled' : ''}>${ico('gold', 14)}<span>${esc(t('trade'))}</span></button>
          <div class="dock-tax">
            <span class="desk-only">${esc(t('tax'))}</span>
            <button class="mini-pill ${s.tax === 0 ? 'on' : ''}" data-act="tax" data-v="0">${esc(t('taxLow'))}</button>
            <button class="mini-pill ${s.tax === 1 ? 'on' : ''}" data-act="tax" data-v="1">${esc(t('taxMid'))}</button>
            <button class="mini-pill ${s.tax === 2 ? 'on' : ''}" data-act="tax" data-v="2">${esc(t('taxHigh'))}</button>
          </div>
        </div>
        <div class="dock-row-turn">
          <button class="dock-btn night-cta" data-act="go-tab" data-tab="court">${ico('night', 14)}<span>궁정${s.courtUnread ? `<i class="tab-unread-dot">${s.courtUnread}</i>` : ''}</span></button>
          <button class="dock-btn gold-cta" data-act="next-season">${ico('day', 14)}<span>${esc(t('nextSeason'))}</span></button>
        </div>
      </div>
    </div>
  </section>`;
}
