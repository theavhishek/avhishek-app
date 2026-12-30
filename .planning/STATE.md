# Project State (`STATE.md`)

**Last Updated**: `2026-12-30T05:23:00Z`
**Active Branch**: `feat/avhishek-mobile-app` (branched from `chore/dev-environment-setup` `bbad64d`)
**Current Phase**: **v1.1.0 complete** — native internal routing (zero website redirect buttons), 6 embedded per-card reward calculators, adaptive Liquid Glass + 19 native `@uiarc`-inspired UI/motion components, standalone `arm64-v8a` preview APK rebuilt (`39 MB`, `versionCode 2`, `debug.keystore` signed)
**Remote Branches**: `origin/feat/avhishek-mobile-app` (source, binary-free) · `origin/preview-apk` (isolated orphan branch hosting downloadable preview APK)

## Completed Tasks

- **Phase 0 (Environment Setup, `bbad64d`)**: GSD Core `v1.26.0`, 16 official Expo skills, 11 custom skills, Context7 MCP, `.coderabbit.yaml`, controlled execution loop, `.planning/` memory, `.github/workflows/ci.yml`, `verify-env.mjs` (`PASS 57 | WARN 0 | FAIL 0`).
- **Phases 1–10 (`v1.0.0`, `7fa0875`–`77a0fbf`)**: Full native 5-tab Expo SDK 58 app, shared sync, calculators, offline SQLite KV, visual QA, docs, and first standalone preview APK on `origin/preview-apk`.
- **v1.1.0 Upgrade (Liquid Glass + `@uiarc` Native Ports + Zero Redirects)**:
  - Installed `expo-blur` (`~58.0.7`), `expo-linear-gradient` (`~58.0.4`), `expo-glass-effect` (`~58.0.6`).
  - Added `useSmartLink()` + `isInternalAppLink()` so all internal `avhishek.in` links inside reviews/articles/recaps/legal open natively via Expo Router; removed `"Open ... on avhishek.in"` redirect buttons across `cards/[slug].tsx`, `updates/[slug].tsx`, `recap/[slug].tsx`, and `legal/[page].tsx`.
  - Built 6 pure-TS per-card reward calculators (`src/features/calculators/core/card-calcs.ts` + `src/shared/ui/card-reward-calc.tsx`) embedded directly inside `/cards/[slug]` (HSBC Live+, IndusInd Kiwi Free vs Neon, Swiggy HDFC Ornge vs BLCK, PhonePe HDFC Ultimo vs Uno, BoBCARD Cashback, IDFC FIRST Hello Cashback).
  - Built native React Native + Reanimated 4 ports of `@uiarc` patterns (`src/shared/ui/arc/`): `GlassSurface`, `AmbientBackdrop`, `LiquidTabBar` (using Expo Router SDK 58 `emitter`/`navigateToTab`), `ArcWalletStack`, `ArcSegmentedControl`, `ArcChipGroup`, `ArcAccordion`, `ArcAnimatedCounter`, `ArcUsageMeter`, `ArcSplitBar`, `ArcAnnouncementBar`, `ArcTimelineItem`, `ArcStatusDot`, `ArcCopyButton`, `ArcSkeleton`, `ArcButton`, `ArcPressable` (`containerStyle`), `ArcSectionReveal`, and `ArcToastProvider`.
  - Fixed `AccessibilityInfo.isReduceTransparencyEnabled` web/older-Android guard, Home `3×2` quick-tools grid layout inside `ArcPressable`, `ArcUsageMeter` label/value wrapping, `ArcWalletStack` scrim/title fit, and `search.tsx` trailing `·`.
  - Bumped `app.config.ts` to `version: '1.1.0'`, `versionCode: 2` (installs cleanly over v1.0.0) and aligned splash backgrounds (`#F5F6F8` / `#090A0C`).

## Pending Tasks (Owner / Windows 11 Pro)

1. **Physical Android QA**: install `avhishek-v1.1.0-preview-arm64.apk` over v1.0.0 and check Android 12+ `BlurView` glass rendering, haptics, `ArcWalletStack` feel, predictive back, native SQLite restart persistence, keyboard avoidance, TalkBack, UPI deep links, and cold-start speed.
2. **Optional remaining 10 card calculators**: port `boi`, `cashin`, `eternal`, `hsbc-one`, `pixel`, `rewardz`, `simplycash`, `slice-s`, `unity`, `zepto` into `CARD_CALCULATORS`.
3. **Optional live sync upgrade**: review and PR `docs/website-sync-proposal/build-mobile-api.mjs` into `theavhishek/abhishek-credit-cards` (zero cost on Vercel).
4. **Optional Firebase FCM**: create Firebase project, download `google-services.json` outside Git (`docs/FIREBASE-SETUP.md`).
5. **Play Store launch**: confirm `in.avhishek.app`, upload keystore / Play App Signing, host `/.well-known/assetlinks.json`, update privacy policy (`docs/PLAY-STORE-CHECKLIST.md`).
6. **Minor `feeSummary` cleanup**: tighten `sync-website-data.mjs` for 4 review intros.

## Testing Summary

- `npm test`: **14/14 PASS** (core calculators + 6 new per-card calculators + INR formatting)
- `npm run test:parity`: **581/581 exact matches** vs `avhishek.in`
- `npm run typecheck`: **0 errors**
- `npm run lint`: **0 errors, 0 warnings**
- `npm run format`: **PASS**
- `npx expo export --platform web --output-dir dist-web`: **PASS**
- `npx expo prebuild --platform android --no-install`: **PASS** (`versionCode 2`, `versionName "1.1.0"`)
- `./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a`: **PASS** (`9m 23s`, `40,790,613` B / `39 MB`, SHA-256 `82930e271617177a253e8581d24dad51fc5e09fcb1036c66e8900b6c9372f740`, `apksigner` OK, embedded Hermes `7.40 MB`)
- RN-Web Chromium screenshots (19 routes/viewports + 4 scroll captures): **PASS** (`0` console/page errors, `0` overflows)

## Session Handover

Read `GEMINI.md`, `.planning/STATE.md`, `docs/TESTING-REPORT.md`, and `docs/FEATURE-COVERAGE.md` before continuing. On Windows 11 Pro, run `npm install` and test `avhishek-v1.1.0-preview-arm64.apk` (from `origin/preview-apk`) on a physical Android phone.
