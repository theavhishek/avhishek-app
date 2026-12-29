# Avhishek Mobile App

Native mobile companion for [avhishek.in](https://avhishek.in) — Android-first
(`in.avhishek.app`), architected cleanly for future iOS support.

- **Stack**: React Native `0.88.2` · Expo SDK `58.1.5` (CNG / `prebuild`) · TypeScript `strict` · Expo Router
- **Brand**: Editorial light (`#FAFAFA`) & dark (`#0A0B0C`), `#FC6E20` accent, `Bricolage Grotesque` / `Geist` / `Geist Mono` (`tabular-nums`)
- **Privacy**: Local SQLite storage, zero mandatory sign-in, zero PAN/CVV/expiry/OTP/UPI PIN collection, zero WebView wrappers

## Quick Start

```bash
npm install
npx expo start
```

### Android Development Build (Windows 11 Pro / Local Machine)

```bash
npx expo prebuild --platform android
npm run android
```

Or build an installable sideload APK directly with Gradle:

```bash
# Run from android/
./gradlew assembleDebug -PreactNativeArchitectures=arm64-v8a
```

*(Release AAB profile configured in [eas.json](./eas.json); see [PLAY-STORE-CHECKLIST.md](./docs/PLAY-STORE-CHECKLIST.md) before Play Store submission.)*

## Scripts & Verification

```bash
npm run typecheck     # tsc --noEmit (strict + noUncheckedIndexedAccess)
npm run lint          # eslint .
npm run format:check  # prettier --check
npm test              # Pure TS unit tests (formatting + calculators)
npm run test:parity   # Parity verification vs avhishek.in source engines
npm run doctor        # npx expo-doctor
npm run export:android # Expo Android Hermes bundle export
npm run export:web     # RN-Web export (uses kv.web.ts adapter)
```

### Refreshing Website Snapshots (Single Source of Truth)

```bash
AVHISHEK_SITE_DIR=/path/to/abhishek-credit-cards npm run sync:website
AVHISHEK_SITE_DIR=/path/to/abhishek-credit-cards npm run test:parity
```

## Documentation

- **Agent rules**: [GEMINI.md](./GEMINI.md) · [AGENTS.md](./AGENTS.md)
- **Project state & handover**: [.planning/STATE.md](./.planning/STATE.md) · [.planning/ROADMAP.md](./.planning/ROADMAP.md)
- **Sync & architecture**: [docs/ARCHITECTURE-AND-SYNC.md](./docs/ARCHITECTURE-AND-SYNC.md)
- **Website-to-app coverage**: [docs/FEATURE-COVERAGE.md](./docs/FEATURE-COVERAGE.md)
- **Testing & QA report**: [docs/TESTING-REPORT.md](./docs/TESTING-REPORT.md)
- **Firebase FCM setup (optional)**: [docs/FIREBASE-SETUP.md](./docs/FIREBASE-SETUP.md)
- **Play Store submission checklist**: [docs/PLAY-STORE-CHECKLIST.md](./docs/PLAY-STORE-CHECKLIST.md)
- **Environment variables template**: [.env.example](./.env.example)

## On Windows 11 Pro (First Clone)

Regenerate OS-specific GSD hooks if using GSD Core locally:

```powershell
npx @opengsd/gsd-core@latest --antigravity --local
```
