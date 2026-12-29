---
name: avhishek-mobile-design
description: >-
  Enforces Avhishek's editorial, mobile-first native UI design system for React
  Native and Expo (Android-first, iOS-ready). Use when designing, scaffolding,
  styling, or reviewing any screen, component, navigation bar, card, chart,
  bottom sheet, or theme token in the Avhishek mobile app.
---

# Avhishek Mobile Design System

Authoritative design standards for the Avhishek mobile app (`avhishek.in` brand,
built natively with React Native + Expo + TypeScript). This skill complements
`expo-native-ui` and `expo-design-system` with Avhishek's exact brand identity,
Indian fintech/editorial clarity, and strict anti-cloning rules.

## Activation Criteria

Activate this skill whenever you:
- Create or modify a screen layout, component, modal, bottom sheet, or tab bar.
- Define or edit theme tokens (colors, typography, spacing, radii, elevation).
- Port a capability from `avhishek.in` (card reviews, updates, bank support,
  movie offers, daily deals, UPI bill-pay, EMI calculators) into the app.
- Perform a visual or UI polish pass.

## Non-Negotiable Design Mandates

1. **Original mobile-first layouts**: Design every screen from scratch around
   thumb zones, vertical rhythm, and compact glanceable cards — never squeeze a
   desktop grid or editorial webpage column onto a phone screen.
2. **Native Android interactions**: Honor Material 3 ripple feedback
   (`android_ripple` / native pressables), predictive back navigation, system
   edge-to-edge bars (`react-native-edge-to-edge` / Expo config), native bottom
   sheets, system share sheets, haptic ticks (`expo-haptics` used sparingly),
   and native keyboard avoidance. Keep abstractions iOS-ready (SF Symbols /
   native tab & modal semantics later).
3. **No website cloning**: Do not reproduce `avhishek.in` HTML headers, hover
   effects, desktop search bars, or web-style footers. Translate user *intent*
   and *data* into native workflows (tabs, segmented controls, searchable lists,
   contextual sheets).
4. **No WebView-based architecture**: Never embed `avhishek.in`, calculators,
   bank-support pages, or offer indexes in `react-native-webview` or Expo DOM
   components as the core app UI. Render all primary content, calculators, and
   UPI QR codes natively. External bank/offer terms links may open via
   `expo-web-browser` (Custom Tabs / SFSafariViewController) only when leaving
   the app.
5. **No generic AI-generated interface patterns**: Ban default purple/indigo
   gradients, floating rainbow glows, glassmorphism spam, nested card-in-card
   boxes, arbitrary decorative icons on every line, unrequested hero marketing
   banners, and fake filler metrics. Let typography, whitespace, hairline
   dividers, and real credit card data carry the visual weight.
6. **Premium editorial design**: Pair confident display typography with calm,
   scannable body copy and tabular monospace figures. Put the "catch" (caps,
   exclusions, fee waivers, GST) upfront in plain language, matching
   Avhishek's editorial voice.
7. **Consistent brand identity**: Ground tokens directly in `avhishek.in`
   (see `docs/DESIGN-SYSTEM.md` once populated):
   - **Accent**: `#FC6E20` (Avhishek Signal Orange) — reserve strictly for
     primary actions, active indicators, key pill highlights, and high-signal
     status accents. Verify contrast before placing white/dark text on it.
   - **Light surfaces**: `#FAFAFA` canvas, crisp `#FFFFFF` elevated cards,
     subtle hairline borders, deep charcoal ink (`>= 4.5:1` contrast).
   - **Dark surfaces**: `#0A0B0C` true-charcoal canvas (not flat `#000000`
     except optional OLED detail), elevated dark cards, subtle luminance steps
     rather than heavy drop shadows.
   - **Typography**: `Bricolage Grotesque` for editorial display headings
     (including rupee glyph `₹` / `U+20B9` coverage — verify font file!),
     `Geist` for body and UI controls, and `Geist Mono` (with
     `fontVariant: ['tabular-nums']`) for amounts, APRs, caps, MCC codes, and
     helpline numbers.
   - **Semantic status palette**: Amber `#F59E0B` (offers/warnings), Red
     `#EF4444` (devaluations/fees), Green `#22C55E` (revaluations/waivers/savings),
     Sky `#0EA5E9` (info/UPI/launches), Violet `#8B5CF6` (category tag accent,
     used sparingly — never as a generic UI gradient).
8. **Consistent typography and spacing**: Use an explicit 4pt spacing scale
   (`4, 8, 12, 16, 20, 24, 32, 48`), fixed type ramp with `allowFontScaling`
   enabled, and consistent radii (e.g., `8` chip, `12` control, `16` card,
   `24` sheet, `9999` pill). Never hardcode magic pixel numbers inline.
9. **Proper visual hierarchy**: One dominant headline/figure per screen fold,
   clear secondary metadata row, subdued tertiary disclaimers. On financial
   tools, the computed answer (e.g., true effective APR or monthly EMI) owns
   the focal point before secondary breakdowns.
10. **Accessible touch targets**: Minimum `48 x 48 dp` interactive hit area on
    Android (`hitSlop` where visual icon is compact). Minimum `8 dp` gap
    between adjacent destructive/primary actions.
11. **Light and dark mode**: Every component must read semantic theme tokens
    (`colors.background`, `colors.surface`, `colors.textPrimary`,
    `colors.border`, `colors.accent`). Never ship hardcoded `#FFFFFF` or
    `#000000` inside feature screens. Respect system preference with manual
    override support.
12. **Appropriate gestures**: Use native horizontal swipe-to-dismiss on sheets
    and carousels where natural, pull-to-refresh on live feeds/deals, and haptic
    detents on slider ticks or copy-to-clipboard actions. Never hide critical
    actions behind undocumented gestures alone.
13. **One-handed usability**: Place primary navigation (bottom tabs), primary
    filters, search triggers, copy buttons, and calculator CTAs within the lower
    two-thirds of the viewport. Keep headers compact with concise titles.
14. **Minimal visual clutter**: Prefer whitespace and single hairline dividers
    over stacked shadows and colored badge soup. Limit cards to 3-4 scannable
    data slots maximum; reveal full fine print in a clean detail screen or
    expandable section.

## Practical Examples

### Good vs. Bad: Card Offer Row

- **Avoid (web clone / clutter)**: Full bordered card inside a card, 5 colored
  pills, desktop hover caption, small 24dp edit button, hardcoded `#fff`.
- **Prefer (Avhishek native editorial)**:
  - Flat `surface` row on `background` with single `hairlineWidth` divider.
  - Line 1: Issuer + Card name (`Geist`, semibold, 15sp) and key value right-aligned
    in `Geist Mono` tabular (`4 free/qtr` or `₹1,500 cap`).
  - Line 2: Booking app + concise catch (`Till 31 Mar 2027 · Min. ₹2,000`).
  - Full row is `>= 56dp` tall, native `android_ripple`, opens native detail sheet.

### Good vs. Bad: Loan / No-Cost EMI Screen

- **Avoid**: Embedding `/calculator/loan-emi.html` in a WebView, or dumping a
  wall of form inputs above the fold so the result is hidden off-screen.
- **Prefer**: Compact top summary showing monthly EMI and **true effective rate
  after GST & fees** in `Bricolage Grotesque` / `Geist Mono` (`tabular-nums`),
  clean grouped sliders/numeric inputs in thumb reach, native `₹` Indian grouping
  (`₹10,00,000` not `₹1,000,000`), and expandable month-by-month schedule.

## Verification Checks

Before approving any UI PR or phase:
1. Confirm zero `react-native-webview` / DOM-component imports for core screens.
2. Verify both **Light (`#FAFAFA`)** and **Dark (`#0A0B0C`)** mode screenshots
   on an Android viewport (e.g., `1080x2400` / ~360-412dp width).
3. Check contrast ratios (`>= 4.5:1` body text, `>= 3:1` large text/icons),
   especially white vs dark ink on `#FC6E20` buttons and chips.
4. Confirm `₹` glyph renders in `Bricolage Grotesque` / `Geist Mono` without
   fallback boxes or baseline jumps.
5. Check all interactive controls meet `>= 48dp` Android touch target size.
6. Verify font scaling at `1.3x` / `1.5x` without clipped labels or overlapping
   currency figures.
7. Confirm no hardcoded hex colors outside the theme token module.
