# Development Roadmap

## Phase Overview

| Phase | Name | Status | Exit Gate |
| --- | --- | --- | --- |
| **Phase 0** | AI-Assisted Dev Environment Setup | **COMPLETE** (`bbad64d`) | `verify-env.mjs` `PASS (57)` |
| **Phase 1** | Website & Repository Audit | **COMPLETE** | Read-only clone audited; baseline site tests verified; `FEATURE-COVERAGE.md` written |
| **Phase 2** | Architecture & Content Integration Planning | **COMPLETE** | `ARCHITECTURE-AND-SYNC.md`, `build-mobile-api.mjs` proposal, CNG `app.config.ts` |
| **Phase 3** | Mobile Information Architecture | **COMPLETE** | 5-tab Expo Router layout + stack/modal routes + App Links mapping |
| **Phase 4** | Visual Design System | **COMPLETE** | `#FAFAFA` / `#0A0B0C` / `#FC6E20` AA-checked tokens, 10 subset Google Font TTFs, primitives |
| **Phase 5** | Application Implementation | **COMPLETE** | All screens native (zero WebView), brand icons/splash/46 logos/46 card thumbs |
| **Phase 6** | Content & Business Logic Integration | **COMPLETE** | `sync-website-data.mjs`, Zod v4 + ETag sync, `581/581` parity vs `avhishek.in` |
| **Phase 7** | Mobile-Exclusive Features | **COMPLETE** | My Cards, Saved, Offline SQLite (`kv.web.ts` web adapter), reading scale, optional onboarding, notification prefs |
| **Phase 8** | Functional & Visual Testing | **PARTIAL** (VM limits noted) | Unit `13/13`, parity `581/581`, `tsc`/`eslint`/`prettier` pass, 19 RN-Web Chromium screenshots reviewed; native AVD/device & TalkBack pending Windows 11 Pro |
| **Phase 9** | Design Refinement | **COMPLETE** | 8 real visual/data bugs fixed (tx-charges lookup, feeSummary boilerplate, header overlap, pay-bill dedupe, 360px alert wrap, saved subtitle, search dot, donut label) |
| **Phase 10** | Android Build & Documentation | **PARTIAL** (Maven 429) | `expo export --platform android` (Hermes) & `expo prebuild --platform android` pass; `./gradlew assembleDebug` blocked by Maven Central HTTP `429` in VM; docs & Play checklist complete |

> Note: Production Play Store upload, pushing to public GitHub, Firebase provisioning, and modifying `theavhishek/abhishek-credit-cards` all remain pending explicit user approval.
