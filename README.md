# Avhishek Mobile App — Preview APK (`preview-apk` branch)

This isolated branch hosts only the standalone Android sideload preview APK for testing on physical `arm64-v8a` Android phones. Source code lives on `feat/avhishek-mobile-app` (kept binary-free).

## Latest Build — `v1.1.0` (`versionCode: 2`)

- **File**: `avhishek-v1.1.0-preview-arm64.apk`
- **Direct Download**: https://raw.githubusercontent.com/theavhishek/avhishek-app/preview-apk/avhishek-v1.1.0-preview-arm64.apk
- **Size**: `40,790,613` bytes (`39 MB`)
- **SHA-256**: `82930e271617177a253e8581d24dad51fc5e09fcb1036c66e8900b6c9372f740`
- **Package**: `in.avhishek.app` (`minSdkVersion=24`, `targetSdkVersion=36`, `compileSdkVersion=37`)
- **Signing**: `CN=Android Debug` (certificate SHA-256 `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`) — installs directly over `v1.0.0`!
- **Source Commit**: `b4c07da` (`feat/avhishek-mobile-app`)

### What's New in `v1.1.0`

- **Stays inside the native app**: internal `avhishek.in` links inside reviews, updates, recaps, and legal pages now route natively via Expo Router (`useSmartLink()`). Removed `"Open ... on avhishek.in"` redirect buttons.
- **6 Embedded Native Card Calculators** right inside Card Reviews (zero redirect):
  - HSBC Live+
  - IndusInd Kiwi (Free vs Neon)
  - Swiggy HDFC (Ornge vs BLCK)
  - PhonePe HDFC (Ultimo vs Uno)
  - BoBCARD Cashback
  - IDFC FIRST Hello Cashback
- **Adaptive Liquid Glass & Native `@uiarc`-Inspired UI/Motion Kit** (`expo-blur`, `expo-linear-gradient`, `expo-glass-effect`, Reanimated 4):
  - Floating `LiquidTabBar` with gliding pill indicator
  - Frosted `GlassSurface` panels with hairline specular rims & ambient glow
  - Interactive `ArcWalletStack` card deck on Home & My Cards
  - Gliding `ArcSegmentedControl`, `ArcChipGroup`, `ArcAccordion`, `ArcAnimatedCounter`, `ArcUsageMeter`, `ArcSplitBar`, `ArcAnnouncementBar`, `ArcTimelineItem`, `ArcStatusDot`, `ArcCopyButton`, `ArcSkeleton`, and `ArcToastProvider`
