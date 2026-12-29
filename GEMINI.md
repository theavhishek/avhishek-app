# Avhishek Mobile App — Agent Rules (`GEMINI.md`)

Always-on project instructions for Antigravity sessions working on
`theavhishek/avhishek-app` (`https://avhishek.in` mobile companion).

## 1. Current Project Phase — v1 App Implemented

**Phases 1–9 are implemented on `feat/avhishek-mobile-app`** (Expo SDK 58 +
React Native `0.88.2` + TypeScript `strict` + Expo Router).
Keep changes scoped to verified checkpoints; never push to public GitHub,
modify `theavhishek/abhishek-credit-cards`, publish to Google Play, or incur
paid cloud costs without explicit user approval.

## 2. Session Startup Protocol (Read Before Acting)

Every new or resumed session MUST inspect:
1. `.planning/STATE.md` — current progress, blockers, test results, handover.
2. `.planning/ROADMAP.md` — active phase and exit gates.
3. `.planning/PROJECT.md` — approved requirements and scope boundaries.
4. `git status` and `git log -n 5 --oneline`.

Do not create duplicate status/memory files outside `.planning/`.

## 3. Non-Negotiable Architecture & Product Rules

- **Stack**: React Native + Expo (CNG / `prebuild`) + TypeScript (`strict`).
- **Platform priority**: Android first, cleanly abstracted for future iOS.
- **No WebView architecture**: Never embed `avhishek.in` pages, calculators, or
  directories in WebView / Expo DOM components as core UI.
- **No website cloning**: Design original, mobile-first, native Android
  interactions (Material 3 ripple, predictive back, edge-to-edge, one-handed
  thumb reach, light `#FAFAFA` and dark `#0A0B0C` modes).
- **Editorial brand identity**: Follow `avhishek-mobile-design` (`#FC6E20`
  accent with AA-verified ink contrast, `Bricolage Grotesque` / `Geist` /
  `Geist Mono` with `₹` glyph and `tabular-nums`).
- **Pure domain math**: Financial calculation logic must have zero React/RN
  imports and pass paise-rounding, GST, and invariant checks.
- **Website repo protection**: Never modify `theavhishek/abhishek-credit-cards`
  (`avhishek.in`) during mobile tasks without explicit approval.

## 4. Up-to-Date Documentation Rule (Context7)

Always query **Context7 MCP** (`resolve-library-id` → `query-docs`) before
writing code or config involving React Native, Expo, Expo Router, TypeScript,
Android APIs, navigation libraries, Firebase, or third-party dependencies.
Never invent APIs or fall back to deprecated patterns (`AsyncStorage`,
`expo-av`, legacy `@react-navigation/*` imports) when current docs exist.

## 5. Controlled Execution & Quality Gates

Follow `.agents/workflows/controlled-execution-loop.md`:
`PLAN → IMPLEMENT → TEST → REVIEW → FIX → VERIFY → CHECKPOINT`

- Max **3 fix retries** per failing check; stop and log blocker in
  `.planning/STATE.md` if unresolved.
- Never mark a phase complete while any applicable required gate fails.
- Update `.planning/STATE.md` after every completed phase and session stop.
- Never bypass model quotas, rate limits, or permission checks.
- Respect `.planning/research/QUALITY-GATES.md` for pre-/post-scaffold checks.

## 6. Security, Privacy & Git Safety

- `theavhishek/avhishek-app` is a **public repository** — treat every commit as
  world-readable. Never commit `.env*` secrets, API keys, keystores (`*.jks`,
  `*.keystore`), `google-services.json` private credentials, or tokens.
- Never collect or store PAN, CVV, expiry, OTP, banking passwords, or UPI PINs.
- Never upload private code to third-party review services (e.g., CodeRabbit)
  without explicit user approval.
- Never force-push, delete existing work, reset unrelated changes, or deploy
  to production.
- Keep commits small, scoped, and tied to verified checkpoints on feature/dev
  branches.

## 7. Key Skill Routing

Activate the matching skills in `.agents/skills/` before editing:
- UI / Brand / Styling → `avhishek-mobile-design`, `expo-native-ui`, `expo-design-system`, `expo-ui`
- Routing / Structure → `react-native-architecture`, `expo-project-structure`, `expo-router`
- Animations / Gestures → `expo-animation`
- Data / Sync / API → `website-content-sync`, `expo-data-fetching`
- Calculators / Fees → `financial-calculator-validation`
- Performance → `mobile-performance-audit`
- Accessibility → `accessibility-review`
- Security / Privacy → `mobile-security-review`
- Visual Verification → `visual-quality-audit`
- Builds / Release → `expo-dev-client`, `expo-upgrade`, `android-release-readiness`, `eas-app-stores`
- Execution Loop → `controlled-execution-loop`
