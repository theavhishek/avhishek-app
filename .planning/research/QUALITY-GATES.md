# Quality Gates Matrix

Enforces the rule: **no development phase may be marked complete when any
applicable required gate fails.**

## Legend

- **READY** — Configured and runnable before app scaffolding.
- **PENDING SCAFFOLD** — Depends on `package.json`, `app.json`, and Expo app source code.
- **PENDING RUNTIME** — Requires Android emulator/device (local Windows 11 Pro AVD, physical phone, or paid Expo Simulators).
- **PENDING AUTH/CONSENT** — Requires user sign-in or approval to send code to external service.

| Quality Gate | Tool / Method | Status | Pre-/Post-Scaffold Command |
| --- | --- | --- | --- |
| **GSD & skill integrity** | YAML frontmatter + JSON/YAML validation | READY | `node .agents/scripts/verify-env.mjs` |
| **Secret & credential hygiene** | `.gitignore` + pattern scan | READY | `node .agents/scripts/verify-env.mjs` (+ `gitleaks` in CodeRabbit/CI) |
| **Code review rules** | `.coderabbit.yaml` (`schema.v2.json`) | READY / PENDING AUTH | Local config ready; IDE/PR review requires user sign-in & consent |
| **CI workflow gate** | `.github/workflows/ci.yml` | READY | Runs pre-scaffold checks now; auto-activates Node/Expo checks once `package.json` exists |
| **TypeScript type checking** | `tsc --noEmit` (`strict`) | PENDING SCAFFOLD | `npm run typecheck` |
| **ESLint** | Expo ESLint flat config + boundary rules | PENDING SCAFFOLD | `npm run lint` |
| **Code formatting** | Prettier (`.prettierrc.json` ready!) | CONFIG READY / PENDING SCAFFOLD | `npm run format:check` |
| **Unit testing** | Jest / `node --test` | PENDING SCAFFOLD | `npm test` |
| **Component testing** | React Native Testing Library | PENDING SCAFFOLD | `npm run test:components` |
| **Integration testing** | Flow tests / Maestro or Detox | PENDING SCAFFOLD + RUNTIME | Add once core screens & navigation exist |
| **Financial calculator accuracy** | Pure-TS unit + invariant vectors vs `avhishek.in` | PENDING SCAFFOLD | `npm run test:calculators` (rules in `financial-calculator-validation`) |
| **Dependency compatibility** | `expo-doctor` + `npm audit --audit-level=high` | PENDING SCAFFOLD | `npx expo-doctor && npm audit --audit-level=high` |
| **Android build verification** | `expo export` + Gradle `assembleDebug` / `bundleRelease` | PENDING SCAFFOLD | `npx expo export --platform android` / `./gradlew assembleRelease` |
| **Accessibility** | Contrast math + TalkBack + `1.5x` font scale | PENDING SCAFFOLD + RUNTIME | Guided by `accessibility-review` skill |
| **Performance** | Bundle sourcemap + `gfxinfo` + TTID + list profiling | PENDING SCAFFOLD + RUNTIME | Guided by `mobile-performance-audit` skill |
| **Visual review** | Light/dark/360dp/`1.5x` PNG screenshots | PENDING SCAFFOLD + RUNTIME | Guided by `visual-quality-audit` skill (blocked on headless VM without `/dev/kvm`) |

## Phase Gate Enforcement

Every phase plan in `.planning/ROADMAP.md` must declare which gates apply.
At the end of the `VERIFY` step in `.agents/workflows/controlled-execution-loop.md`:
1. Execute every applicable gate command.
2. Paste exact exit status and summary into `.planning/STATE.md` (`Testing Results`).
3. If any required gate fails or cannot run without an approved exception, keep
   the phase status `IN_PROGRESS` or `BLOCKED` — never `COMPLETE`.
