# Avhishek Mobile App — Project Overview

> **Status**: v1 mobile app implemented on `feat/avhishek-mobile-app` (`2026-12-29`).
> See [STATE.md](./STATE.md) for verified gates, environment limits, and handover.

## Identity

- **Project**: Avhishek Mobile Application
- **Android Package ID**: `in.avhishek.app` (also `ios.bundleIdentifier` for future iOS)
- **Existing Website**: https://avhishek.in (`cards.avhishek.in` for portfolio)
- **Mobile Repository**: `theavhishek/avhishek-app` (public)
- **Website Repository (separate, strictly read-only)**: `theavhishek/abhishek-credit-cards`
- **Owner's Local OS**: Windows 11 Pro
- **Target Platforms**: Android (v1), cleanly abstracted for future iOS
- **Stack**: React Native `0.88.2` + Expo SDK `58.1.5` (CNG / `prebuild`) + TypeScript (`strict`) + Expo Router

## Non-Negotiable Constraints

1. **Original mobile-first native UI** — no website cloning, no WebView-based wrappers, no generic AI-generated UI patterns.
2. **Avhishek brand fidelity** — editorial tone, `#FC6E20` accent (`#0A0B0C` ink on orange fills, `#B94506` light / `#FF9257` dark orange text), light `#FAFAFA` / dark `#0A0B0C`, `Bricolage Grotesque` / `Geist` / `Geist Mono` (`₹` glyph + `tabular-nums`).
3. **Single source of truth** — real `avhishek.in` data & pure TS calculator engines (`581/581` parity verified) with live HTTPS ETag + Zod sync and offline SQLite fallback.
4. **Security & privacy** — zero PAN/CVV/expiry/OTP/PIN collection (format guide only for SBI/IDFC/Amex UPI); verbatim affiliate links (`linkzip.in/...`) with disclosure; zero secrets committed to this public repo.
5. **Production safety** — never modify `theavhishek/abhishek-credit-cards`, push publicly, publish to Google Play, or create paid infrastructure without explicit approval.

## Deep References

- Requirements ledger: [REQUIREMENTS.md](./REQUIREMENTS.md)
- Roadmap & phase gates: [ROADMAP.md](./ROADMAP.md)
- Live state, tests & handover: [STATE.md](./STATE.md)
- Feature coverage matrix: [../docs/FEATURE-COVERAGE.md](../docs/FEATURE-COVERAGE.md)
- Testing report: [../docs/TESTING-REPORT.md](../docs/TESTING-REPORT.md)
- Sync architecture: [../docs/ARCHITECTURE-AND-SYNC.md](../docs/ARCHITECTURE-AND-SYNC.md)
