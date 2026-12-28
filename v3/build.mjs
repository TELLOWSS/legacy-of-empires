// 제국의 혈통 V3.0 — 빌드 파이프라인 (에셋 최적화 · node --check 게이트 · Steam dist/ + 단독 HTML 동시 생성)
import fs from 'node:fs';
import path from 'node:path';
import { Script } from 'node:vm';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { STEAM_ACHIEVEMENTS } from './src/data/events.js';
import { HEROINES, getBanterScene } from './src/data/heroines.js';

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

// Helper: resize JPEG/PNG via Windows .NET System.Drawing or Python Pillow (zero npm deps!)
function optimizeJpeg(srcPath, dstPath, maxW, quality = 84, cropAspect = 0) {
  const ext = path.extname(srcPath).toLowerCase();
  if (ext === '.webp') {
    fs.copyFileSync(srcPath, dstPath);
    return dstPath;
  }
  if (process.platform !== 'win32') {
    const py = `
import sys
from PIL import Image
src, dst, max_w, qual, crop = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5])
im = Image.open(src).convert('RGB')
sx, sy, sw, sh = 0, 0, im.width, im.height
if crop > 0:
    cur = im.width / float(im.height)
    if cur < crop:
        sh = int(im.width / crop)
        sy = int((im.height - sh) / 2)
    elif cur > crop:
        sw = int(im.height * crop)
        sx = int((im.width - sw) / 2)
im = im.crop((sx, sy, sx + sw, sy + sh))
tw = min(max_w, sw)
th = int(round(sh * (tw / float(sw))))
im = im.resize((tw, th), Image.Resampling.BICUBIC)
im.save(dst, 'JPEG', quality=qual, optimize=True)
`;
    execFileSync('python3', ['-c', py, srcPath, dstPath, String(maxW), String(quality), String(cropAspect)], { stdio: 'inherit' });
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
  if (process.platform !== 'win32') {
    const py = `
import sys
from PIL import Image
src, dst, max_w, floor = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
im = Image.open(src).convert('RGBA')
tw = min(max_w, im.width)
th = int(round(im.height * (tw / float(im.width))))
im = im.resize((tw, th), Image.Resampling.BICUBIC)
if floor > 0:
    data = bytearray(im.tobytes())
    for i in range(3, len(data), 4):
        if data[i] < floor:
            data[i-3] = data[i-2] = data[i-1] = data[i] = 0
    im = Image.frombytes('RGBA', im.size, bytes(data))
im.save(dst, 'PNG', optimize=True)
`;
    execFileSync('python3', ['-c', py, srcPath, dstPath, String(maxW), String(alphaFloor)], { stdio: 'inherit' });
    return dstPath;
  }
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

// 3.5. Auto-scan V4.0 expansion buckets (zero-code drop-in for terrains, relics, units, rulers, generals, wonders!)
function scanOptionalBucket(subDir, stripPrefix, maxW, quality, mode) {
  const srcDir = path.join(ASSETS_SRC, subDir);
  const distMap = {};
  const inlineMap = {};
  if (!fs.existsSync(srcDir)) return { distMap, inlineMap };
  const dstDir = path.join(DIST_ASSETS, subDir);
  fs.mkdirSync(dstDir, { recursive: true });
  for (const name of fs.readdirSync(srcDir).sort()) {
    if (!/\.(?:png|jpe?g|webp)$/i.test(name)) continue;
    const sp = path.join(srcDir, name);
    const base = name.replace(/\.(?:png|jpe?g|webp)$/i, '');
    const key = stripPrefix && base.startsWith(stripPrefix) ? base.slice(stripPrefix.length) : base;
    const outExt = mode === 'png' ? '.png' : (path.extname(name).toLowerCase() === '.webp' ? '.webp' : '.jpg');
    const dp = path.join(dstDir, `${base}${outExt}`);
    if (mode === 'png') optimizePng(sp, dp, maxW, 12);
    else optimizeJpeg(sp, dp, maxW, quality);
    distMap[key] = `assets/${subDir}/${base}${outExt}`;
    inlineMap[key] = toDataUri(dp);
  }
  return { distMap, inlineMap };
}
const fieldsBucket = scanOptionalBucket('fields', 'field_', 1280, 76, 'jpeg');
const relicsBucket = scanOptionalBucket('relics', 'relic_', 220, 82, 'jpeg');
const unitsBucket = scanOptionalBucket('units', 'unit_', 260, 0, 'png');
const rulersBucket = scanOptionalBucket('rulers', 'ruler_', 640, 82, 'jpeg');
const generalsBucket = scanOptionalBucket('generals', 'gen_', 512, 82, 'jpeg');
const wondersBucket = scanOptionalBucket('wonders', 'wonder_', 512, 82, 'jpeg');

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
  'engine/v6.js',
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
  'ui/conquest.js',
  'ui/battleView.js',
  'ui/courtView.js',
  'ui/dynastyView.js',
  'ui/archiveView.js',
  'ui/modals.js',
  'ui/tutorial.js',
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

const css = ['main.css', 'conquest.css', 'tutorial.css'].map(name => fs.readFileSync(path.join(SRC, 'styles', name), 'utf8')).join('\n');

// Only mastered clips listed here enter either build. Compare the recording script to live dialogue.
const lines = JSON.parse(fs.readFileSync(path.join(ASSETS_SRC, 'audio/lines.json'), 'utf8'));
const tracks = {title:'왕관의 무게', map:'국경 너머', battle:'공성의 북', court:'등불 아래'};
const audioFiles = {}, audioInline = {};
const inventory = [];
for (const key of [...Object.keys(tracks), ...Object.keys(lines)]) {
  const rel = 'audio/' + (tracks[key] ? 'bgm/' : 'voice/') + key + '.ogg';
  if (!tracks[key]) {
    const [,id,cue] = /^h([0-9])_(home|captured|talk|talk_a|talk_b)$/.exec(key) || [];
    const h = HEROINES[id], sc = getBanterScene(Number(id)).talk;
    const text = {home:h.firstHome, captured:h.firstCaptured, talk:sc.prompt, talk_a:sc.a.reply, talk_b:sc.b.reply}[cue];
    if (!lines[key] || text?.match(/“([^”]+)”/)?.[1] !== lines[key]) throw Error('Voice script mismatch: ' + key);
  }
  const bytes = fs.readFileSync(path.join(ASSETS_SRC, rel));
  if (bytes.toString('ascii',0,4) !== 'OggS' || !bytes.includes('vorbis')) throw Error(rel);
  fs.writeFileSync(path.join(DIST, rel), bytes);
  audioFiles[key] = rel;
  audioInline[key] = 'data:audio/ogg;base64,' + bytes.toString('base64');
  inventory.push('| ' + rel + ' | ' + (tracks[key] || lines[key]) + ' | ' + createHash('sha256').update(bytes).digest('hex') + ' |');
}
function buildHtml(assetsObj, isDist = false) {
  const pwaHead = isDist ? `\n<link rel="manifest" href="manifest.json" />\n<link rel="icon" type="image/png" href="assets/icons/icon-192.png" />\n<link rel="apple-touch-icon" href="assets/icons/icon-192.png" />` : '';
  const fontFaceCss = (isDist && copiedFonts.length) ? `
@font-face { font-family: "Noto Serif KR"; src: url("fonts/NotoSerifKR-Bold.woff2") format("woff2"); font-weight: 700; font-style: normal; font-display: swap; }
@font-face { font-family: "Pretendard"; src: url("fonts/Pretendard-Regular.woff2") format("woff2"); font-weight: 400; font-style: normal; font-display: swap; }
@font-face { font-family: "Pretendard"; src: url("fonts/Pretendard-SemiBold.woff2") format("woff2"); font-weight: 600 800; font-style: normal; font-display: swap; }
` : '';
  const swBoot = isDist ? `\n<script>if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { const hadCtrl = !!navigator.serviceWorker.controller; let reloaded = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtrl && !reloaded) { reloaded = true; location.reload(); } }); navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => reg.update().catch(() => {})).catch(err => console.warn('Offline install failed', err)); }</script>` : '';
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-title" content="제국의 혈통" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="theme-color" content="#0a0b0f" />${pwaHead}
<title>제국의 혈통 V7.3 — LEGACY OF EMPIRES : THRONE &amp; DESIRE</title>
<style>
${fontFaceCss}${css}
</style>
</head>
<body>
<div id="app"></div>
<div id="toast" class="toast" role="status" aria-live="polite"></div>
<script>
window.ASSETS = ${JSON.stringify(assetsObj)};
window.BLOODLINE_AUDIO = ${JSON.stringify(isDist ? audioFiles : audioInline)};
</script>
<script>
${wrappedJs}
</script>${swBoot}
</body>
</html>`;
}

// 6. Emit Steam PC dist/index.html + standalone 제국의혈통_V3.html + metadata READMEs
const distHtml = buildHtml({
  bg: distBgMap, heroines: distHeroines, cgs: distCgs,
  fields: fieldsBucket.distMap, relics: relicsBucket.distMap, units: unitsBucket.distMap,
  rulers: rulersBucket.distMap, generals: generalsBucket.distMap, wonders: wondersBucket.distMap,
}, true);
fs.writeFileSync(path.join(DIST, 'index.html'), distHtml, 'utf8');
fs.writeFileSync(path.join(DIST, '.nojekyll'), '', 'utf8');

const standaloneHtml = buildHtml({
  bg: inlineBgMap, heroines: inlineHeroines, cgs: inlineCgs,
  fields: fieldsBucket.inlineMap, relics: relicsBucket.inlineMap, units: unitsBucket.inlineMap,
  rulers: rulersBucket.inlineMap, generals: generalsBucket.inlineMap, wonders: wondersBucket.inlineMap,
}, false);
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
  throw new Error('Missing V3.9 game assets or fonts');
}
const template = fs.readFileSync(path.join(__dirname, 'sw.template.js'), 'utf8');
const revision = createHash('sha256').update(template);
for (const file of core) revision.update(file).update(fs.readFileSync(path.join(DIST, file)));
const worker = template.replace('__REVISION__', revision.digest('hex').slice(0, 20))
  .replace('__CORE__', JSON.stringify(core, null, 2));
fs.writeFileSync(path.join(DIST, 'sw.js'), worker);
console.log('[OK] Offline precache:', core.length, 'files');

fs.writeFileSync(path.join(DIST, 'audio', 'README.md'), `# 제국의 혈통 오디오 시연판

서고 → 시스템에서 인물 음성을 미리 듣고 채널별 음량을 조절할 수 있습니다.
BGM은 타이틀·지도·전투·궁정에 맞춰 바뀝니다. 파일을 읽지 못하면 기존 합성 음악으로 전환합니다.
음성이 없는 장면은 자막만 표시합니다. 인물 음성은 한국어입니다.

원본 OGG는 v3/assets_src/audio에 두고 녹음한 문장은 lines.json에 등록한 뒤 node v3/build.mjs로 빌드합니다.
[수록 목록과 검토 상태](AUDIO_PROVENANCE.md)
`);

fs.writeFileSync(path.join(DIST, 'fonts', 'README.md'), `# V3.6 오프라인 폰트 (SIL OFL 1.1 · Steam/Mobile dist 번들 완료)\n\n- \`NotoSerifKR-Bold.woff2\` (1,008.5 KB · \`@fontsource/noto-serif-kr@5.1.0\`)\n- \`Pretendard-Regular.woff2\` (747.9 KB · \`pretendard@1.3.9\`)\n- \`Pretendard-SemiBold.woff2\` (767.4 KB · \`pretendard@1.3.9\`)\n\n상업적 재배포·게임 내 번들링 허용 (SIL Open Font License 1.1). \`dist/index.html\`에는 자동 \`@font-face\` 연결되어 있습니다.\n`, 'utf8');

fs.writeFileSync(path.join(DIST, 'audio', 'AUDIO_PROVENANCE.md'), `# 오디오 제작 기록 · 2026-12-26

OpenAI Sound로 사전 생성한 오리지널 기악곡과 가상 성인 인물의 한국어 합성 음성을 사용했습니다.
기존 곡이나 실존 인물의 녹음을 입력하지 않았습니다. 대사는 게임 원문에서 가져왔습니다.
음악 반복 구간과 대사 여백을 편집하고 음량을 맞춰 48 kHz OGG Vorbis로 변환했습니다. 효과음과 대체 음악은 기존 Web Audio 합성입니다.
게임 실행 중 생성이나 음성 전송은 없습니다. 내부 시연용이며 상업 배포 전 이용 조건과 유사성 검토, Steam 설문 확인이 남았습니다.

| 파일 | 곡명 또는 녹음 대본 | SHA-256 |
| --- | --- | --- |
${inventory.join('\n')}
`);

const mbStandalone = (fs.statSync(OUT_STANDALONE).size / (1024 * 1024)).toFixed(2);
const kbDist = (fs.statSync(path.join(DIST, 'index.html')).size / 1024).toFixed(1);
console.log(`[DONE] Standalone: ${OUT_STANDALONE} (${mbStandalone} MB)`);
console.log(`[DONE] Steam dist: ${path.join(DIST, 'index.html')} (${kbDist} KB + external assets/)`);
console.log(`[INFO] Heroines: ${Object.keys(distHeroines).length}/10 | CGs: ${Object.keys(distCgs).length}/10 | Fields: ${Object.keys(fieldsBucket.distMap).length} | Relics: ${Object.keys(relicsBucket.distMap).length} | Units: ${Object.keys(unitsBucket.distMap).length}`);
