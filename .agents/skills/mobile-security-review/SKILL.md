---
name: mobile-security-review
description: >-
  Reviews security, privacy, secret hygiene, local storage protection,
  network/API hardening, deep-link validation, dependency supply chain, and
  UPI/payment safety for the Avhishek React Native + Expo app. Use when adding
  networking, storage, auth, deep links, dependencies, native modules, or
  before merging/releasing any phase.
---

# Mobile Security Review (OWASP MASVS-Aligned)

Security and privacy review standards tailored for an Indian credit card &
personal finance companion app handling bank details, UPI IDs, and user
preferences (no raw card numbers or banking passwords should EVER be stored or
requested).

## Activation Criteria

Activate this skill when:
- Adding API clients, third-party SDKs, Firebase/auth, analytics, or native
  modules.
- Storing user data locally (preferences, saved cards, calculator history).
- Implementing deep links (`avhishek.in`), QR codes, UPI `upi://pay` links, or
  external URL launchers.
- Running security audits before commits, PRs, or releases.

## Non-Negotiable Security Rules

### 1. Data Minimization & Financial Safety
- **NEVER** collect, request, or store full credit card numbers (PAN), CVV,
  card expiry, OTPs, net-banking passwords, or UPI PINs.
- Keep user card portfolios ("cards I hold") strictly as issuer/product slugs
  (e.g., `hsbc-live-plus`), never sensitive identifiers.
- Validate UPI ID construction carefully: sanitize inputs, restrict schemes to
  verified bank formats from official bank docs, never auto-trigger payment
  execution without explicit user confirmation and clear payee display.

### 2. Secrets & Public Repository Hygiene
- `theavhishek/avhishek-app` is a **public GitHub repository** — assume
  everything committed is immediately world-readable!
- Remember: ANY value bundled into an Expo app (`EXPO_PUBLIC_*`, `app.json`
  `extra`) is **extractable** from the APK/JS bundle. Treat client env vars as
  public identifiers, NEVER server secrets/private API keys.
- Never commit `.env`, keystores (`*.jks`, `*.keystore`), Firebase admin keys,
  CodeRabbit/Context7/EAS tokens, or `google-services.json` private configs.
- Run a secret scan pattern check before committing.

### 3. Transport & Remote Content Hardening
- Enforce HTTPS only (`usesCleartextTraffic: false` in Android release build).
- Validate all remote JSON responses against strict schemas (`zod`) before use;
  never pass raw strings to HTML/WebView renderers or `eval`.
- Open external links strictly after allowlisting `https:` (and approved `tel:`,
  `mailto:`, `upi:` schemes with explicit user tap) via `Linking.openURL` /
  `expo-web-browser` — reject `javascript:`, `file:`, `intent:`, or unexpected
  arbitrary redirect URIs.

### 4. Local Storage Protection
- Store non-sensitive preferences/cache in standard local storage / SQLite.
- If tokens, session credentials, or sensitive personal notes are ever added,
  store them exclusively in **`expo-secure-store`** (Android Keystore / iOS
  Keychain) — never plaintext `AsyncStorage` / SQLite / logs.
- Exclude sensitive logs from production (`console.log` stripped or gated via
  logger; never log user emails, tokens, or UPI strings).

### 5. Deep Link & Intent Validation
- Treat incoming deep-link params (`avhishek.in/...`) as **untrusted input**:
  validate slug patterns (`^[a-z0-9-]+$`), clamp numeric query params (EMI
  calculator prefill links!), and gracefully handle malformed/oversized inputs.

### 6. Dependency & Third-Party Privacy
- Check licenses, maintenance status, and `npm audit` (high/critical) before
  adopting packages.
- Do not upload private source code to external review/analytics services
  without explicit user consent.
- Document every third-party SDK (analytics, crash reporting) in Play Data
  Safety and privacy policy disclosures.

## Practical Example: Safe External URL & Scheme Guard

```ts
const ALLOWED_SCHEMES = new Set(['https:', 'tel:', 'mailto:']);

export function isSafeExternalUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return ALLOWED_SCHEMES.has(parsed.protocol);
  } catch {
    return false;
  }
}
```

## Verification Checks

1. Verify zero secrets/tokens/keystores appear in `git diff --cached` or
   `EXPO_PUBLIC_*` variables.
2. Run `npm audit --audit-level=high` (once `package.json` exists) and review
   every finding.
3. Grep for dangerous patterns: `eval(`, `new Function`, `dangerouslySetInnerHTML`,
   `WebView`, `http://` (excluding localhost/schema URIs), `console.log` with
   payload dumps.
4. Confirm Android release manifest sets `usesCleartextTraffic="false"` and
   requests zero unnecessary permissions.
5. Verify deep-link params and `tel:`/`mailto:`/`upi:` handlers validate inputs
   and never silently fire without user intent.
6. Confirm zero PAN/CVV/OTP/PIN fields exist anywhere in types or forms.
