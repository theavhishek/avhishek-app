# Requirements Ledger

> **Status**: `APPROVED & IMPLEMENTED (v1)` on `feat/avhishek-mobile-app` (`2026-12-29`).

## Resolved Product Decisions

1. **MVP Feature Scope**: Full v1 coverage across 5 native tabs (`Home`, `Cards`, `Offers`, `Tools`, `Saved`):
   - Card portfolio reconciled from `assets/data.js` (`53 cards / 22 banks`, `32 LTF`, `25 RuPay`, `13 favorites`) — separated from user's **My Cards**.
   - 20 full reviews (18 card/debit + 2 bank accounts) with Quick Verdict, fees, affiliate CTAs (`linkzip.in/...`) + disclosures, FAQs, and official sources. *(15 per-card `*-calc.js` spend calculators link externally via Custom Tabs until a follow-up phase.)*
   - 40 indexed updates & devaluation alerts, reading progress, adjustable reading scale, Continue Reading, and monthly recap (`november-2026`).
   - Bank support directory (26 issuers + WhatsApp + L1/L2/L3 escalation + RBI Ombudsman).
   - Pay card bill details (26 issuers) + privacy-first UPI ID & offline SVG QR generator (4 safe banks; 3 full-PAN banks format-guide only).
   - Loan EMI & No-Cost EMI calculators (`emi-core.js`, 26 issuers, 18% GST on interest & fee, true APR).
   - Transaction charges (`tx-charges-core.js`, 14 issuers, 48 rules for Wallet MCC 6540 & Utility MCC 4900).
   - Movie ticket offers (`movie-offers-core.js`, 229 offers) & Daily Deals (`CRED Deal of the Day`, `slice Spark`, live IST countdown).
   - Global instant search with Indian aliases (`ltf`, `bms`, `pvr`, `amex`, `scbl`, `mcc`) + search history.
2. **Content Backend / Sync**: Live HTTPS JSON + Markdown sync from `avhishek.in` (`updates-index.json`, `deals-bar.json`, `search-index.json`) & GitHub raw Markdown with `ETag` + Zod v4 validation + SQLite cache + bundled seed fallback. Optional zero-cost `/api/mobile/v1/*.json` build script proposed at `docs/website-sync-proposal/build-mobile-api.mjs` (NOT applied to website).
3. **Accounts / Personalization**: Local-only (`expo-sqlite` KV + Zustand; `kv.web.ts` for web previews). Zero mandatory login. Optional FCM push preference UI ready (requires user's `google-services.json` for live push).
4. **App Identifier**: `in.avhishek.app` (Android `package` & iOS `bundleIdentifier`). Confirm before permanent Play Console upload.
5. **Analytics / Crash Reporting**: Zero third-party analytics, ads, or trackers added.
6. **External Services / Approvals**: Zero paid infrastructure created; CodeRabbit cloud review deferred pending explicit consent; Google Play Console (`$25` one-time) and Apple Developer (`$99/yr` future iOS) remain owner decisions.

## Deferred Follow-ups

- Port the 15 per-card review spend calculators (`assets/*-calc.js`) natively.
- Host `https://avhishek.in/.well-known/assetlinks.json` after Play App Signing enrollment.
- Optional Firebase project setup (`google-services.json`) for live FCM delivery.
- Optional `build-mobile-api.mjs` PR on `theavhishek/abhishek-credit-cards` for live updates to portfolio/reviews/movie/pay/support/EMI/tx-charges datasets.
