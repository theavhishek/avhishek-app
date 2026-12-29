# Content Synchronisation Architecture (`avhishek.in` → Mobile App)

Status: **PROPOSED — awaiting product requirements & backend approval**.

## Problem

`avhishek.in` currently deploys largely static HTML and bundled JS globals
(`assets/deals-data.js`, `assets/emi-issuers.js`, etc.) on Vercel rather than
a documented versioned mobile REST API. Scraping HTML from mobile breaks easily
and violates our reliability standards.

## Recommended Target Architecture

```mermaid
flowchart LR
  Site["avhishek.in Build (theavhishek/abhishek-credit-cards)"] --> JSON["Static Versioned JSON (/api/mobile/v1/*.json)"]
  JSON --> CDN["Vercel Edge + ETag / Cache-Control"]
  CDN --> Sync["Mobile Sync Layer (src/shared/sync/)"]
  Sync --> Zod["Zod Schema Validation"]
  Zod -->|valid| Cache["Local Persistent Cache (SQLite / MMKV)"]
  Zod -->|invalid / network error| Fallback["Keep Prior Valid Cache + Stale Banner"]
  Cache --> UI["Native Screens (Cards, Reviews, Offers, Support, Deals)"]
  Seed["Bundled Offline Reference Seed"] --> Cache
```

## Proposed Versioned Contracts (To Confirm Before Implementation)

- `GET /api/mobile/v1/manifest.json` — `schemaVersion`, `generatedAt`, dataset
  versions/hashes, `minSupportedAppVersion`.
- `GET /api/mobile/v1/cards.json` — Card index, issuer, perks, fees, caps.
- `GET /api/mobile/v1/reviews.json` — Review metadata & structured native blocks
  (avoid raw HTML dumps where structured sections fit better).
- `GET /api/mobile/v1/updates.json` — Launches, devaluations, offers, calendar
  events, source URLs (mirrors `/updates/feed.xml` with richer typed fields).
- `GET /api/mobile/v1/bank-support.json` — 26 issuers, escalation ladder,
  helplines, bill-pay NEFT/IMPS/UPI details, WhatsApp banking.
- `GET /api/mobile/v1/transaction-charges.json` — Wallet & utility charges (14+ banks).
- `GET /api/mobile/v1/movie-offers.json` — BookMyShow, District, PVR INOX offers.
- `GET /api/mobile/v1/deals.json` — Volatile daily deals (CRED / slice) with
  UTC ISO-8601 `expiresAt` rendered explicitly in IST (`Asia/Kolkata`).
- `GET /api/mobile/v1/emi-issuers.json` — Card EMI issuer fee/GST rules.

> **Decision Needed**: Confirm whether the mobile app should consume static
> generated JSON endpoints added later to `avhishek.in`, a separate backend
> (e.g., Firebase/Supabase/Cloudflare), or bundled offline data for v1.

## Reliability Guarantees

1. **Conditional HTTP (`ETag` / `If-None-Match`)** to minimize mobile data usage.
2. **Fail-safe parsing**: Reject invalid payloads cleanly; retain last known-good
   snapshot and display `Last updated <IST time>`.
3. **Zero remote code execution**: JSON data only — never evaluate `assets/*.js`.
4. **Canonical Deep Links**: Map `https://avhishek.in/...` paths directly to
   Expo Router screens via validated slugs (`^[a-z0-9-]+$`).
5. **Independent Calculator Execution**: Loan EMI & No-Cost EMI run 100% offline
   on device in pure TypeScript.
