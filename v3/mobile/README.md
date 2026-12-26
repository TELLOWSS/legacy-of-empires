# 모바일 패키징 안내 (Web/PWA · Android APK/AAB · 배포 전략)

## 1. 원격 모바일 접속 (가장 추천 · GitHub Pages HTTPS PWA)
집 밖(LTE/5G)에서 PC를 켜 두지 않고도 접속하고 **홈 화면 설치 + 오프라인 65파일 캐시(`sw.js`)**까지 쓰려면 GitHub Pages 배포를 사용합니다.
- 저장소 `Settings → Pages → Source`를 **`GitHub Actions`**로 한 번만 설정하면 [`.github/workflows/deploy-pages.yml`](../../.github/workflows/deploy-pages.yml)이 `main` 푸시마다 자동 배포합니다.
- 배포 주소: `https://tellowss.github.io/legacy-of-empires/` *(활성화 완료)*
- **Vercel 연동**: 루트 [`vercel.json`](../../vercel.json)에 `outputDirectory: "v3/dist"` 및 `cleanUrls: false`가 설정되어 있으므로 Vercel에서 저장소 Import → Deploy만 누르면 자동 동기화됩니다.
- **Android Chrome**: 우측 상단 메뉴 `⋮ → 홈 화면에 추가` (오프라인 실행·진동 알림 지원)
- **iOS Safari**: 하단 공유 버튼 `□↑ → 홈 화면에 추가` *(iOS Safari 구버전은 `.ogg` Vorbis 재생이 제한될 수 있으며, 이 경우 내장 Web Audio 합성 BGM으로 자동 전환됩니다.)*

## 1-1. 동일 Wi-Fi 즉시 테스트 (`serve_lan.mjs`)
```powershell
node v3/mobile/serve_lan.mjs
```
- 출력된 `http://<PC_IP>:8080/` 주소로 같은 Wi-Fi의 스마트폰에서 바로 접속할 수 있습니다. *(HTTPS가 아니므로 PWA 설치·오프라인 서비스 워커는 GitHub Pages 주소에서 테스트하세요.)*

## 1-2. 반응형 지원
- 세로(`390×844`, `360×740`) 및 가로(`844×390`) 자동 대응
- 칙령 반자동 정지 시 `navigator.vibrate([40, 30, 60])` 진동 알림 (Android 지원)

## 2. Capacitor 기반 Android APK 빌드 절차
```bash
cd v3/mobile
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync
npx cap open android
```
- **Web 디렉터리**: `../dist` (`capacitor.config.json`에 설정 완료)
- **아이콘 소스**: `v3/assets_src/icons/icon-512.png`

## 3. 성인물(19+) 모바일 스토어 배포 주의사항
- **Google Play / Apple App Store**는 노골적인 성인물(AO) 등록을 제한/거절합니다.
- **권장 듀얼 채널**:
  1. **PC / Steam Deck**: **Steam Adult-Only (19+)** + 성인 인증/내용 고지
  2. **모바일**: **직접 배포 Android APK** (또는 한국 **ONE store 19+ / 성인 인증 웹 PWA**) 병행 운영
  3. 스토어 일반판을 별도로 내려면 **성인 수위 토글 분리 빌드**를 구성하세요.
