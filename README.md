# Avhishek Mobile App

Native mobile companion for [avhishek.in](https://avhishek.in) (Android-first,
with future iOS support).

> **Status**: AI-assisted development environment prepared (`2026-12-29`).
> **Application development has NOT started yet** — awaiting product
> requirements.

## Planned Stack

- React Native + Expo (Continuous Native Generation) + TypeScript (`strict`)
- Android v1, architected for future iOS
- No WebView-based architecture; original mobile-first native UI

## Start Here (New Sessions & Developers)

1. Read [GEMINI.md](./GEMINI.md) (canonical project rules).
2. Read [.planning/STATE.md](./.planning/STATE.md),
   [.planning/ROADMAP.md](./.planning/ROADMAP.md), and
   [.planning/PROJECT.md](./.planning/PROJECT.md).
3. Run the pre-scaffold environment check:
   ```bash
   node .agents/scripts/verify-env.mjs
   ```
4. **On Windows 11 Pro** (first clone), regenerate OS-specific GSD hooks:
   ```powershell
   npx @opengsd/gsd-core@latest --antigravity --local
   ```
   and install the official CodeRabbit IDE extension
   (`coderabbit.coderabbit-vscode`) only if you approve cloud code reviews.

## Directory Overview

- `.agents/skills/` — GSD Core skills (`gsd-*`), 16 official Expo skills, 10
  custom Avhishek mobile skills, and `controlled-execution-loop`.
- `.agents/workflows/` — Controlled `PLAN → IMPLEMENT → TEST → REVIEW → FIX →
  VERIFY → CHECKPOINT` loop.
- `.agents/scripts/verify-env.mjs` — Pre-scaffold verification & secret check.
- `.planning/` — Single-source-of-truth project memory, research & roadmap.
- `.coderabbit.yaml` — Schema-validated CodeRabbit review configuration.
- `.github/workflows/ci.yml` — CI quality gates (pre-scaffold active; Expo
  gates auto-enable once `package.json` exists).
