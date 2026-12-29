---
name: accessibility-review
description: >-
  Audits mobile accessibility (WCAG 2.2 AA and Android TalkBack / iOS VoiceOver)
  for the Avhishek React Native + Expo app: touch targets, color contrast,
  semantic roles and labels, focus order, font scaling, reduced motion, and
  currency/financial readouts. Use whenever building or reviewing UI components,
  calculators, navigation, or completing a phase gate.
---

# Mobile Accessibility Review (WCAG 2.2 AA + TalkBack)

Ensures the Avhishek app is genuinely usable with Android TalkBack, large
system fonts, high contrast, switch access, and reduced-motion settings — and
ready for iOS VoiceOver later.

## Activation Criteria

Activate this skill when:
- Building or modifying interactive controls, icon buttons, tabs, sliders,
  bottom sheets, charts, QR codes, or forms.
- Defining or tweaking light/dark mode color tokens.
- Running a QA or phase-completion accessibility audit.

## Accessibility Standards

### 1. Touch Targets & Spacing
- Every interactive control (`Pressable`, `TouchableOpacity`, icon button, chip,
  copy icon, close `X`) must have a minimum hit area of **48 x 48 dp** on
  Android (`minWidth: 48, minHeight: 48` or `hitSlop`).
- Maintain at least `8 dp` clear spacing between adjacent targets to prevent
  mis-taps (especially next to `Call Bank`, `Copy UPI ID`, or `Reset`).

### 2. Color Contrast (Both Light & Dark Modes)
- Normal body text (`< 18sp` regular / `< 14sp` bold): **>= 4.5:1** contrast.
- Large text (`>= 18sp` regular / `>= 14sp` bold) & essential UI icons/borders:
  **>= 3.0:1** contrast.
- **Watch `#FC6E20` (Avhishek Signal Orange) carefully!** Pure white text on
  `#FC6E20` is ~2.8:1 (FAILS AA for normal text!). Verify mathematically:
  use dark ink (`#0A0B0C` ≈ 7:1 on `#FC6E20`) for text inside `#FC6E20` pills/buttons,
  OR darken the orange fill (e.g., `#C44D0A` / `#B84708`) when white text is
  required. Verify muted secondary text on `#FAFAFA` and `#0A0B0C` too!
- Never convey meaning by **color alone** (e.g., red devaluation vs green
  revaluation tags MUST include explicit text labels/icons: `"Devaluation"`,
  `"Revaluation"`, `"Expired"`).

### 3. Screen Reader Semantics (TalkBack / VoiceOver)
- Every icon-only button requires a clear `accessibilityLabel` and
  `accessibilityRole="button"` (e.g., `"Copy UPI ID"`, `"Close sheet"`,
  `"Toggle dark mode"`).
- Hide purely decorative icons/avatars from screen readers
  (`importantForAccessibility="no"` / `accessible={false}`).
- Read Indian currency naturally via `accessibilityLabel` when raw text reads
  awkwardly (e.g., `"21,494 rupees per month"` or ensure TalkBack handles `₹`
  clearly; announce `"4 free tickets per quarter"` instead of `"4/qtr"`).
- Set `accessibilityRole="header"` on section/screen headings so TalkBack
  heading navigation works.
- Expose dynamic states (`accessibilityState={{ selected, expanded, disabled,
  checked, busy }}`) on tabs, filter chips, accordions, and submit buttons.
- Announce clipboard copy confirmations and live calculator updates politely
  (`accessibilityLiveRegion="polite"` on Android — without interrupting typing).
- Provide descriptive text alternatives for visual data (EMI breakdown donut
  chart MUST also expose numeric Principal vs Interest vs GST text rows;
  QR codes MUST display the underlying UPI ID text and copy button alongside).

### 4. Typography, Scaling & Motion
- Keep `allowFontScaling={true}` (do not disable globally!). Limit
  `maxFontSizeMultiplier` only where fixed chrome (e.g., tab bar icon badge)
  would literally overflow — never block readable scaling on card content,
  calculator outputs, or fine print.
- Test layouts at **1.3x** and **1.5x** Android font scale (zero truncated
  ₹ amounts, zero overlapping chips).
- Respect system reduced-motion preference (`useReducedMotion()` /
  `AccessibilityInfo.isReduceMotionEnabled()`) — disable bouncy/parallax
  animations and fall back to instant or gentle fades.

### 5. Forms, Errors & Focus
- Associate clear visible labels (not placeholder-only inputs) with every
  calculator field and search bar.
- Error messages appear inline adjacent to the input and announce cleanly via
  live region.
- Trap focus appropriately inside open modals/sheets; restore focus to the
  trigger control on dismiss.

## Practical Example: Accessible Orange Action Pill

```tsx
// Dark ink (#0A0B0C) on #FC6E20 gives high AA/AAA contrast (~7:1),
// whereas white text on #FC6E20 fails normal-text AA (~2.8:1).
<Pressable
  accessibilityRole="button"
  accessibilityLabel="Copy credit card bill UPI ID"
  android_ripple={{ color: 'rgba(10,11,12,0.14)' }}
  style={{ minHeight: 48, backgroundColor: '#FC6E20', justifyContent: 'center' }}
>
  <Text style={{ color: '#0A0B0C', fontWeight: '600' }}>Copy UPI ID</Text>
</Pressable>
```

## Verification Checks

1. Compute contrast ratios for every foreground/background pair in both light
   and dark theme token tables (target `>= 4.5:1` normal, `>= 3:1` large/UI).
2. Check every `Pressable` / icon button has `>= 48dp` hit area and an
   accessible label (zero unlabeled icon-only buttons).
3. Test with Android **TalkBack** enabled: verify heading navigation, reading
   order, chart/QR text alternatives, and state announcements.
4. Capture screenshots at **1.0x** and **1.5x** font scale to verify zero
   clipping or overlapping text.
5. Verify reduced-motion mode replaces non-essential motion cleanly.
