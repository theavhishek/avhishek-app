# Requirements Ledger

> **Status**: `PENDING USER INPUT` — No application features have been approved
> yet. Populate this file using `/gsd-new-project` (or directly with the user)
> once mobile product requirements are provided.

## Questions to Resolve Before Phase 1 Scaffolding

1. **MVP Feature Scope**: Which `avhishek.in` areas belong in v1?
   - Card collection (`53 cards / 22 banks` vs reconcile homepage copy `11 cards`)
   - Card & account reviews + per-card calculators
   - News, offers & devaluation alerts + updates calendar + monthly recap
   - Bank support directory + escalation kit + WhatsApp banking
   - Pay card bill details & UPI ID finder + QR code
   - Loan EMI & No-Cost EMI calculators
   - Transaction charges (14 banks)
   - Movie ticket offers (229 offers)
   - Daily deals (CRED Deal of the Day, slice Spark)
2. **Content Backend / Sync**: Static JSON endpoints on `avhishek.in`, separate
   backend (Firebase / Supabase / Cloudflare), or bundled v1 data?
3. **Accounts / Personalization**: Local-only (no login, matching `avhishek.in`)
   or optional sign-in / cloud sync / push notifications (devaluations, deals)?
4. **App Identifier**: Confirm permanent Android package ID (e.g., `in.avhishek.app`)
   and display name before Play Console registration.
5. **Analytics / Crash Reporting**: Zero analytics, self-hosted/Umami, Firebase
   Crashlytics, or Sentry? (Must match Play Data Safety & privacy policy.)
6. **External Paid Services / Review Approvals**: Whether to enable CodeRabbit
   PR/IDE reviews (uploads code), EAS Build/Update/Simulators (paid tiers), or
   Context7 API key (free tier available).

## Approved Requirements

*(None yet — awaiting user PRD / requirements.)*
