---
name: mobile-performance-audit
description: >-
  Audits runtime performance, frame rate (60/120fps), memory footprint, list
  virtualization, JS/UI thread responsiveness, image optimization, cold start
  time, and Android bundle size for the Avhishek React Native + Expo app. Use
  when optimizing screens, lists, animations, startup, or before releasing a
  feature or build.
---

# Mobile Performance Audit

Ensures the Avhishek app feels instant and fluid on mid-range Indian Android
devices (e.g., 4–6 GB RAM, Snapdragon 6xx/7xx / Dimensity chips, 90/120Hz
displays) — not just flagship emulators.

## Activation Criteria

Activate this skill when:
- Building or reviewing long scrollable lists (50+ credit cards, 229+ movie
  offers, update archives, transaction charge tables).
- Adding animations, gestures, charts, QR rendering, or search filtering.
- Diagnosing jank, dropped frames, slow cold start, high memory, or large APK/AAB
  size.
- Completing a milestone before release verification.

## Audit Checklist & Standards

### 1. List Virtualization & Rendering
- Use `FlashList` (Shopify) or properly tuned `FlatList` — NEVER `.map()` inside
  a `ScrollView` for unbounded or >20-item datasets (cards, movie offers,
  updates, schedules).
- Provide stable string `keyExtractor`, memoized item components where
  profiling shows re-render churn, and avoid inline anonymous objects/styles
  inside hot row renders.
- Precompute derived display strings (formatted `₹` values, expiry badges,
  normalized search tokens) outside `renderItem`.

### 2. Animations & UI Thread Discipline
- Run animations strictly on the native UI thread via Reanimated worklets
  (`transform`, `opacity` — avoid animating `width`, `height`, `padding`,
  `margin`, `borderRadius`, or `shadowRadius` per frame).
- Avoid heavy real-time blur/elevation stacks on scrolling Android lists (costly
  GPU overdraw on budget GPUs).
- Keep calculator slider drags responsive by decoupling immediate UI label
  updates from expensive amortization schedule regeneration (throttle or compute
  full schedule on commit / `useDeferredValue`).

### 3. Startup & Bundle Size
- Confirm **Hermes** bytecode engine is enabled (Expo default) and keep
  production tests on **release** builds (never judge speed from debug dev
  mode with Metro attached).
- Avoid barrel-importing giant icon packs or date libraries (`import { format }
  from 'date-fns'` or native lightweight helpers instead of `moment`).
- Defer non-critical work (analytics, background content sync checks, prefetching
  secondary tabs) until after first meaningful paint (`InteractionManager` /
  post-mount idle).
- Subset/bundle only the required font weights (`Bricolage Grotesque`, `Geist`,
  `Geist Mono`, plus rupee glyph `U+20B9` if subsetted).

### 4. Images & Caching
- Use `expo-image` with explicit dimensions, disk+memory caching, `contentFit`,
  and appropriately sized card thumbnails/bank logos (avoid loading full-res
  OG hero images inside 48dp list avatars).
- Prefer crisp vector SVGs/icons (`react-native-svg` or symbol icons) for bank
  badges and UI icons.

### 5. Search & Local Filtering
- Debounce live search inputs (`120–180ms`) or compute against pre-indexed
  normalized strings so typing stays at 60fps across 50+ cards and 229+ movie
  offers.
- Dispose listeners, timers (daily deal countdown intervals), and AbortControllers
  cleanly on unmount/background (`AppState` pause timers when backgrounded!).

### 6. Memory & Leaks
- Verify countdown timers (CRED Deal of the Day, slice Spark) pause when the
  screen blurs or app backgrounds.
- Watch for retained closures in global stores or uncleaned `BackHandler` /
  `Linking` listeners.

## Practical Example: Release-Safe Deal Countdown

```ts
// Avoid running 1s React state updates across the whole screen tree.
// Isolate the ticker into a tiny leaf component and pause on AppState != 'active'.
```

## Verification Checks

1. Inspect `npx expo export --platform android --dump-sourcemap` (or source-map
   explorer) to catch unexpectedly large JS dependencies.
2. Profile scrolling through the largest list (229+ movie offers / 53+ cards)
   on a release build or Android Performance Monitor / `adb shell dumpsys gfxinfo
   <package>` checking for janky frames (`>16.6ms` at 60Hz, `>8.3ms` at 120Hz).
3. Check cold-start TTID (`adb shell am start -W <package>/<activity>`) on
   device/emulator where available.
4. Check RAM / heap growth after navigating through 5+ tabs and opening/closing
   card details 10 times.
5. Confirm zero `.map()` lists over dynamic datasets inside `ScrollView`.
