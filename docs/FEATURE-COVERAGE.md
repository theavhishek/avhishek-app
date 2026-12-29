# Website-to-App Feature Coverage Matrix (`avhishek.in` → Avhishek App)

Audit source: read-only clone of `theavhishek/abhishek-credit-cards` (snapshot generated `2026-12-29T18:26:07.884Z`).
No WebView wrappers are used for core UI. Every screen uses native React Native components adapted for Android-first, one-handed mobile use.

## Navigation Mapping (5-Tab Architecture)

| Website Destination | Mobile App Route | Implementation Status | Notes & Differences |
| --- | --- | --- | --- |
| `/` (`home.html`) | `/(tabs)` (`Home`) | **Implemented (native)** | Redesigned editorial mobile feed: compact branded bar, breaking devaluation alert, quick tools strip, live CRED/slice drop countdowns, upcoming effective changes (prioritising My Cards), Continue Reading, latest updates & reviews. Zero oversized hero banners. |
| `/card-reviews` (`card-reviews.html`), `/bank-accounts` | `/(tabs)/cards` (`Cards` tab · `Reviews`) | **Implemented (native)** | Search, category filter chips (Card / Debit / Bank Account), bank artwork & logos, bookmarking. |
| `/portfolio` (`portfolio.html`) | `/(tabs)/cards` (`Cards` tab · `Abhishek's 53`) | **Implemented (native)** | Full 53-card / 22-bank portfolio separated clearly from the user's own **My Cards** picker (`32 LTF`, `25 RuPay`, `13 favorites`). |
| `/card-reviews/*.html` (18 reviews) & `/bank-accounts/*.html` (2 reviews) | `/cards/[slug]` | **Implemented (native)** | Native card artwork, fees/key numbers, Quick Verdict upfront, verbatim affiliate CTAs (`linkzip.in/...`) with disclosure, related live updates, expandable review sections, FAQs, official bank sources, share canonical URL. |
| Per-card reward calculators (`assets/*-calc.js`, 15 cards + 2 helpers) | Linked from `/cards/[slug]` → `Open full interactive review on avhishek.in` | **Partial (external link)** | All core site-wide financial calculators (Loan EMI, No-Cost EMI, Transaction Charges, Movie Offers, UPI ID/QR) are ported natively with parity verification. The 15 individual review-page spend calculators (`bob-calc.js`, `boi-calc.js`, `cashin-calc.js`, `eternal-calc.js`, `hello-calc.js`, `hsbc-one-calc.js`, `kiwi-calc.js`, `phonepe-calc.js`, `pixel-calc.js`, `rewardz-calc.js`, `simplycash-calc.js`, `slice-s-calc.js`, `swiggy-calc.js`, `unity-calc.js`, `zepto-calc.js`) remain linked externally via Custom Tabs until a follow-up phase ports each card's rule table. |
| `/updates` (`updates.html`, `archive.html`) & `/updates/*.html` (40 indexed posts) | Home feed + `/updates/[slug]` | **Implemented (native + live sync)** | Live refresh from `https://avhishek.in/assets/updates-index.json` + on-demand Markdown body fetch from GitHub raw content with SQLite offline cache, adjustable reading font size, reading progress bar, Continue Reading, publication vs effective dates, bookmark & native share. *(2 of 42 `.md` files in `content/updates/` were excluded from `updates-index.json` by the site itself.)* |
| `/recap` & `/recap/november-2026` | `/recap/[slug]` | **Implemented (native)** | Monthly digest sections rendered natively from bundled snapshot. |
| `/movie-offers` (`movie-offers.html`) | `/(tabs)/offers` (`Movies`) | **Implemented (native)** | Full 229-offer evaluator ported from `movie-offers-core.js`: ticket price, quantity, show date, platform filter (BookMyShow / District / PVR), My Cards filter, search, savings breakdown, promo code copy, eligibility/exclusions. |
| `/cred-slice-deals` (`cred-slice-deals.html`) | `/(tabs)/offers` (`Daily Deals`) | **Implemented (native)** | 14 latest drops bundled + live `deals-bar.json` sync summary, live IST countdown timer (pauses in background), ranking/best-deal badge, sold-out handling, filter by CRED Daily / slice Spark. |
| Bank / merchant offers feed | `/(tabs)/offers` (`Bank Offers`) | **Implemented (native)** | Filtered updates categorised as offers/bonuses/promos linked straight to full native article readers. |
| `/pay-credit-card-bill` (`pay-credit-card-bill.html`) | `/tools/pay-bill` | **Implemented (native)** | 26 issuers: NEFT/IMPS IFSC, account format, posting times, BBPS status, official links & one-tap copy. |
| `/credit-card-upi-id` (`credit-card-upi-id.html`) | `/tools/upi-id` | **Implemented (native + security-hardened)** | 4 safe banks (ICICI, Axis, Equitas, AU) generate UPI VPA + native offline SVG QR (`qrcode-generator`) in memory using mobile + last 4/6 digits only. 3 full-PAN banks (SBI Card, IDFC FIRST, Amex) show **format guide only — zero PAN input field**. |
| `/support` (`support.html`, `/bank-support`) | `/tools/support` | **Implemented (native)** | 26 issuers: customer care phone numbers (`tel:`), WhatsApp (`https://wa.me/...`), L1/L2 Nodal Officer/L3 Principal Nodal Officer emails (`mailto:`), official grievance portals, save favorite banks. |
| `/calculator/loan-emi` (`loan-emi.html`) | `/tools/loan-emi` | **Implemented (native)** | Full `emi-core.js` engine: reducing vs flat rate, processing fee modes (`upfront`/`deducted`/`financed`), GST on fees, prepayments, true APR (IRR), SVG donut breakdown with numeric legend, amortization preview. |
| `/calculator/no-cost-emi` (`no-cost-emi.html`) | `/tools/no-cost-emi` | **Implemented (native)** | Full `emi-core.js` No-Cost EMI engine across 26 bank programs & merchants: upfront discount vs cashback vs low-cost modes, **18% GST on interest & fee**, true effective cost vs paying upfront. |
| `/tools/transaction-charges` (`transaction-charges.html`) | `/tools/tx-charges` | **Implemented (native)** | Full `tx-charges-core.js` engine: 14 issuers, 48 rules (Wallet MCC 6540, Utility MCC 4900, Rent, Education, Fuel, etc.), aggregate prior-spend thresholds, min/max caps, GST breakdown, explicit no-fee & unmapped states. |
| `/tools` (`tools.html`) | `/(tabs)/tools` (`Tools`) | **Implemented (native)** | Task-oriented tool launcher with pin-to-Saved bookmarking. |
| Global search (`assets/search-index.json`) | `/search` | **Implemented (native)** | Instant grouped search across Tools, Reviews, Updates, 53 Cards, Bank Support, and Movie Offers with Indian aliases (`ltf`, `bms`, `pvr`, `amex`, `scbl`, `mcc`), search history, and clear-history button. |
| `/about`, `/privacy`, `/disclaimer` | `/legal/[page]` | **Implemented (native)** | Rendered natively from site snapshot with canonical web link. |
| `/links` (`links.html`) | Settings / Legal links | **Deferred (covered by tabs & external links)** | All tool, review, and affiliate destinations are directly reachable inside the 5-tab app without a separate link-in-bio screen. |
| `/404.html` | Not-found states inside routes | **Implemented (native)** | Clean `EmptyState` recovery on missing review/update slugs. |
| RSS `/updates/feed.xml` | Not needed on mobile | **N/A** | App consumes structured JSON `updates-index.json` directly instead of XML RSS. |

## Mobile-Exclusive Features Added

| Feature | Status | Details |
| --- | --- | --- |
| **My Cards** (owner-separated) | **Implemented** | Pick owned bank + card names only (zero card numbers). Personalises Home alerts, upcoming changes, and Movie Offer filtering. |
| **Saved** tab | **Implemented** | Local SQLite persistence for saved reviews, articles, offers, pinned tools, and bank support entries. |
| **Offline-first reading & tools** | **Implemented** | `src/data/generated/` bundled snapshots + SQLite cache + `expo-image` disk cache + offline SVG QR & calculators. |
| **Theme & reading scale** | **Implemented** | Light (`#FAFAFA`), Dark (`#0A0B0C`), System theme + adjustable editorial reading font size (Small / Default / Large). |
| **Optional onboarding** | **Implemented** | Short, skippable modal to select My Cards; never mandatory, no login wall. |
| **Android App Links** | **Configured** | `intentFilters` with `autoVerify: true` for `avhishek.in` paths (requires hosting `assetlinks.json` post-Play signing). |
| **Push notification preferences** | **UI + local state ready** | Topic toggles in `/notifications` & `/settings`. Live FCM delivery requires Firebase project + `google-services.json` (see [FIREBASE-SETUP.md](./FIREBASE-SETUP.md)). |
| **Live sync for remaining JS datasets** | **Proposal ready** | `updates-index.json`, `deals-bar.json`, `search-index.json`, and Markdown bodies sync live today. Portfolio/reviews/movie-offers/pay/support/tx-charges/emi-issuers ship bundled and have a ready-to-add zero-cost build script at [build-mobile-api.mjs](./website-sync-proposal/build-mobile-api.mjs). |
