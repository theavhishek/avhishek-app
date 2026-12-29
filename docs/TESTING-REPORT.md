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
| **Unit Tests** | `npm test` (`node --experimental-strip-types --test ...`) | **PASS** (`13/13`: 8 calculator invariants + 5 Indian formatting tests) |
| **Website Parity** | `AVHISHEK_SITE_DIR=.../scratch/site npm run test:parity` | **PASS** (`581/581` exact matches vs `avhishek.in` source engines) |
| **Expo Doctor** | `npx expo-doctor` | **19/20 PASS** (1 mismatch: `typescript` expected `~6.0.3`, currently `~5.9.3`) |
| **Dependency Audit** | `npm audit --audit-level=high` | **8 transitive advisories** (6 moderate, 2 high: `domutils`/`css-what` via `react-native-svg` → `lucide-react-native`, and `minimatch` via `@expo/fingerprint` → `expo`; only `--force` option downgrades to `expo@52.0.49` — NOT applied) |
| **Environment Check** | `node .agents/scripts/verify-env.mjs` | **PASS (57) \| WARN (0) \| FAIL (0)** |
| **Security Grep (`src/`)** | `rg` for `WebView`, `eval(`, `new Function`, `dangerouslySetInnerHTML`, `AsyncStorage`, `expo-av`, `@react-navigation/`, `http://`, PAN/CVV/OTP inputs | **CLEAN** (all matches are privacy disclaimer text or comments) |
| **Android Hermes Bundle** | `npx expo export --platform android` | **PASS** (`entry-58f0f6e57e92475b5d291345f87a41a7.hbc`, 9 MB; only 10 used `.ttf` font files bundled after subpath optimization, saving ~3.2 MB) |
| **Web Export (RN-Web)** | `npx expo export --platform web --output-dir dist-web` | **PASS** (via `src/shared/storage/kv.web.ts` adapter — zero WASM dependency) |
| **Android Prebuild (CNG)** | `npx expo prebuild --platform android --no-install` | **PASS** (verified `AndroidManifest.xml`: `allowBackup="false"`, `usesCleartextTraffic="false"`, `enableOnBackInvokedCallback="true"`, only `INTERNET` + `VIBRATE` permissions, sensitive permissions removed via `tools:node="remove"`, verified `autoVerify="true"` App Links) |
| **Native Standalone Preview APK** | `android/` → `./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a` (with official Google Maven Central GCS mirror init script & `-Xmx4096m -XX:MaxMetaspaceSize=1024m`) | **PASS** — `39 MB` (`40,706,092` B), SHA-256 `d77fc42c6e4c441874bc22fe305c0c9d690efe239e9027b2044ad1d8cbf76fce`. `apksigner verify` OK (`CN=Android Debug` sideload key); `assets/index.android.bundle` (`7.34 MB` Hermes) & `libhermesvm.so` embedded (no Metro needed). `minSdkVersion=24`, `targetSdkVersion=36`, `compileSdkVersion=37`. Merged APK has ZERO dangerous permissions (`CAMERA`/`LOCATION`/`CONTACTS`/`SMS`/`STORAGE`/`MIC` all absent); `expo-notifications` & `netinfo` add `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE`, `c2dm.permission.RECEIVE`, and OEM launcher badge permissions. |

## 2. Visual Screenshot Review (RN-Web Chromium Preview — NOT Android Emulator)

> **Important honesty note**: Android Emulator binary, system images, AVDs, and `/dev/kvm` are unavailable on this remote Linux VM. All screenshots below were captured in **headless Chromium against the RN-Web export (`dist-web/`)** at Android phone viewports (`390×844` light & dark + `360×800` compact) via Playwright. Native Android Emulator / physical device screenshot testing & TalkBack verification remain required on Windows 11 Pro.

- **19 route/theme/viewport cases + 2 scroll captures** (`01_home_light`, `02_home_dark`, `03_home_compact_360`, `04_cards_light`, `05_card_review_light`, `06_card_review_dark`, `07_offers_movies_light`, `08_offers_deals_dark`, `09_tools_light`, `10_loan_emi_light`, `11_no_cost_emi_dark`, `12_upi_qr_light`, `13_tx_charges_light`, `14_support_light`, `15_pay_bill_light`, `16_update_reader_light`, `17_saved_light`, `18_search_light`, `19_settings_dark`).
- **Metrics on every route**: `0` console errors, `0` page errors, `0` horizontal overflows (including `360×800`), `₹` glyph verified crisp in `Bricolage Grotesque`, `Geist`, and `Geist Mono`.

### Bugs Caught & Fixed During Visual QA

1. **Transaction Charges issuer lookup bug** (`src/app/tools/tx-charges.tsx`): passed array index (`"0"`, `"1"`) instead of `issuer.name` to `resolveTxRule`, causing all issuers to show `"Not checked for this card"`. Fixed & sorted calculable rules ahead of unchecked issuers — verified IndusInd `Under limit` (`₹5,000 free headroom remaining`), Axis/BOBCARD/Federal/HDFC `₹177.00` (`Fee ₹150.00 + GST ₹27.00`).
2. **Card Review `FEES & KEY NUMBERS` boilerplate** (`scripts/sync-website-data.mjs`): filtered out bill-payment/MITC boilerplate and mid-word truncation (re-verified HSBC Live+ clean).
3. **Update Reader header collision** (`src/app/updates/[slug].tsx`): changed long dynamic issuer header title (`"Korea Visa Application Center"`) to `"Update"` so it never overlaps `T`/Bookmark/Share icons.
4. **Pay Card Bill duplicate labels** (`src/app/tools/pay-bill.tsx`): deduplicated method badges (`APP · APP` → `APP`) and added `"View payment options"` fallback for CSB Bank.
5. **Compact `360×800` Home alert date wrap** (`src/screens/home-screen.tsx`): shortened prefix to `DEVALUATION` with `numberOfLines={1}` and `flexShrink: 0` on date (`1 Feb 2027` stays single-line).
6. **Saved tab subtitle** (`src/screens/saved-screen.tsx`): separated `Saved on device · Synced ...` from offline error cache state.
7. **Search card trailing dot** (`src/app/search.tsx`), **Loan EMI donut center label** (`Cost` → `Total` in `src/app/tools/loan-emi.tsx`), and **Movie offer cap hint** (`Top 80 of 166` in `src/screens/offers-screen.tsx`).

### Minor Remaining Polish Items (Non-Blocking)

- A few card review HTML pages (`phonepe-hdfc`, `unity-bank-vibe`, `swiggy-hdfc`, `rbl-jalsa`) still match intro lines inside `feeSummary` rather than joining/annual fee numbers; `sync-website-data.mjs` can be refined once the website adds structured JSON (`build-mobile-api.mjs`).
- In `/search`, update items without an issuer (`recap`) render a trailing `·` (`recap ·`).
- `reviews.json` and `updates.json` `bodyMarkdown` still reference remote `https://avhishek.in` hero images (`expo-image` caches them after first view).

## 3. Tests That Could NOT Run in This VM

- Native Android Emulator (`AVD`) launch, runtime navigation transitions, hardware back button / predictive back gesture, Material 3 ripple, keyboard avoidance (`adjustResize`), native SQLite persistence across process restarts, TalkBack screen reader pass, and cold-start profiling on budget Android hardware.
- Live Android App Links verification (`adb shell pm get-app-links in.avhishek.app`) — requires hosting `assetlinks.json` + signed device build.
- Live FCM push notification delivery — requires Firebase project & `google-services.json`.
- Signed Play Store release AAB build & upload — no production signing keystore exists (preview APK uses `Android Debug` keystore for sideload testing only).
- Runtime install/launch smoke test of the built `avhishek-v1.0.0-preview-arm64.apk` on a physical Android phone.
