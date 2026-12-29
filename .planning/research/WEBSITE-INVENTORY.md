# Avhishek Website Feature Inventory (`avhishek.in`)

Source verified read-only on `2026-12-29` from live `https://avhishek.in` and
the separate website repository `theavhishek/abhishek-credit-cards` (Vercel).

> [!NOTE]
> `theavhishek/abhishek-credit-cards` is a separate repository from
> `theavhishek/avhishek-app`. Never modify the website repo from mobile tasks
> without explicit approval.

## Published Surface Area

| Area | Route / Subdomain | Verified Data / Logic Assets | Mobile Relevance (Pending User Scope) |
| --- | --- | --- | --- |
| **My Card Collection** | `cards.avhishek.in` (`/portfolio`) | 53 cards held across 22 Indian banks (README, 24 Dec 2026; note homepage widget copy mentions 11 in one card block — reconcile with owner) | Browse, search, filter by bank/type, perks, fee waivers, caps |
| **Card & Account Reviews** | `/card-reviews` | 15+ reviews & guides (`src/card-reviews-entry.tsx`, `scripts/reviews/`), many with interactive per-card calculators (`bob-calc.js`, `boi-calc.js`, `cashin-calc.js`, `eternal-calc.js`, `calc-max.js`) | Native editorial reader, interactive spend calculators |
| **News, Offers & Devaluations** | `/updates`, `/updates/feed.xml` | 37+ posts (`content/updates`, `scripts/updates/`, `scripts/offers/`), automated offer expiry/launch lifecycle, updates calendar, RSS feed | Feed with type chips, date calendar, devaluation alerts |
| **Monthly Recap** | `/recap` | Monthly summary of launches, devaluations, offers, upcoming changes | Digest cards |
| **Bank Support Directory** | `/bank-support` | Helplines & complaint emails for 26 issuers in escalation order (Customer Care → Nodal → Principal Nodal → RBI Ombudsman), WhatsApp banking for 21 banks | One-tap dial/email/copy, offline escalation guide |
| **Pay Your Card Bill** | `/pay-credit-card-bill` | NEFT, IMPS, UPI bill-payment instructions & settlement times across 26 issuers | Quick-copy details, issuer reference |
| **Card Bill UPI ID Finder** | `/credit-card-upi-id` | Published bank UPI ID format builder + QR code (`qrcode-generator`, `scripts/upi/bake.mjs`) | Native UPI ID builder + native SVG QR + copy |
| **Loan EMI Calculator** | `/calculator/loan-emi` | Pure JS engine `assets/emi-core.js`, `src/loan-emi-donut-entry.tsx`, Node test suite `scripts/emi/emi.test.mjs` | Pure TS native calculator, prepayment savings, donut breakdown |
| **No-Cost EMI Calculator** | `/calculator/no-cost-emi` | Same `assets/emi-core.js` + `assets/emi-issuers.js` (interest, 18% GST, processing fee, effective rate) | Pure TS native calculator showing real cost vs "0%" |
| **Transaction Charges** | `/tools/transaction-charges` | `data/transaction-charges`, `scripts/tx-charges/` covering wallet & utility bill fees across 14 banks | Searchable bank fee comparison |
| **Movie Ticket Offers** | `/movie-offers` | 229 movie offers across BookMyShow, District, PVR INOX (`scripts/movie-offers/`) | Filter by app/bank/card, caps, min booking, expiry |
| **Daily Deals** | `/cred-slice-deals` | CRED Deal of the Day + slice Spark (`assets/deals-bar.json`, `assets/deals-data.js`, `scripts/deals/`) with live countdown timers | Live IST timers, deal cards |
| **Editorial / Legal** | `/about`, `/privacy`, `/disclaimer` | Independent affiliate disclosure, "not financial advice" notice, WhatsApp channel, social links (`api/social-stats.js`, `api/subscribe.js`) | Native About, Privacy, Disclaimer, links |

## Observed Website Technical Characteristics

- **Hosting**: Vercel (`server: Vercel`), HTTP/2, HSTS (`max-age=63072000`),
  strict CSP, `nosniff`, `SAMEORIGIN`.
- **Caching headers**: `immutable` 1y for `.woff2` & `?v=` assets; 1h
  `must-revalidate` for `assets/*-(data|issuers).js`.
- **Serverless APIs**: `/api/social-stats.js`, `/api/subscribe.js`.
- **No mobile JSON API yet**: Most content is statically baked HTML/JS bundles.
  See [CONTENT-SYNC.md](./CONTENT-SYNC.md).
- **Analytics**: GA4 / GTM + Umami Cloud (do NOT blindly replicate web trackers
  inside mobile without privacy review & Play Data Safety declaration).
