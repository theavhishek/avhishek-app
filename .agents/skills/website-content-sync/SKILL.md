---
name: website-content-sync
description: >-
  Guides designing, validating, and debugging data synchronization between
  avhishek.in (source repo: theavhishek/abhishek-credit-cards) and the native
  Avhishek mobile app. Use when defining content schemas, fetch/caching logic,
  offline snapshots, RSS/JSON feeds, deep links, or sync failure handling.
---

# Website Content Sync (`avhishek.in` → Mobile App)

Defines reliable, versioned, offline-first synchronization from `avhishek.in`
into native mobile views — without scraping fragile HTML or cloning the website
in a WebView.

## Activation Criteria

Activate this skill when you:
- Design or modify API/feed contracts linking `avhishek.in` and the app.
- Build fetchers, parsers, cache layers, schema validators, or offline seed data.
- Handle deep links (`https://avhishek.in/...` → Expo Router routes).
- Sync time-sensitive data: daily deals (CRED/slice), offer expiry dates,
  devaluation calendar entries, card reviews, or bank support contacts.

## Known Source Architecture (`avhishek.in`)

Verified from `theavhishek/abhishek-credit-cards` (read-only reference — never
modify the website repo from mobile tasks without explicit approval):
- Hosted on Vercel (`avhishek.in` and `cards.avhishek.in`), largely static
  build artifacts plus lightweight `/api/` endpoints (`social-stats.js`,
  `subscribe.js`).
- Structured datasets/generators exist for:
  - Card reviews & guides (`/card-reviews`, `src/`, `scripts/reviews/`)
  - Updates / devaluations / launches & RSS (`/updates/feed.xml`, `content/updates`)
  - Bank support & bill-pay / UPI details (`scripts/upi/`, `assets/*-issuers.js`)
  - Transaction charges (`data/transaction-charges`, 14+ banks)
  - Movie offers (`scripts/movie-offers/`, BookMyShow, District, PVR INOX)
  - Daily deals (`assets/deals-bar.json`, `assets/deals-data.js`, `scripts/deals/`)
  - EMI issuer rules (`assets/emi-issuers.js`)

## Sync Rules

1. **Prefer explicit versioned JSON contracts over HTML scraping**:
   - Define typed mobile-friendly JSON endpoints (e.g., static generated
     `/api/mobile/v1/*.json` or versioned manifest hosted on `avhishek.in`, or
     a clean intermediate backend) with `schemaVersion`, `generatedAt` (ISO-8601
     UTC), and `contentHash` / `ETag`.
   - Never couple mobile screens to raw HTML DOM classes or inline JS globals
     from `avhishek.in` pages.
   - If the website does not yet publish a required JSON endpoint, document the
     exact contract proposal in `docs/CONTENT-SYNC.md` and ask before altering
     `theavhishek/abhishek-credit-cards`.
2. **Runtime schema validation (Fail-Safe)**:
   - Parse every fetched payload through a strict runtime validator (`zod` or
     equivalent) before writing to local cache.
   - Reject malformed/corrupt payloads gracefully: keep the last known-good
     cached snapshot, log the schema mismatch, and never crash the app or wipe
     valid local data.
3. **Conditional fetching & caching**:
   - Honor HTTP `ETag` / `If-None-Match` and `Cache-Control` headers (`max-age`,
     `stale-while-revalidate`) matching Vercel's caching rules.
   - Ship a bundled minimal offline seed (or fallback snapshot) only for
     critical static reference data (e.g., EMI formulas/defaults, bank list)
     with clear "Last verified" dates.
   - Clearly display freshness for volatile items (CRED Deal of the Day, slice
     Spark, movie offer caps, active devaluations).
4. **Timezone & Lifecycle Accuracy (IST)**:
   - Indian bank offers, billing cycles, and daily deals evaluate in
     **Asia/Kolkata (IST, UTC+05:30)** — store timestamps as UTC ISO-8601 and
     compare/display explicitly in IST so offers do not flip early/late on
     devices set to other time zones.
   - Never hardcode countdown outcomes client-side without checking `expiresAt`.
5. **Graceful backwards compatibility**:
   - Support additive fields safely (`unknown` extra keys stripped/ignored
     rather than throwing).
   - Gate breaking schema changes behind a version bump (`v1` → `v2`) or
     `minSupportedAppVersion` notice.
6. **Deep linking parity**:
   - Map canonical `avhishek.in` paths (`/card-reviews/:slug`, `/updates/:slug`,
     `/bank-support`, `/pay-credit-card-bill`, `/calculator/loan-emi`,
     `/calculator/no-cost-emi`, `/movie-offers`, `/cred-slice-deals`) cleanly to
     native Expo Router routes, validating slugs and falling back cleanly to the
     section index for unknown slugs.
7. **Security & source attribution**:
   - Enforce HTTPS only; preserve each offer/devaluation's official bank source
     URL for user verification.
   - Never execute remote JavaScript fetched from `avhishek.in` (no `eval`, no
     dynamic code loading from `assets/*.js`).

## Practical Example: Versioned Sync Envelope

```ts
import { z } from 'zod';

export const SyncEnvelopeSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    schemaVersion: z.literal(1),
    generatedAt: z.string().datetime(),
    etag: z.string().optional(),
    sourceUrl: z.string().url().optional(),
    data: dataSchema,
  });
```

## Verification Checks

1. Verify every remote payload passes runtime schema validation tests including
   missing optional fields, unexpected extra fields, and corrupt/truncated JSON.
2. Confirm a failed fetch or HTTP `500` preserves the prior valid cache without
   clearing user bookmarks or crashing.
3. Verify `ETag` / `304 Not Modified` avoids re-parsing unchanged payloads.
4. Test IST boundary transitions (23:59 IST / 00:01 IST) for daily deals and
   offer expiry badges.
5. Confirm zero HTML scraping regexes or remote `eval` / JS script injection.
