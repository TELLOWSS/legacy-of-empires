// 제국의 혈통 V3.0 — 빌드 파이프라인 (에셋 최적화 · node --check 게이트 · Steam dist/ + 단독 HTML 동시 생성)
import fs from 'node:fs';
import path from 'node:path';
import { Script } from 'node:vm';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { STEAM_ACHIEVEMENTS } from './src/data/events.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(__dirname, 'src');
const ASSETS_SRC = path.join(__dirname, 'assets_src');
const DIST = path.join(__dirname, 'dist');
const DIST_ASSETS = path.join(DIST, 'assets');
const OUT_STANDALONE = path.join(ROOT, '제국의혈통_V3.html');

// Ensure dist subdirs & copy verified offline SIL OFL .woff2 fonts
for (const d of [DIST, DIST_ASSETS, path.join(DIST_ASSETS, 'bg'), path.join(DIST_ASSETS, 'heroines'), path.join(DIST_ASSETS, 'cgs'), path.join(DIST_ASSETS, 'icons'), path.join(DIST, 'audio', 'bgm'), path.join(DIST, 'audio', 'voice'), path.join(DIST, 'fonts')]) {
  fs.mkdirSync(d, { recursive: true });
}
for (const iconName of ['icon-192.png', 'icon-256.png', 'icon-512.png']) {
  const sp = path.join(ASSETS_SRC, 'icons', iconName);
  fs.copyFileSync(sp, path.join(DIST_ASSETS, 'icons', iconName));
}
const copiedFonts = [];
for (const fontName of ['NotoSerifKR-Bold.woff2', 'Pretendard-Regular.woff2', 'Pretendard-SemiBold.woff2']) {
  const sp = path.join(ASSETS_SRC, 'fonts', fontName);
  if (fs.existsSync(sp)) {
    fs.copyFileSync(sp, path.join(DIST, 'fonts', fontName));
    copiedFonts.push(fontName);
  }
}

// Helper: resize JPEG/PNG via Windows .NET System.Drawing (zero npm deps!)
function optimizeJpeg(srcPath, dstPath, maxW, quality = 84, cropAspect = 0) {
  const ext = path.extname(srcPath).toLowerCase();
  if (ext === '.webp') {
    fs.copyFileSync(srcPath, dstPath);
    return dstPath;
  }
  const ps = `
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile('${srcPath.replace(/'/g, "''")}')
$sx = 0; $sy = 0; $sw = $img.Width; $sh = $img.Height
if (${cropAspect} -gt 0) {
  $cur = $img.Width / [double]$img.Height
  if ($cur -lt ${cropAspect}) {
    $sh = [int]($img.Width / ${cropAspect})
    $sy = [int](($img.Height - $sh) / 2)
  } elseif ($cur -gt ${cropAspect}) {
    $sw = [int]($img.Height * ${cropAspect})
    $sx = [int](($img.Width - $sw) / 2)
  }
}
$tw = [Math]::Min(${maxW}, $sw)
$th = [int][Math]::Round($sh * ($tw / [double]$sw))
$bmp = New-Object System.Drawing.Bitmap($tw, $th, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.DrawImage($img, (New-Object System.Drawing.Rectangle(0, 0, $tw, $th)), (New-Object System.Drawing.Rectangle($sx, $sy, $sw, $sh)), [System.Drawing.GraphicsUnit]::Pixel)
$g.Dispose(); $img.Dispose()
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, ${quality}L)
$bmp.Save('${dstPath.replace(/'/g, "''")}', $codec, $ep)
$bmp.Dispose()
`;
  execFileSync('powershell.exe', ['-NoProfile', '-Command', "$ErrorActionPreference = 'Stop'\n" + ps], { stdio: 'inherit', windowsHide: true });
  return dstPath;
}

function optimizePng(srcPath, dstPath, maxW, alphaFloor = 18) {
  const ps = `
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile('${srcPath.replace(/'/g, "''")}')
$tw = [Math]::Min(${maxW}, $img.Width)
$th = [int][Math]::Round($img.Height * ($tw / [double]$img.Width))
$bmp = New-Object System.Drawing.Bitmap($tw, $th, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::Transparent)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.DrawImage($img, 0, 0, $tw, $th)
$g.Dispose(); $img.Dispose()
if (${alphaFloor} -gt 0) {
  $rect = New-Object System.Drawing.Rectangle(0, 0, $tw, $th)
  $data = $bmp.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadWrite, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $bytes = New-Object byte[] ($data.Stride * $th)
  [System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $bytes, 0, $bytes.Length)
  for ($i = 3; $i -lt $bytes.Length; $i += 4) {
    if ($bytes[$i] -lt ${alphaFloor}) {
      $bytes[$i] = 0; $bytes[$i-1] = 0; $bytes[$i-2] = 0; $bytes[$i-3] = 0
    }
  }
  [System.Runtime.InteropServices.Marshal]::Copy($bytes, 0, $data.Scan0, $bytes.Length)
  $bmp.UnlockBits($data)
}
$bmp.Save('${dstPath.replace(/'/g, "''")}', [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
`;
  execFileSync('powershell.exe', ['-NoProfile', '-Command', "$ErrorActionPreference = 'Stop'\n" + ps], { stdio: 'inherit', windowsHide: true });
  return dstPath;
}

function toDataUri(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mime = ext === '.webp' ? 'image/webp' : ext === '.png' ? 'image/png' : 'image/jpeg';
  return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

// 1. Copy/optimize clean background plates & painted transparent props (V3.8.1 PNGs preferred!)
const bgFiles = [
  ['title', ['clean/title.webp'], 'bg/title.webp', 1600, 0, 'jpeg'],
  ['eurasia', ['clean/eurasia_map.png', 'clean/eurasia_map.jpg'], 'bg/eurasia_map.jpg', 1400, 1400 / 580, 'jpeg'],
  ['map', ['clean/map.webp'], 'bg/map.webp', 1400, 0, 'jpeg'],
  ['field', ['clean/field.png', 'clean/field.webp'], 'bg/field.jpg', 1400, 16 / 9, 'jpeg'],
  ['war', ['clean/war.png', 'clean/war.webp'], 'bg/war.jpg', 1280, 16 / 9, 'jpeg'],
  ['night', ['clean/night.webp'], 'bg/night.webp', 1280, 0, 'jpeg'],
  ['fortressWall', ['clean/fortress_wall.png'], 'bg/fortress_wall.png', 520, 0, 'png'],
  ['lootChest', ['clean/loot_chest.png'], 'bg/loot_chest.png', 360, 0, 'png'],
];
const distBgMap = {};
const inlineBgMap = {};
for (const [key, candidates, relDst, maxW, cropAspect, mode] of bgFiles) {
  const sp = candidates.map((c) => path.join(ASSETS_SRC, c)).find((p) => fs.existsSync(p));
  if (!sp) continue;
  const actualDst = path.extname(sp).toLowerCase() === '.webp' ? relDst.replace(/\.(jpg|png)$/, '.webp') : relDst;
  const dp = path.join(DIST_ASSETS, actualDst);
  if (mode === 'png') {
    optimizePng(sp, dp, maxW, 18);
  } else {
    optimizeJpeg(sp, dp, maxW, 82, cropAspect);
  }
  distBgMap[key] = `assets/${actualDst}`;
  inlineBgMap[key] = toDataUri(dp);
}

// 2. Auto-scan heroines 0..9 (zero-code drop-in upgrade!)
const distHeroines = {};
const inlineHeroines = {};
for (let i = 0; i < 10; i++) {
  const jpg = path.join(ASSETS_SRC, 'heroines', `heroine_${i}.jpg`);
  const webp = path.join(ASSETS_SRC, 'heroines', `heroine_${i}.webp`);
  const sp = fs.existsSync(jpg) ? jpg : (fs.existsSync(webp) ? webp : null);
  if (sp) {
    const ext = path.extname(sp);
    const dp = path.join(DIST_ASSETS, 'heroines', `heroine_${i}${ext}`);
    optimizeJpeg(sp, dp, 640, 84);
    distHeroines[i] = `assets/heroines/heroine_${i}${ext}`;
    inlineHeroines[i] = toDataUri(dp);
  }
}

// 3. Auto-scan dedicated night CGs 0..9
const distCgs = {};
const inlineCgs = {};
for (let i = 0; i < 10; i++) {
  const jpg = path.join(ASSETS_SRC, 'cgs', `cg_${i}.jpg`);
  const webp = path.join(ASSETS_SRC, 'cgs', `cg_${i}.webp`);
  const sp = fs.existsSync(jpg) ? jpg : (fs.existsSync(webp) ? webp : null);
  if (sp) {
    const ext = path.extname(sp);
    const dp = path.join(DIST_ASSETS, 'cgs', `cg_${i}${ext}`);
    optimizeJpeg(sp, dp, 1280, 82);
    distCgs[i] = `assets/cgs/cg_${i}${ext}`;
    inlineCgs[i] = toDataUri(dp);
  }
}

// 4. Concatenate JS modules in strict dependency order
const moduleOrder = [
  'data/world.js',
  'data/heroines.js',
  'data/relics.js',
  'data/events.js',
  'data/wonders.js',
  'data/arcs.js',
  'data/i18n.js',
  'engine/audio.js',
  'engine/platform.js',
  'engine/state.js',
  'engine/promises.js',
  'engine/relationship.js',
  'engine/relics.js',
  'engine/dynasty.js',
  'engine/combat.js',
  'engine/economy.js',
  'engine/autoPilot.js',
  'ui/icons.js',
  'ui/titleView.js',
  'ui/mapView.js',
  'ui/battleFx.js',
  'ui/cineFx.js',
  'ui/battleView.js',
  'ui/courtView.js',
  'ui/dynastyView.js',
  'ui/archiveView.js',
  'ui/modals.js',
  'main.js',
];

function stripModules(code) {
  return code
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s+(?=(const|let|var|(?:async\s+)?function|class)\b)/gm, '');
}

const bundleBody = moduleOrder.map((rel) => {
  const raw = fs.readFileSync(path.join(SRC, rel), 'utf8');
  return `\n/* === ${rel} === */\n${stripModules(raw)}`;
}).join('\n');

const wrappedJs = `(() => {\n'use strict';\n${bundleBody}\n})();\n`;

// Both HTML targets use classic scripts. node --check on a .js path can accept ESM.
new Script(wrappedJs, { filename: 'bloodline_v3_bundle.js' });
console.log('[OK] Classic script syntax passed!');

const css = fs.readFileSync(path.join(SRC, 'styles', 'main.css'), 'utf8');

function buildHtml(assetsObj, isDist = false) {
  const pwaHead = isDist ? `\n<link rel="manifest" href="manifest.json" />\n<link rel="apple-touch-icon" href="assets/icons/icon-192.png" />` : '';
  const fontFaceCss = (isDist && copiedFonts.length) ? `
@font-face { font-family: "Noto Serif KR"; src: url("fonts/NotoSerifKR-Bold.woff2") format("woff2"); font-weight: 700; font-style: normal; font-display: swap; }
@font-face { font-family: "Pretendard"; src: url("fonts/Pretendard-Regular.woff2") format("woff2"); font-weight: 400; font-style: normal; font-display: swap; }
@font-face { font-family: "Pretendard"; src: url("fonts/Pretendard-SemiBold.woff2") format("woff2"); font-weight: 600 800; font-style: normal; font-display: swap; }
` : '';
  const swBoot = isDist ? `\n<script>if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { navigator.serviceWorker.register('./sw.js').catch(err => console.warn('Offline install failed', err)); }</script>` : '';
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="theme-color" content="#0a0b0f" />${pwaHead}
<title>제국의 혈통 V3.7 — LEGACY OF EMPIRES : THRONE &amp; DESIRE</title>
<style>
${fontFaceCss}${css}
</style>
</head>
<body>
<div id="app"></div>
<div id="toast" class="toast" role="status" aria-live="polite"></div>
<script>
window.ASSETS = ${JSON.stringify(assetsObj)};
window.__BLOODLINE_VOICE_ENABLED__ = false;
</script>
<script>
${wrappedJs}
</script>${swBoot}
</body>
</html>`;
}

// 6. Emit Steam PC dist/index.html + standalone 제국의혈통_V3.html + metadata READMEs
const distHtml = buildHtml({ bg: distBgMap, heroines: distHeroines, cgs: distCgs }, true);
fs.writeFileSync(path.join(DIST, 'index.html'), distHtml, 'utf8');

const standaloneHtml = buildHtml({ bg: inlineBgMap, heroines: inlineHeroines, cgs: inlineCgs }, false);
fs.writeFileSync(OUT_STANDALONE, standaloneHtml, 'utf8');

fs.writeFileSync(path.join(DIST, 'steam_achievements.json'), JSON.stringify({
  app: 'LEGACY_OF_EMPIRES_V3',
  achievements: STEAM_ACHIEVEMENTS,
}, null, 2), 'utf8');

// Ship the actual runtime inventory, including icons and future optional audio files.
const core = ['index.html', 'manifest.json', 'steam_achievements.json'];
for (const dir of ['assets', 'fonts', 'audio']) {
  for (const file of fs.readdirSync(path.join(DIST, dir), { recursive: true }).sort()) {
    if (/\.(?:png|jpe?g|webp|woff2|ogg)$/i.test(file)) core.push(dir + '/' + file.replaceAll('\\', '/'));
  }
}
if (copiedFonts.length !== 3 || Object.keys(distBgMap).length !== bgFiles.length ||
    Object.keys(distHeroines).length !== 10 || Object.keys(distCgs).length !== 10) {
  throw new Error('Missing V3.6 game assets or fonts');
}
const template = fs.readFileSync(path.join(__dirname, 'sw.template.js'), 'utf8');
const revision = createHash('sha256').update(template);
for (const file of core) revision.update(file).update(fs.readFileSync(path.join(DIST, file)));
const worker = template.replace('__REVISION__', revision.digest('hex').slice(0, 20))
  .replace('__CORE__', JSON.stringify(core, null, 2));
fs.writeFileSync(path.join(DIST, 'sw.js'), worker);
console.log('[OK] Offline precache:', core.length, 'files');

fs.writeFileSync(path.join(DIST, 'audio', 'README.md'), `# V3.0 오디오 · 성우 보이스 배치 안내\n\n- **BGM 슬롯**: \`audio/bgm/nation_{0..9}.ogg\` (미배치 시 내장 Web Audio 10대 문명권 선율 자동 재생)\n- **성우 보이스 슬롯**: \`audio/voice/h{0..9}_{cue}.ogg\` (\`cue\`: \`talk\`, \`feast\`, \`bribe\`, \`night_intro\`, \`night_wild\`, \`night_tender\`, \`marry\`, \`child\`, \`betray\`)\n- 보이스 파일 배치 후 \`dist/index.html\`에서 \`window.__BLOODLINE_VOICE_ENABLED__ = true;\` 로 전환하면 자동 재생됩니다.\n`, 'utf8');

fs.writeFileSync(path.join(DIST, 'fonts', 'README.md'), `# V3.6 오프라인 폰트 (SIL OFL 1.1 · Steam/Mobile dist 번들 완료)\n\n- \`NotoSerifKR-Bold.woff2\` (1,008.5 KB · \`@fontsource/noto-serif-kr@5.1.0\`)\n- \`Pretendard-Regular.woff2\` (747.9 KB · \`pretendard@1.3.9\`)\n- \`Pretendard-SemiBold.woff2\` (767.4 KB · \`pretendard@1.3.9\`)\n\n상업적 재배포·게임 내 번들링 허용 (SIL Open Font License 1.1). \`dist/index.html\`에는 자동 \`@font-face\` 연결되어 있습니다.\n`, 'utf8');

fs.writeFileSync(path.join(DIST, 'audio', 'AUDIO_PROVENANCE.md'), `# V3.2 외부 음원 · 성우 보이스 출처 및 상업적 라이선스 대장 (Steam 제출용)\n\n> Steam 상점 등록 시 AI 생성 오디오/보이스 사용 여부를 반드시 **AI Content Disclosure**에 기재하고, 아래 표에 각 파일의 생성 플랫폼·플랜·날짜·프롬프트를 기록하세요.\n\n| 파일명 | 종류 | 생성 도구 / 플랜 | 상업적 이용 확인 | 비고 |\n| --- | --- | --- | --- | --- |\n| \`bgm/nation_0.ogg\` | 고려 테마 | (예: Google AI Studio Paid / Manus / CC0) | □ 확인 | 가야금·현악·북 |\n| \`voice/h0_talk.ogg\` | 서연 접견 | (예: 유료 TTS API / 성우 녹음) | □ 확인 | 타인 목소리 복제 금지 |\n`, 'utf8');

const mbStandalone = (fs.statSync(OUT_STANDALONE).size / (1024 * 1024)).toFixed(2);
const kbDist = (fs.statSync(path.join(DIST, 'index.html')).size / 1024).toFixed(1);
console.log(`[DONE] Standalone: ${OUT_STANDALONE} (${mbStandalone} MB)`);
console.log(`[DONE] Steam dist: ${path.join(DIST, 'index.html')} (${kbDist} KB + external assets/)`);
console.log(`[INFO] Heroines bundled: ${Object.keys(distHeroines).length}/10 | Dedicated CGs: ${Object.keys(distCgs).length}/10`);
