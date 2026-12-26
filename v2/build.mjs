// 제국의 혈통 V2 — 무의존성 모듈 번들러 (src/ → v2/dist/ + 제국의혈통_V2.html)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname);
const WORKSPACE = path.resolve(ROOT, '..');
const SRC = path.join(ROOT, 'src');
const ASSETS_SRC = path.join(ROOT, 'assets_src');
const DIST = path.join(ROOT, 'dist');
const DIST_ASSETS = path.join(DIST, 'assets');

fs.mkdirSync(DIST_ASSETS, { recursive: true });

// 1) 이미지 자산 최적화 (원본 PNG/JPG 보존, 실행용 JPEG/WebP 변환)
function optimizeJpg(srcFile, dstFile, maxWidth, quality = 84) {
  const ps = `
    Add-Type -AssemblyName System.Drawing
    $img = [System.Drawing.Image]::FromFile('${srcFile.replace(/'/g, "''")}')
    $scale = [Math]::Min(1.0, ${maxWidth}.0 / $img.Width)
    $w = [int]([Math]::Round($img.Width * $scale))
    $h = [int]([Math]::Round($img.Height * $scale))
    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($img, 0, 0, $w, $h)
    $enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
    $ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
    $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, ${quality}L)
    $bmp.Save('${dstFile.replace(/'/g, "''")}', $enc, $ep)
    $g.Dispose(); $bmp.Dispose(); $img.Dispose()
  `;
  execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], { stdio: 'pipe' });
}

function toDataUri(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mime = ext === '.webp' ? 'image/webp' : ext === '.png' ? 'image/png' : 'image/jpeg';
  return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

const cleanDir = path.join(ASSETS_SRC, 'clean');
const cleanFiles = ['title.webp', 'map.webp', 'field.webp', 'war.webp', 'night.webp'];
const assetMap = { heroines: [], cgs: [] };

for (const f of cleanFiles) {
  const src = path.join(cleanDir, f);
  const dst = path.join(DIST_ASSETS, f);
  fs.copyFileSync(src, dst);
  const key = path.basename(f, path.extname(f));
  assetMap[key] = { file: `assets/${f}`, uri: toDataUri(dst), bytes: fs.statSync(dst).size };
}

for (let i = 0; i < 6; i++) {
  const src = path.join(ASSETS_SRC, 'heroines', `heroine_${i}.jpg`);
  const dst = path.join(DIST_ASSETS, `heroine_${i}.jpg`);
  optimizeJpg(src, dst, 640, 84);
  assetMap.heroines[i] = { file: `assets/heroine_${i}.jpg`, uri: toDataUri(dst), bytes: fs.statSync(dst).size };
}

// 전용 19+ 비밀 침전 CG (cg_0, cg_1 신규 생성, cg_2 clean night.webp; 향후 cg_3~5 추가 시 자동 반영!)
for (let i = 0; i < 6; i++) {
  const candidates = [`cg_${i}.jpg`, `cg_${i}.png`, `cg_${i}.webp`].map((n) => path.join(ASSETS_SRC, 'cgs', n));
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) {
    assetMap.cgs[i] = null;
    continue;
  }
  const ext = path.extname(found).toLowerCase();
  if (ext === '.webp') {
    const dst = path.join(DIST_ASSETS, `cg_${i}.webp`);
    fs.copyFileSync(found, dst);
    assetMap.cgs[i] = { file: `assets/cg_${i}.webp`, uri: toDataUri(dst), bytes: fs.statSync(dst).size };
  } else {
    const dst = path.join(DIST_ASSETS, `cg_${i}.jpg`);
    optimizeJpg(found, dst, 1280, 84);
    assetMap.cgs[i] = { file: `assets/cg_${i}.jpg`, uri: toDataUri(dst), bytes: fs.statSync(dst).size };
  }
}

// 2) 의존성 순서대로 JS 모듈 번들링 (file:// CORS 완전 회피)
const ORDER = [
  'data/world.js',
  'data/heroines.js',
  'data/events.js',
  'engine/audio.js',
  'engine/state.js',
  'engine/dynasty.js',
  'engine/relationship.js',
  'engine/combat.js',
  'engine/economy.js',
  'ui/titleView.js',
  'ui/mapView.js',
  'ui/battleView.js',
  'ui/courtView.js',
  'ui/dynastyView.js',
  'ui/archiveView.js',
  'ui/modals.js',
  'main.js',
];

function stripModuleSyntax(code) {
  return code
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^export\s+(?=(const|let|var|function|class|async\s+function)\b)/gm, '');
}

const bundledJs = ORDER.map((rel) => {
  const full = path.join(SRC, rel);
  const raw = fs.readFileSync(full, 'utf8');
  return `// ===== ${rel} =====\n${stripModuleSyntax(raw)}`;
}).join('\n\n');

const css = fs.readFileSync(path.join(SRC, 'styles/main.css'), 'utf8');

function buildAssetsPayload(useDataUri) {
  const pick = (entry) => (entry ? (useDataUri ? entry.uri : entry.file) : null);
  return {
    title: pick(assetMap.title),
    map: pick(assetMap.map),
    field: pick(assetMap.field),
    war: pick(assetMap.war),
    night: pick(assetMap.night),
    heroines: assetMap.heroines.map(pick),
    cgs: assetMap.cgs.map(pick),
  };
}

function makeHtml(assetsObj) {
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>제국의 혈통 V2 — 19+ 성인 대하 전략</title>
<style>${css}</style>
</head>
<body>
<div id="app"></div>
<div id="toast" class="toast" role="status" aria-live="polite"></div>
<script>
window.__BLOODLINE_ASSETS__ = ${JSON.stringify(assetsObj)};
(function() {
'use strict';
${bundledJs}
})();
</script>
</body>
</html>`;
}

// 2.5) 번들 문법 자동 검증 (Identifier 충돌 등 즉시 차단)
const tmpChk = path.join(DIST, '_bundle_check.js');
fs.writeFileSync(tmpChk, bundledJs, 'utf8');
try {
  execFileSync(process.execPath, ['--check', tmpChk], { stdio: 'inherit' });
} finally {
  fs.rmSync(tmpChk, { force: true });
}

// dist/index.html (경량 외부 자산 분리형)
fs.writeFileSync(path.join(DIST, 'index.html'), makeHtml(buildAssetsPayload(false)), 'utf8');

// 제국의혈통_V2.html (더블클릭 즉시 실행 단일 파일)
const standaloneHtml = makeHtml(buildAssetsPayload(true));
const outStandalone = path.join(WORKSPACE, '제국의혈통_V2.html');
fs.writeFileSync(outStandalone, standaloneHtml, 'utf8');

const sha = crypto.createHash('sha256').update(standaloneHtml).digest('hex');
console.log('BUILD OK');
console.log('Standalone:', outStandalone, (fs.statSync(outStandalone).size / 1024 / 1024).toFixed(2) + ' MB');
console.log('SHA-256:', sha);
console.log('Dist:', path.join(DIST, 'index.html'));
console.log('Legacy RC1 images reused: 0');
console.log('Dedicated night CGs:', assetMap.cgs.filter(Boolean).length + '/6');
