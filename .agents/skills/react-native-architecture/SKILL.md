---
name: react-native-architecture
description: >-
  Defines the modular React Native, Expo, and TypeScript architecture for the
  Avhishek mobile app (Android-first, future iOS). Use when scaffolding the
  project, creating features, adding navigation routes, choosing state/storage
  libraries, structuring domain modules, or reviewing module boundaries.
---

# React Native Architecture (Avhishek App)

Enforces a clean, maintainable, feature-oriented Expo + TypeScript architecture
that scales cleanly from Android v1 to future iOS releases without rewrites.

## Activation Criteria

Activate this skill when you:
- Scaffold the Expo project or add new dependencies.
- Design folder structure, feature modules, shared packages, or navigation.
- Add API clients, caching, local storage, background sync, or offline queues.
- Review pull requests for coupling, circular dependencies, or type safety.

## Architectural Principles

1. **Expo CNG (Continuous Native Generation) first**: Treat `android/` and
   `ios/` as generated artifacts via `expo prebuild` and config plugins unless
   a verified requirement forces bare workflow. Keep native customizations in
   `app.json` / `app.config.ts` and typed Expo config plugins.
2. **File-based routing with thin route files**: `src/app/` (Expo Router) holds
   ONLY route definitions, navigation layouts, and screen wrappers. Business
   logic, API calls, and substantial JSX live inside feature modules.
3. **Feature-sliced modules**:
   ```text
   src/
     app/                 # Expo Router routes only (thin wrappers)
       (tabs)/            # Primary bottom-tab routes
       _layout.tsx        # Root providers, theme, fonts, error boundary
     features/
       cards/             # Card directory, details, caps, perks
       reviews/           # Editorial reviews & guides
       updates/           # News, devaluations, calendar, monthly recap
       bank-support/      # Escalation ladder, helplines, bill-pay, UPI IDs
       calculators/       # Pure-TS Loan EMI, No-Cost EMI, reward calcs
       offers/            # Movie offers & daily deals (CRED/slice)
     shared/
       theme/             # Brand tokens (light/dark), typography, spacing
       ui/                # Reusable primitive components (no domain imports)
       sync/              # Remote content sync, caching, schema validation
       storage/           # Key-value & SQLite storage adapters
       formatting/        # INR currency, Indian numbering, IST date utils
       telemetry/         # Privacy-respecting error/analytics abstractions
   ```
4. **Pure domain logic isolation**: All financial calculation engines (Loan
   EMI, No-Cost EMI, reward/cap math, UPI string builders) MUST live in pure
   TypeScript modules with zero React, DOM, or React Native imports so they run
   directly under fast Node/Jest unit tests.
5. **Strict TypeScript**: Enable `"strict": true`, `"noUncheckedIndexedAccess": true`,
   and `"exactOptionalPropertyTypes": true` (where library types permit). Validate
   all remote JSON payloads at runtime with a schema validator (e.g., `zod`) —
   never trust `as MyType` casts on network or storage data.
6. **State separation**:
   - Server/remote synced content → TanStack Query (or equivalent typed cache)
     persisted for offline reading.
   - Local UI/preferences → lightweight store (e.g., Zustand) backed by
     `expo-sqlite/localStorage` or `react-native-mmkv` (verify Expo SDK compat
     via Context7 before choosing; avoid deprecated `AsyncStorage`).
   - Ephemeral form/filter state → local `useState` / `useReducer`.
7. **Unidirectional dependency rules**:
   - `app/` may import from `features/*` and `shared/*`.
   - `features/<A>/` may import from `shared/*`, never directly from
     `features/<B>/internals`; cross-feature communication goes through route
     params or explicit public `index.ts` contracts.
   - `shared/` never imports from `features/` or `app/`.
8. **Platform abstraction for Android + future iOS**:
   - Isolate platform-specific UI/APIs with `.android.ts(x)` / `.ios.ts(x)` only
     when behavior genuinely diverges (e.g., Android edge-to-edge/back handler,
     intent links, Material ripple vs iOS haptics/SF Symbols).
   - Never hardcode `Platform.OS === 'android'` branches across domain logic.
9. **Resilience & Error Boundaries**: Wrap root and tab stacks in typed Error
   Boundaries with offline/retry states. Use explicit discriminated unions
   (`idle | loading | fresh | stale | error`) instead of loose boolean bags.

## Practical Example: Pure Domain Module + Thin Route

```ts
// src/features/calculators/emi/loan-emi.ts (zero RN imports)
export interface LoanEmiInput {
  principalInr: number;
  annualRatePercent: number;
  tenureMonths: number;
  processingFeeInr?: number;
  gstRatePercent?: number;
}
// Pure math -> directly unit-testable against avhishek.in test vectors
```

```tsx
// src/app/(tabs)/tools/loan-emi.tsx (thin route wrapper)
import { LoanEmiScreen } from '@/features/calculators/screens/LoanEmiScreen';
export default function LoanEmiRoute() {
  return <LoanEmiScreen />;
}
```

## Verification Checks

1. Check `npx tsc --noEmit` exits `0` with strict flags enabled.
2. Verify `src/app/` contains no business logic, fetch calls, or calculation code.
3. Confirm pure calculator modules import zero `react` / `react-native` / `expo-*`.
4. Confirm zero circular dependencies (e.g., via `madge` or ESLint `import/no-cycle`).
5. Confirm every dependency is verified compatible with the pinned Expo SDK via
   `npx expo-doctor` and current docs (Context7).
6. Ensure `app.config.ts` validates required env/build config without committing
   secrets or hardcoding environment URLs.
