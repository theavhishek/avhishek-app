---
name: controlled-execution-loop
description: >-
  Runs a bounded, resumable PLAN → IMPLEMENT → TEST → REVIEW → FIX → VERIFY →
  CHECKPOINT development loop using native Antigravity tools and GSD Core, with
  a 3-retry cap, strict quality gates, quota respect, and session recovery. Use
  when executing multi-step mobile app phases or resuming interrupted work.
---

# Controlled Execution Loop

See the canonical workflow specification in
[controlled-execution-loop.md](../../workflows/controlled-execution-loop.md).

## Activation Criteria

Activate when:
- Executing a planned development phase or feature slice.
- Recovering after a session interruption, context limit, or failed check.
- Ensuring quality gates prevent premature phase completion.

## Quick Execution Checklist

1. **Read state**: `.planning/STATE.md`, `.planning/ROADMAP.md`, `git status`.
2. **PLAN**: Scope 1 phase/slice; verify product requirements exist first.
3. **IMPLEMENT**: Follow `avhishek-mobile-design`, `react-native-architecture`,
   and live docs via Context7 MCP.
4. **TEST**: Run all applicable gates (`tsc`, `eslint`, `prettier`, tests,
   calculator invariants, `expo-doctor`, build checks).
5. **REVIEW**: Apply relevant custom review skills; only invoke CodeRabbit if
   user-authorized.
6. **FIX**: Max **3 attempts** per failing check. Stop & log blocker if hit.
7. **VERIFY**: Re-run failed gates + visual screenshot check (or mark pending
   honestly if headless VM lacks emulator/KVM).
8. **CHECKPOINT**: Update `.planning/STATE.md`, `.planning/ROADMAP.md`, and
   make a scoped Git commit. Respect quotas — never loop unboundedly.

## Verification

Confirm `.planning/STATE.md` reflects exact test command results, known
blockers, retry counts, and next-session handover notes before ending a turn.
