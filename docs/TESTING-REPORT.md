# Testing & Quality Assurance Report (`avhishek-app`)

Date: `2026-12-29`
Branch: `feat/avhishek-mobile-app`
Environment: Remote Linux VM (`Ubuntu 24.04.5 LTS`, Node `v22.23.5`, OpenJDK `21.0.13.0.3`, Android SDK `android-34/35/36`, `build-tools 33.0.2/34.0.0/35.0.0`, `platform-tools 37.0.1`).

## 1. Automated Checks Run & Exact Results

| Check | Exact Command | Result |
| --- | --- | --- |
| **TypeScript (`strict`)** | `npm run typecheck` (`tsc --noEmit`) | **PASS** (0 errors) |
| **ESLint** | `npm run lint` (`eslint .`) | **PASS** (0 errors, 0 warnings) |
| **Prettier** | `npm run format:check` | **PASS** (`All matched files use Prettier code style!`) |
| **Unit Tests** | `npm test` (`node --experimental-strip-types --test ...`) | **PASS** (`14/14`: 8 core engine invariants + 6 flagship card calculators + 5 Indian formatting tests — note: `calculators.test.ts` runs 9 test blocks, `inr.test.ts` runs 5) |
| **Website Parity** | `AVHISHEK_SITE_DIR=.../scratch/site npm run test:parity` | **PASS** (`581/581` exact matches vs `avhishek.in` source engines) |
| **Expo Doctor** | `npx expo-doctor` | **19/20 PASS** (prior v1.0.0 run; `typescript` `5.9.3` vs expected `~6.0.3`; not re-run after adding `expo-blur`, `expo-linear-gradient`, `expo-glass-effect`) |
| **Dependency Audit** | `npm audit --audit-level=high` | **8 transitive advisories** (6 moderate, 2 high: `domutils`/`css-what` via `react-native-svg` → `lucide-react-native`, and `minimatch` via `@expo/fingerprint` → `expo`; only `--force` option downgrades to `expo@52.0.49` — NOT applied) |
| **Environment Check** | `node .agents/scripts/verify-env.mjs` | **PASS (57) \| WARN (0) \| FAIL (0)** |
| **Security Grep (`src/`)** | `rg` for `WebView`, `eval(`, `new Function`, `dangerouslySetInnerHTML`, `AsyncStorage`, `expo-av`, `@react-navigation/`, `http://`, PAN/CVV/OTP inputs | **CLEAN** (direct `@react-navigation/bottom-tabs` import removed; `LiquidTabBarProps` derived from `expo-router` `Tabs`) |
| **Web Export (RN-Web)** | `npx expo export --platform web --output-dir dist-web` | **PASS** (via `src/shared/storage/kv.web.ts` adapter — zero WASM dependency) |
| **Android Prebuild (CNG)** | `npx expo prebuild --platform android --no-install` | **PASS** (`versionCode 2`, `versionName "1.1.0"`; autolinked `expo-blur`, `expo-linear-gradient`, `expo-glass-effect`; hardened manifest) |
| **Native Standalone Preview APK (`v1.1.0`)** | `android/` → `./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a` (with official Google Maven Central GCS mirror init script & `-Xmx4096m -XX:MaxMetaspaceSize=1024m`) | **PASS** — `39 MB` (`40,790,613` B), SHA-256 `82930e271617177a253e8581d24dad51fc5e09fcb1036c66e8900b6c9372f740`. `apksigner verify` OK (`CN=Android Debug` sideload key, SHA-256 `fac61745…` — installs cleanly over v1.0.0); `assets/index.android.bundle` (`7,402,996` B Hermes) & `libhermesvm.so` (`2,705,536` B) embedded (no Metro needed). `minSdkVersion=24`, `targetSdkVersion=36`, `compileSdkVersion=37`. Merged APK has ZERO dangerous permissions (`CAMERA`/`LOCATION`/`CONTACTS`/`SMS`/`STORAGE`/`MIC` all absent). |

## 2. Visual Screenshot Review (RN-Web Chromium Preview — NOT Android Emulator)

> **Important honesty note**: Android Emulator binary, system images, AVDs, and `/dev/kvm` are unavailable on this remote Linux VM. All screenshots below were captured in **headless Chromium against the RN-Web export (`dist-web/`)** at Android phone viewports (`390×844` light & dark + `360×800` compact) via Playwright. Native Android blur shader rendering, haptics, gestures, and TalkBack verification remain required on a physical Android phone.

- **19 route/theme/viewport cases + 4 scroll captures** (including `05_card_review_light_scrolled` showing the native Kiwi vs Neon calculator and `06_card_review_dark_scrolled` showing the native HSBC Live+ calculator).
- **Metrics on every route**: `0` console errors, `0` page errors, `0` horizontal overflows (including `360×800`), `₹` glyph verified crisp in `Bricolage Grotesque`, `Geist`, and `Geist Mono`.

### Bugs Caught & Fixed During Visual QA

- **v1.0.0 fixes**: `tx-charges.tsx` issuer lookup bug, `feeSummary` boilerplate, Update Reader header overlap, `pay-bill.tsx` dedupe, `360px` alert date wrap, `saved-screen.tsx` subtitle, `loan-emi.tsx` donut label (`Total`), `offers-screen.tsx` movie cap hint.
- **v1.1.0 fixes**:
  1. **`LiquidTabBar` Expo Router SDK 58 contract** (`src/shared/ui/arc/liquid-tab-bar.tsx`): derived props directly from `Tabs` component (`emitter` + `navigateToTab`) instead of legacy React Navigation props (`navigation.emit`/`navigate`).
  2. **`AccessibilityInfo.isReduceTransparencyEnabled` guard** (`src/shared/ui/arc/glass.tsx`): caught unguarded web/older-Android crash during Chromium QA and guarded with `Platform.OS !== 'web'` + `typeof ... === 'function'`.
  3. **Home quick-tools grid collapse** (`src/shared/ui/arc/motion.tsx`, `src/screens/home-screen.tsx`): added `containerStyle` on `ArcPressable` so `width: '30%', flexGrow: 1` applies to the outer `Pressable` (`3 × 2` grid verified on `390px` and `360px`).
  4. **`ArcUsageMeter` value wrap** (`src/shared/ui/arc/controls.tsx`): `flex: 1` on label and `flexShrink: 0` on value keeps `₹1,44,000 / ₹1,50,000` on one line.
  5. **`ArcWalletStack` scrim & title fit** (`src/shared/ui/arc/wallet-stack.tsx`): deepened bottom scrim (`0.74`) and switched to `17.5px` 2-line title so bright card artwork remains legible.
  6. **Search trailing middle dot** (`src/app/search.tsx`): filtered empty issuer before joining with `' · '`.

### Minor Remaining Polish Items (Non-Blocking)

- 4 card review HTML pages (`phonepe-hdfc`, `unity-bank-vibe`, `swiggy-hdfc`, `rbl-jalsa`) still match intro lines inside `feeSummary`; refine once structured JSON (`build-mobile-api.mjs`) is live.
- 10 niche per-card spend calculators remain unported (`boi`, `cashin`, `eternal`, `hsbc-one`, `pixel`, `rewardz`, `simplycash`, `slice-s`, `unity`, `zepto`).
- `reviews.json` and `updates.json` `bodyMarkdown` reference remote `https://avhishek.in` hero images (`expo-image` caches them after first view).

## 3. Tests That Could NOT Run in This VM

- Native Android Emulator (`AVD`) launch, runtime navigation transitions, Dimezis `BlurView` visual fidelity on Android 12+ vs Android 7–11 fallback, hardware back button / predictive back gesture, Material 3 ripple, keyboard avoidance, native SQLite persistence across restarts, TalkBack screen reader pass, and cold-start profiling on budget Android hardware.
- Live Android App Links verification (`adb shell pm get-app-links in.avhishek.app`) — requires hosting `assetlinks.json` + signed device build.
- Live FCM push notification delivery — requires Firebase project & `google-services.json`.
- Signed Play Store release AAB build & upload — no production signing keystore exists (preview APK uses `Android Debug` keystore for sideload testing only).
- Runtime install/launch smoke test of `avhishek-v1.1.0-preview-arm64.apk` on a physical Android phone.
