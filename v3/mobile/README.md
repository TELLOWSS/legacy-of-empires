# 모바일 패키징 안내 (Web/PWA · Android APK/AAB · 배포 전략)

## 1. 즉시 설치 가능한 PWA (`v3/dist/`)
`v3/dist/` 폴더를 HTTPS 호스팅(예: Vercel / Cloudflare Pages / 자체 서버)에 올리면 Android Chrome · iOS Safari에서 **홈 화면 추가(설치형 앱)** 와 **오프라인 캐시(`sw.js`)** 가 즉시 작동합니다.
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
