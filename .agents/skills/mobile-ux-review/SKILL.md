---
name: mobile-ux-review
description: >-
  Audits mobile user flows, navigation ergonomics, thumb-zone reachability,
  information architecture, microcopy, empty/offline/error states, and Android
  platform conventions in the Avhishek app. Use after building a screen, flow,
  navigation change, or before completing a UI phase.
---

# Mobile UX Review

Systematic UX evaluation focused on real-world Indian credit card users using
Avhishek one-handed on Android phones (often on slow/spotty mobile networks).

## Activation Criteria

Activate this skill when:
- Reviewing a newly implemented screen, flow, or navigation structure.
- Designing onboarding, search, filtering, calculators, bill-pay, or escalation
  flows.
- Running a phase gate audit before marking a UI phase complete.

## Review Framework

### 1. Task Efficiency & Information Architecture
- Can a user reach their top 3 jobs in `<= 2` taps from launch? (e.g., look up a
  card's cap/catch, copy bank helpline or UPI bill-pay ID, check today's deal
  or run an EMI check.)
- Are bottom tabs concise (`4-5` max), labeled clearly, with distinct icons and
  no redundant hamburger drawer?
- Are destructive/external actions (dialing a bank, opening RBI Ombudsman,
  launching a booking app) clearly labeled before triggering?

### 2. One-Handed Ergonomics & Gestures
- Primary triggers, filter chips, numeric keypads, and copy actions sit within
  comfortable lower-screen thumb reach on `6.1"–6.7"` phones.
- Android hardware/gesture back reliably pops modals, sheets, and nested routes
  in the expected order (never unexpectedly exits the app from a detail view).
- Pull-to-refresh works on live data feeds; swipe-to-dismiss works smoothly on
  bottom sheets.

### 3. Cognitive Load & Editorial Clarity
- Does the screen surface the *catch* upfront (shared caps, exclusions, GST on
  interest, minimum booking amount, offer expiry date)?
- Avoid dense comparison tables that force horizontal scrolling on a 360dp
  viewport; restructure as stacked key-value cards or expandable rows.
- Use concise Indian English matching `avhishek.in` (no corporate jargon, no
  fabricated hype, explicit dates in `DD MMM YYYY` and IST timestamps for live
  deals/timers).

### 4. States & Resilience
Every data-driven screen must explicitly design and test:
- **First load**: Lightweight skeleton matching final layout (no full-screen
  blocking spinners for cached content).
- **Offline / stale cache**: Show last synced timestamp (`Updated 2h ago`) and
  let users keep reading cached cards, helplines, and running offline calculators.
- **Empty / no search hits**: Actionable reset button or nearby suggestion.
- **Error state**: Plain-language reason + single `Retry` button (no raw stack
  traces or cryptic HTTP codes).
- **Expired offer / devaluation**: Visually clear muted/warning status with
  effective date rather than silently disappearing or misleading the user.

### 5. Utility Micro-Interactions
- One-tap copy with instant subtle confirmation (toast/inline check + light
  haptic) for UPI IDs, NEFT/IMPS account formats, IFSC codes, and helpline
  emails.
- Explicit validation on numeric inputs (Indian shorthand like `1.5L`, `2 lakh`,
  `50k` if supported, with clean numeric keyboard on mobile).
- Never trap focus or block scrolling with floating banners/toasts.

## Output Format for UX Reviews

Report findings ordered by severity:
- **Critical (Blocker)**: Broken back navigation, unreachable action, misleading
  financial label, dead-end error state, or inaccessible contrast/target.
- **Major**: High tap count, thumb-zone strain, missing offline/stale cue, or
  horizontal overflow on 360dp width.
- **Minor / Polish**: Copy tightening, transition pacing, spacing imbalance.

Include exact file paths, screenshot references (when tested), and concrete
recommended fixes.

## Verification Checks

1. Walk the flow on an Android viewport (360dp–412dp width) using keyboard/back
   navigation and touch taps.
2. Disconnect network (airplane mode / offline mock) and verify cached screens
   and calculators still function cleanly.
3. Verify every async view implements loading, empty, stale, and error states.
4. Confirm zero horizontal clipping or awkward text wrapping on long Indian bank
   names (e.g., `Standard Chartered`, `Punjab National Bank`, `IDFC FIRST Bank`).
