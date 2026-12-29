# Mobile Application Architecture (Pre-Scaffold Blueprint)

Status: **APPROVED STACK DIRECTION — awaiting product requirements before scaffolding**.

- **Stack**: React Native + Expo (CNG / `expo prebuild`) + TypeScript (`strict`).
- **Platform target**: Android v1, clean abstractions for future iOS support.
- **Latest npm versions observed on 2026-12-29** (verify pinned Expo SDK matrix
  via Context7 and `npx create-expo-app` / `npx expo install --fix` at scaffold
  time — do NOT manually force incompatible versions like TS 7 before verifying!):
  - `expo`: `58.1.5`
  - `react-native`: `0.89.1`
  - `typescript`: `7.1.2` (verify Expo 58 TS peer compatibility before pinning!)
  - `eas-cli`: `28.5.0`

## Planned Directory Layout

```text
src/
  app/                  # Expo Router routes only (thin wrappers)
    (tabs)/
    _layout.tsx
  features/             # Domain-isolated feature slices (pending PRD scope)
    cards/
    reviews/
    updates/
    bank-support/
    calculators/        # Pure TS math isolated from React/RN
    offers/
  shared/
    theme/              # Semantic light/dark tokens (#FAFAFA / #0A0B0C / #FC6E20)
    ui/                 # Branded native primitives
    sync/               # ETag fetcher + Zod validation + offline fallback
    storage/            # Persistent store adapter (non-sensitive vs SecureStore)
    formatting/         # Deterministic en-IN rupee & IST date formatters
    telemetry/          # Privacy-minimal logger/analytics interface
```

## Module Dependency Rules

- `app/` → imports `features/*` and `shared/*` only.
- `features/A/` → imports `shared/*` (never `features/B/` internals).
- `shared/` → zero imports from `features/` or `app/`.
- `features/calculators/core/` → zero `react`, `react-native`, or `expo-*` imports.

## Native Platform Strategy

- Use **Continuous Native Generation (CNG)** (`app.config.ts` + typed config
  plugins) rather than committing bare `android/` & `ios/` trees unless a
  verified native constraint requires bare workflow.
- Local development uses **Expo Development Client** (`expo-dev-client`), free
  to build locally via Android SDK/Gradle on Windows 11 Pro.
- **No WebView architecture** for core screens or calculators.
- **Hermes** JS engine enabled; verify `Intl.NumberFormat('en-IN')` behavior
  on Hermes or ship a deterministic Indian-grouping formatter.
