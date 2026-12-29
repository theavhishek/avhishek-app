---
name: visual-quality-audit
description: >-
  Conducts screenshot-based visual inspection and polish review of rendered
  Android screens (light/dark modes, typography, rupee glyph, spacing, alignment,
  safe areas, edge-to-edge bars, empty/error states, and font scaling). Use
  after UI implementation and before marking any UI phase complete.
---

# Visual Quality Audit (Screenshot-Based)

Visual code review alone misses clipped text, broken `₹` glyphs, status-bar
overlap, harsh dark-mode borders, and poor vertical rhythm. Every UI phase in
the Avhishek app requires actual rendered screenshots inspected critically.

## Activation Criteria

Activate this skill when:
- A new screen, component library element, modal, sheet, or visual polish pass
  is completed.
- Running the `VERIFY` step of the `PLAN → IMPLEMENT → TEST → REVIEW → FIX →
  VERIFY → CHECKPOINT` loop on any UI change.
- Checking light/dark parity, typography loading, or responsive phone sizes.

## Required Screenshot Matrix

Capture actual runtime PNG screenshots from an Android Emulator (local Windows
11 Pro AVD or cloud Expo Simulators if enabled) or physical Android device via
`adb exec-out screencap -p > <path>.png` across:
1. **Light mode** (`#FAFAFA` canvas), standard phone (`~390x844` / `1080x2400`).
2. **Dark mode** (`#0A0B0C` canvas), same screens.
3. **Small viewport / narrow width** (`360dp` width) to catch overflow/wrapping.
4. **Large font scale (`1.5x`)** to catch clipped labels or wrapped currency.
5. **Key dynamic states**: loaded data, loading skeleton, empty search, offline
   stale banner, error retry state, and open bottom sheet / modal.

*(If an emulator is unavailable in the current remote Linux VM because `/dev/kvm`
is absent, mark visual inspection explicitly as **PENDING — requires local
Windows 11 Pro AVD or physical device/paid Expo Simulators**. NEVER fabricate a
screenshot pass from static JSX inspection.)*

## Inspection Rubric (Score Every Item Pass / Fix)

1. **System Chrome & Edge-to-Edge**: Status bar icons readable in both light
   and dark modes; bottom tab bar / CTA respects gesture navigation pill and
   3-button nav insets with zero overlap.
2. **Keyboard Avoidance**: Opening keyboard on search or EMI calculator keeps
   focused input AND primary result/submit CTA visible without jumping jank.
3. **Typography & Rupee Glyph (`₹`)**: Custom fonts (`Bricolage Grotesque`,
   `Geist`, `Geist Mono`) visibly loaded (not fallback Roboto); `₹` aligns
   cleanly on the baseline; numeric columns use `tabular-nums` so digits do not
   jitter while dragging sliders or counting down deals.
4. **Hierarchy & Rhythm**: One obvious focal point per fold; consistent 4pt/8pt
   margins and gutters; clean vertical breathing room; no orphaned single-word
   wraps on headings or buttons.
5. **Brand Fidelity & Anti-Slop**: Matches `avhishek.in`'s calm editorial feel
   and `#FC6E20` orange accent; zero generic gradients, glow borders, nested
   card boxes, or web-layout leftovers.
6. **Card & List Alignment**: Bank logos crisp (no blurry upscaling or awkward
   crops in light/dark mode — check transparent dark logos on `#0A0B0C`!);
   right-aligned amounts line up neatly across rows.
7. **Truncation & Long Indian Names**: `Standard Chartered`, `Punjab National
   Bank`, `IDFC FIRST Bank`, and `₹10,00,000.00` render cleanly without ugly
   ellipses or overflowing badges.
8. **Contrast & Elevation**: Borders remain subtle in both themes; dark-mode
   surfaces step cleanly by luminance rather than invisible black-on-black or
   blinding `#FFFFFF` flashes.

## Practical Capture Commands (Android / ADB)

```bash
# Toggle dark mode on Android emulator/device:
adb shell cmd uimode night yes   # dark
adb shell cmd uimode night no    # light

# Change font scale for stress test (restore to 1.0 afterwards!):
adb shell settings put system font_scale 1.5
adb shell settings put system font_scale 1.0

# Capture lossless screenshot:
adb exec-out screencap -p > .planning/screenshots/screen-light.png
```

## Verification Checks

1. Every modified screen has reviewed PNGs stored under `.planning/screenshots/`
   (or attached as artifacts) — gitignored so repo stays lean.
2. Every visual defect is logged with severity, exact screen/state, screenshot
   name, and component file path.
3. Restore emulator/device `font_scale` to `1.0` and theme mode to default after
   testing.
4. Block phase completion until all Critical and Major visual defects are fixed
   and re-screenshotted.
