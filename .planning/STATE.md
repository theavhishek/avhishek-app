# Project State (`STATE.md`)

**Last Updated**: `2026-12-29T19:54:00Z`
**Active Branch**: `feat/avhishek-mobile-app` (branched from `chore/dev-environment-setup` `bbad64d`)
**Current Phase**: Phases 1–10 complete — standalone `arm64-v8a` preview APK built (`39 MB`, `debug.keystore` signed; `user/file` attachment limit is `8 MB`)
**Remote Push**: None (local commits only — awaiting user approval before pushing or releasing on public GitHub)

## Completed Tasks

- **Phase 0 (Environment Setup, `bbad64d`)**: GSD Core `v1.26.0`, 16 official Expo skills, 11 custom skills, Context7 MCP, `.coderabbit.yaml`, controlled execution loop, `.planning/` memory, `.github/workflows/ci.yml`, `verify-env.mjs` (`PASS 57 | WARN 0 | FAIL 0`).
- **Phase 1–2 (Audit & Architecture)**: Read-only audit of `theavhishek/abhishek-credit-cards` (zero edits to site repo), baseline site tests verified, `docs/ARCHITECTURE-AND-SYNC.md`, `docs/FEATURE-COVERAGE.md`, and zero-cost `docs/website-sync-proposal/build-mobile-api.mjs` proposal.
- **Phase 3–5 (Native App Implementation)**: Full 5-tab Expo Router app (`Home`, `Cards`, `Offers`, `Tools`, `Saved`) + stack/modal routes (`cards/[slug]`, `updates/[slug]`, `recap/[slug]`, `search`, `notifications`, `settings`, `onboarding`, `legal/[page]`, `tools/{pay-bill,upi-id,support,loan-emi,no-cost-emi,tx-charges}`). Real brand icons, adaptive/monochrome icons, splash variants, 46 bank logos, 46 card thumbnails, and 10 subset Google Font TTFs (~3.2 MB saved vs barrel imports).
- **Phase 6–7 (Real Content Sync & Mobile Features)**: `scripts/sync-website-data.mjs` generated `src/data/generated/` (`53` cards, `20` reviews preserving `linkzip.in` affiliate links verbatim, `40` updates, `26` support/pay/EMI issuers, `229` movie offers, `14` deal drops, `48` tx-charge rules, `1` recap, `3` legal pages). Live `ETag` + Zod v4 HTTPS sync + SQLite KV (`kv.ts` native, `kv.web.ts` web preview adapter). My Cards, Saved, Continue Reading, reading scale, theme switcher, optional onboarding, notification preferences.
- **Phase 8–9 (QA, Visual Review & Refinement)**: Passed unit (`13/13`), parity (`581/581`), `tsc`, `eslint`, `prettier`, `expo-doctor` (`19/20`), `expo export` (Android Hermes + Web), and `expo prebuild --platform android`. Reviewed 19 Chromium RN-Web screenshots (`0` errors, `0` overflows) and fixed 8 real visual/data bugs (including `tx-charges.tsx` issuer lookup bug, `feeSummary` boilerplate, header overlap, `pay-bill` dedupe, `360px` alert wrap, `saved` subtitle, `search` dot, `loan-emi` donut label).
- **Phase 10 (Docs & Release Prep)**: Wrote `README.md`, `GEMINI.md` update, `.env.example`, `eas.json`, `docs/FIREBASE-SETUP.md`, `docs/PLAY-STORE-CHECKLIST.md`, `docs/FEATURE-COVERAGE.md`, `docs/TESTING-REPORT.md`.

## Pending Tasks (Owner / Windows 11 Pro)

1. **Transfer & sideload preview APK**: `avhishek-v1.0.0-preview-arm64.apk` (`39 MB`) exceeds the `8 MB` `user/file` attachment limit; awaiting owner choice (GitHub Release upload vs private Drive vs local build).
2. **Physical Android / AVD QA**: test hardware predictive back, native SQLite restart persistence, keyboard avoidance, TalkBack, UPI deep links, and cold-start speed on Windows 11 Pro AVD or physical Android phone.
3. **Optional live sync upgrade**: review and PR `docs/website-sync-proposal/build-mobile-api.mjs` into `theavhishek/abhishek-credit-cards` (zero cost on Vercel) so portfolio/reviews/movies/pay/support/EMI/tx-charges also update live without Play releases.
4. **Optional Firebase FCM**: create Firebase project, download `google-services.json` outside Git (see `docs/FIREBASE-SETUP.md`).
5. **Play Store launch**: confirm `in.avhishek.app`, create upload keystore / Play App Signing, host `/.well-known/assetlinks.json`, update privacy policy, complete Data Safety & Financial Features declarations (`docs/PLAY-STORE-CHECKLIST.md`).
6. **Follow-up v1.1 items**: port 15 per-card `assets/*-calc.js` spend calculators natively, tighten `feeSummary` extraction for 4 remaining review intros, strip trailing `·` on issuer-less `recap` search hits.
7. **GitHub push**: review commits on `feat/avhishek-mobile-app` before approving push to public `theavhishek/avhishek-app`.

## Testing Summary

- `npm test`: **13/13 PASS**
- `npm run test:parity`: **581/581 exact matches** vs `avhishek.in`
- `npm run typecheck`: **0 errors**
- `npm run lint`: **0 errors, 0 warnings**
- `npm run format:check`: **PASS**
- `npx expo-doctor`: **19/20 PASS** (`typescript` `5.9.3` vs expected `~6.0.3`)
- `npm audit --audit-level=high`: **8 transitive advisories** (6 mod, 2 high; no non-breaking fix)
- `node .agents/scripts/verify-env.mjs`: **PASS (57) | WARN (0) | FAIL (0)**
- `npx expo export --platform android`: **PASS** (Hermes `9 MB` / 10 TTF fonts)
- `npx expo export --platform web --output-dir dist-web`: **PASS**
- `npx expo prebuild --platform android --no-install`: **PASS** (`AndroidManifest.xml` hardened)
- `./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a`: **PASS** (`39 MB` / `40,706,092` B, SHA-256 `d77fc42c…`, `apksigner` OK, embedded Hermes bundle, Google Maven Central GCS mirror + `-Xmx4096m -XX:MaxMetaspaceSize=1024m`)
- RN-Web Chromium screenshots (19 routes/viewports + 2 scrolls): **PASS** (`0` console/page errors, `0` overflows)

## Session Handover

Read `GEMINI.md`, `.planning/STATE.md`, `docs/TESTING-REPORT.md`, and `docs/FEATURE-COVERAGE.md` before continuing. On Windows 11 Pro, run `npx @opengsd/gsd-core@latest --antigravity --local` once if using GSD hooks locally, then run `npm install` and build the Android dev APK.
