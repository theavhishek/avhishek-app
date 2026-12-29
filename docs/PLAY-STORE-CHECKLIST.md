# Google Play Store Submission & Release Checklist

## 1. Identity & Signing (Permanent!)
- [ ] Confirm final permanent Android package ID: **`in.avhishek.app`** (cannot be changed after first Play upload).
- [ ] Generate a dedicated upload keystore (`upload-keystore.jks`) offline or via EAS Credentials. **Never commit keystores or passwords to Git.**
- [ ] Enroll in **Google Play App Signing** and record the Play App Signing SHA-256 fingerprint for `https://avhishek.in/.well-known/assetlinks.json`.
- [ ] Bump `versionCode` (integer) and `version` (`1.0.0`) before every upload.

## 2. Build & Binary Verification
- [ ] Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run test:parity`.
- [ ] Run `npx expo-doctor` and `npm audit --audit-level=high`.
- [ ] Build minified release **AAB** (`eas build --profile production` or `npx expo prebuild --platform android && cd android && ./gradlew bundleRelease`).
- [ ] Inspect merged manifest permissions with `apkanalyzer manifest permissions` — confirm ONLY `INTERNET` (and `POST_NOTIFICATIONS` if FCM enabled), `usesCleartextTraffic="false"`, and `allowBackup="false"`.
- [ ] Install release APK/AAB (via Play Internal App Sharing) on at least one budget and one flagship Android phone.

## 3. Fintech, Editorial & Legal Policies
- [ ] App listing clearly states: **"Independent credit card review & utility app for avhishek.in — not a bank, lender, or financial advisor."**
- [ ] Affiliate disclosure visible inside Card Review screens with referral links (`linkzip.in`).
- [ ] Privacy Policy URL (`https://avhishek.in/privacy`) updated to mention the mobile app (local SQLite storage, zero PAN/CVV/OTP/PIN collection, optional notifications).
- [ ] Complete Play Console **Data Safety** form honestly:
  - No account creation required.
  - No financial info / card numbers / PAN / OTP collected.
  - No third-party ad SDKs or cross-app tracking.
  - Only HTTPS fetches to `avhishek.in` / `raw.githubusercontent.com` (+ FCM token if push enabled).
- [ ] Complete **Financial Features Declaration** in Play Console (informational editorial & calculator utility — not providing loans, credit intermediation, or payment processing).

## 4. Store Assets & Testing Requirements
- [ ] App Icon (`512x512` PNG exported from `assets/images/icon.png`), Feature Graphic (`1024x500`), phone screenshots (light + dark).
- [ ] Note Google Play's **closed testing** requirement for new personal developer accounts (minimum testers & consecutive days) before requesting production access.

## 5. Recurring Costs Summary
| Service | Cost | Required? |
| --- | --- | --- |
| Google Play Console | \$25 one-time | Yes (Android launch) |
| Vercel (existing `avhishek.in`) | \$0 incremental (static JSON) | Already active |
| Local Android/Gradle builds & Expo SDK | \$0 | Yes |
| Firebase FCM push (optional) | \$0 | Optional |
| EAS Build / Update / Simulators (optional) | Free limited tier; paid plans optional | Optional |
| Apple Developer Program (future iOS) | \$99 / year | Future iOS only |
