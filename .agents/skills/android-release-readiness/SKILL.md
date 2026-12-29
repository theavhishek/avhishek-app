---
name: android-release-readiness
description: >-
  Verifies Android production release readiness for Expo/React Native apps
  targeting Google Play: app signing, AAB packaging, targetSdkVersion, R8/ProGuard,
  permissions minimization, edge-to-edge compliance, deep links (App Links),
  versioning, privacy policy, and financial-app Play policies. Use before
  building release artifacts, submitting to Google Play, or completing a
  release milestone.
---

# Android Release Readiness

Production checklist for shipping the Avhishek Android app cleanly to Google
Play Console (internal testing → closed testing → production), while keeping
configuration ready for future iOS App Store builds.

## Activation Criteria

Activate this skill when:
- Configuring `app.json` / `app.config.ts` / `eas.json` for release builds.
- Preparing an APK (sideload test) or AAB (Google Play upload).
- Reviewing Android permissions, signing, deep links, or store metadata.
- Running a final release gate audit.

## Mandatory Release Checks

### 1. App Identity & Versioning
- Confirm permanent reverse-DNS `android.package` (e.g., `in.avhishek.app` —
  confirm final ID with the user before first Play upload; it can NEVER be
  changed once published).
- Confirm monotonic `versionCode` (integer increment per upload) and semantic
  `version` (`1.0.0`). Decide explicitly between local vs EAS remote versioning
  (`appVersionSource: "remote"` makes `app.json` `versionCode` a no-op!).

### 2. SDK, Compatibility & Build Artifacts
- Verify `compileSdkVersion` and `targetSdkVersion` satisfy current Google Play
  API-level requirements for new submissions (Android 15/16+ — verify current
  Play deadline and Expo SDK defaults via Context7 before shipping).
- Verify `minSdkVersion` matches target device coverage and Expo SDK floor.
- Generate **AAB** (`.aab`) for Google Play; generate **APK** only for direct
  local/QA device testing.
- Confirm release build enables Hermes, R8/ProGuard minification (if configured
  safely with keep rules), and resource shrinking — test the *minified release*
  binary, not just debug!
- Verify Java JDK compatibility (`17` or `21` matching Gradle / AGP / Expo SDK).

### 3. Signing & Secrets Hygiene
- NEVER commit `.jks` / `.keystore`, `upload-key`, `google-services.json`
  secrets, or `service-account.json` to Git (especially in a public repo like
  `theavhishek/avhishek-app`).
- Use Google Play App Signing with a dedicated upload keystore stored safely
  (backed up offline or managed via EAS Credentials).
- Verify `.gitignore` covers `*.jks`, `*.keystore`, `*.p8`, `*.p12`,
  `*.mobileprovision`, `key.properties`, `.env*` (except `.env.example`).

### 4. Minimal Permissions & Network Security
- Audit merged `AndroidManifest.xml` for unexpected permissions injected by
  libraries (no `CAMERA`, `READ_CONTACTS`, `ACCESS_FINE_LOCATION`, `READ_SMS`,
  or `SYSTEM_ALERT_WINDOW` unless explicitly approved and justified!).
- Enforce HTTPS only (`usesCleartextTraffic: false` in release builds).
- Verify `android:allowBackup` policy aligns with stored data sensitivity.

### 5. Android UX & Platform Requirements
- Verify edge-to-edge display handling across gesture nav and 3-button nav
  (no clipped headers, tab bars, or bottom buttons behind system bars).
- Confirm predictive back gesture works cleanly.
- Verify adaptive launcher icon (foreground + monochrome themed icon +
  background matching `#FC6E20` / `#0A0B0C` brand) and splash screen in both
  light and dark themes.
- Configure verified **Android App Links** (`intentFilters` +
  `https://avhishek.in/.well-known/assetlinks.json`) if deep linking from the
  website is enabled.

### 6. Google Play Policies (Editorial & Fintech Transparency)
- Explicitly declare **"Not a bank, lender, or financial advisor"** in app
  disclaimers and Play listing; independent affiliate disclosure matching
  `avhishek.in/disclaimer`.
- Verify Play Data Safety form matches actual SDKs (analytics, crash reporting,
  local-only storage).
- Provide reachable Privacy Policy URL (`https://avhishek.in/privacy` updated
  for mobile app data handling).
- Note Google Play's closed-testing requirement for new personal developer
  accounts before production rollout.

## Practical Example: Merged Manifest Permission Audit

```bash
# After expo prebuild / assembleRelease:
cat android/app/build/intermediates/merged_manifests/release/processReleaseManifest/AndroidManifest.xml | grep "uses-permission"
# Or with apkanalyzer (from Android SDK cmdline-tools):
apkanalyzer manifest permissions path/to/app-release.apk
```

## Verification Checks

1. Run `npx expo-doctor` and fix all dependency/config mismatches.
2. Run a local release build (e.g., `./gradlew bundleRelease` or `eas build
   --profile production`) and confirm zero errors.
3. Inspect final APK/AAB permissions via `apkanalyzer manifest permissions`.
4. Install and smoke-test the **release** binary on a device/emulator (cold
   start, tabs, calculators, offline mode, dark mode, external links, back nav).
5. Confirm `git status` shows zero committed keystores, credentials, or `.env`
   files.
