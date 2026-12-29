# Avhishek Mobile Design System Tokens (Verified Baseline)

Tokens extracted from `https://avhishek.in` and `assets/font.css` in
`theavhishek/abhishek-credit-cards` (read-only reference). Final native scale
refinements will happen once product requirements are approved.

## Brand Color Palette

| Token Role | Hex | Source / Notes |
| --- | --- | --- |
| **Brand Accent (Signal Orange)** | `#FC6E20` | Primary `avhishek.in` accent (`#fc6e20`). **Contrast caution**: white text on `#FC6E20` is ~2.8:1 (fails AA for normal text). Use `#0A0B0C` dark ink (~7.0:1) on `#FC6E20` fills, or verify a darker orange fill for white text! |
| **Light Canvas** | `#FAFAFA` | `<meta name="theme-color" media="(prefers-color-scheme: light)">` |
| **Dark Canvas** | `#0A0B0C` | `<meta name="theme-color" media="(prefers-color-scheme: dark)">` |
| **Semantic Amber** | `#F59E0B` | Offers / warnings / pending expiry |
| **Semantic Red** | `#EF4444` | Devaluations / fees / destructive |
| **Semantic Green** | `#22C55E` | Revaluations / waivers / savings |
| **Semantic Sky** | `#0EA5E9` | Info / UPI / launches |
| **Semantic Violet** | `#8B5CF6` | Occasional category tag accent only — **never** generic purple gradients |
| **Slate Reference** | `#475569` | Secondary neutral reference from site |

> Light/dark elevated surface, hairline border, muted text, and pressed-state
> ramps must be mathematically verified for WCAG 2.2 AA (`>= 4.5:1` body text,
> `>= 3.0:1` large text & UI icons) in Phase 1 design tokens setup.

## Typography

| Role | Font Family | Source Asset on `avhishek.in` | Mobile Rule |
| --- | --- | --- | --- |
| **Headings / Display** | `Bricolage Grotesque` (200–800) | `bricolage-grotesque-vf.woff2` + `bricolage-grotesque-rupee.woff2` (`U+20B9`) | Bundle static/variable TTF/OTF weights compatible with `expo-font` + verify `₹` (`U+20B9`) glyph renders cleanly! |
| **Body & UI** | `Geist` (100–900) | `geist-sans-vf-1.9.woff2` | Bundle only needed weights (400, 500, 600, 700) to keep APK/AAB lean |
| **Financial Data / Mono** | `Geist Mono` (100–900) | `geist-mono-vf-1.9.woff2` | Always apply `fontVariant: ['tabular-nums']` for aligned INR columns, caps, timers, APRs |

## Layout & Interaction Baselines (Enforced via `avhishek-mobile-design`)

- **Spacing scale**: 4pt grid (`4, 8, 12, 16, 20, 24, 32, 48`)
- **Radii**: `8` chips, `12` inputs/controls, `16` cards, `24` sheets, `9999` pills
- **Touch targets**: Minimum `48 x 48 dp` on Android (`hitSlop` if visual icon smaller)
- **Navigation**: Native bottom tabs (max 4–5), predictive back, edge-to-edge system bars
- **Anti-patterns banned**: WebView core screens, website cloning, generic AI gradients, nested card boxes, floating badge clutter
