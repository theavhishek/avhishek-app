# Controlled Persistent Execution Loop (Native Antigravity + GSD)

Replaces unofficial/stale third-party loop extensions (Ralph Loop) and archived
tools (Roo Code) with a bounded, resumable, quality-gated workflow built on
native Antigravity capabilities and GSD Core v1.26.0.

## Core Cycle

```text
PLAN → IMPLEMENT → TEST → REVIEW → FIX → VERIFY → CHECKPOINT
```

Execute one cohesive unit of work (phase or task slice) per cycle.

## Mandatory Entry Protocol (Every Session / Resumed Run)

1. Read `.planning/STATE.md`, `.planning/ROADMAP.md`, and `.planning/PROJECT.md`.
2. Inspect `git status` and `git log -n 5 --oneline`.
3. Identify the single active phase and next unfinished task.
4. Load only the relevant skills (Expo skills + Avhishek custom skills) and
   fetch current library docs via Context7 MCP before writing new library code.
5. Do **not** begin application implementation if product requirements in
   `.planning/PROJECT.md` are still marked `PENDING`.

## Step Definitions

1. **PLAN**
   - Break the task into small, independently verifiable slices (`gsd-plan-phase`).
   - Declare exact acceptance criteria and applicable quality gates upfront.
   - Confirm no existing `avhishek.in` files or unrelated work are modified.
2. **IMPLEMENT**
   - Write minimal, clean, strictly typed TypeScript following
     `react-native-architecture` and `avhishek-mobile-design`.
   - Keep pure financial logic isolated from React/UI.
   - Never hardcode secrets or use WebView-based core screens.
3. **TEST**
   - Run all applicable automated checks (`tsc`, `eslint`, `prettier --check`,
     unit/component/integration tests, calculator invariants, `expo-doctor`).
   - Record exact commands and outcomes (never fabricate passing results).
4. **REVIEW**
   - Audit diff against relevant custom skills: `mobile-ux-review`,
     `accessibility-review`, `mobile-performance-audit`, `mobile-security-review`,
     `financial-calculator-validation` (when math/fees touched),
     `website-content-sync` (when sync/API touched).
   - Run CodeRabbit IDE/CLI review **only if the user has authenticated and
     explicitly approved external review**.
5. **FIX**
   - Fix root causes of all Critical/Major findings and failing tests.
   - **Retry Limit**: Maximum **3 fix iterations** per failing check or blocker.
   - If a check still fails after 3 targeted attempts, **STOP** immediately.
     Record exact failure output, hypotheses tested, and blocker reason in
     `.planning/STATE.md` under `Known Issues / Blockers`, and ask the user.
6. **VERIFY**
   - Re-run all checks that previously failed plus smoke checks for regressions.
   - For UI changes: capture and inspect actual light/dark Android screenshots
     via `visual-quality-audit` (or explicitly mark `PENDING — emulator
     unavailable in headless VM` without claiming visual pass).
   - A phase **CANNOT** be marked complete if any applicable required gate fails.
7. **CHECKPOINT**
   - Update `.planning/STATE.md` (progress, completed/pending tasks, test
     results, known issues, exact handover note for the next session).
   - Update `.planning/ROADMAP.md` phase status when a phase truly completes.
   - Create a small, clean local Git checkpoint commit on the feature/dev branch
     (`git add <specific files>` — never `git add -A` blind with secrets!).
   - Never force-push, never reset unrelated changes, never deploy to production.

## Hard Stop Conditions

Stop the loop immediately and report to the user when ANY of these occurs:
- **All acceptance criteria pass** and the checkpoint commit is saved.
- **Retry cap reached** (3 consecutive failed fix attempts on the same gate).
- **Missing external prerequisite** (user decision, product requirement, API
  credential, signing keystore, paid EAS authorization, or hardware emulator).
- **Model quota / rate limit approached or hit** — checkpoint progress to
  `.planning/STATE.md` immediately; never attempt to bypass quotas or limits.
- **Security/privacy boundary** (request would commit secrets, weaken Android
  security, or upload private code without consent).
- **Scope creep** (fix requires modifying `theavhishek/abhishek-credit-cards`
  or unrelated files/configs outside this repo).

## Session Recovery Protocol

When resuming after an interruption, crash, or new conversation:
1. Read `.planning/STATE.md` → `Session Handover` section.
2. Run `git status`, `git branch`, and `git log -n 5 --oneline` to verify
   whether the last checkpoint commit succeeded or uncommitted partial edits exist.
3. Re-run the last phase's failing gate before making new edits.
4. Resume cleanly from the exact next step without restarting completed work.
