# Tasks: Login UI Redesign

**Input**: Design documents from `/specs/006-login-ui-redesign/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: Included (plan + spec call for focused UI tests preserving security regressions).

## Phase 1: Setup

- [x] T001 Review current unlock/setup/loading screens in `src/app/App.tsx`, styles in `src/styles/globals.css`, and existing tests in `tests/vault-ui.test.tsx` and `tests/vault-security-storage.test.tsx`; confirm baseline behavior per `specs/006-login-ui-redesign/plan.md`
- [x] T002 Run baseline checks (`pnpm lint`, `pnpm test`, `pnpm build`) and record results for `specs/006-login-ui-redesign/plan.md` scope

## Phase 2: Foundational (blocking prerequisites)

- [x] T003 Add local layered decorative background styles (soft radial gradients, subtle shapes/vignette, scroll-safe full-height) in `src/styles/globals.css`; no remote assets/fonts per `specs/006-login-ui-redesign/research.md`
- [x] T004 Implement shared `AuthShell` presentational frame (layered background, inline SVG brand mark, glass card, title/guidance/children/footnote slots, centered scroll-safe layout) in `src/app/App.tsx` per `specs/006-login-ui-redesign/contracts/ui-contract.md`
- [x] T005 Render the pre-status loading screen with `AuthShell` in `src/app/App.tsx`, citing `specs/006-login-ui-redesign/data-model.md` `Auth Form State.status` (`null` → styled loading screen) and `AuthShell`

## Phase 3: User Story 1 - Welcoming Unlock Screen (Priority: P1) 🎯 MVP

**Goal**: Unlock screen shows a rich local background and refined card/form hierarchy, with unchanged unlock behavior.

**Independent Test**: Render locked vault state; verify background/card branding, guidance, labeled password input, primary action, footnote, wrong-password error, and successful unlock clearing the password field.

- [x] T006 [P] [US1] Add unlock-screen UI tests in `tests/login-ui.test.tsx` covering branded frame render, wrong-password error without echoing password, and successful unlock clearing `Auth Form State.master` and proceeding to dashboard per `specs/006-login-ui-redesign/data-model.md`
- [x] T007 [US1] Rebuild the unlock screen JSX inside `AuthShell` in `src/app/App.tsx` (product identity, title, guidance, labeled password input, focus styling, primary button, offline/auto-lock footnote); preserve `handleUnlock`, Enter submit, and `Auth Form State.busy` button-disabled/duplicate-submit rules from `specs/006-login-ui-redesign/data-model.md`

## Phase 4: User Story 2 - Consistent First-Run Setup Screen (Priority: P2)

**Goal**: First-run create-vault screen shares the same visual language and clearly communicates password rules and unrecoverable warning.

**Independent Test**: Render no-vault state; verify matching frame, both password fields, min-length rule, unrecoverable warning, invalid/mismatch error display, and successful create clearing both fields.

- [x] T008 [US2] Add setup-screen UI tests in `tests/login-ui.test.tsx` covering matching frame/branding, both labeled password inputs, min-length rule, unrecoverable warning, mismatch error without echo, and successful create clearing `Auth Form State.master` and `Auth Form State.confirm` per `specs/006-login-ui-redesign/data-model.md`
- [x] T009 [US2] Rebuild the first-run setup screen JSX inside `AuthShell` in `src/app/App.tsx` with matching hierarchy, labeled `主密码（至少 10 位）` / `确认主密码` password inputs, emphasized unrecoverable warning, primary action, and security footnote; preserve `handleCreateVault` validation and `AuthScreenVariant` create semantics per `specs/006-login-ui-redesign/data-model.md`

## Phase 5: User Story 3 - Polished States and Preserved Security (Priority: P3)

**Goal**: Login screens stay accessible, responsive, and secure across states; existing dashboard/security behavior untouched.

**Independent Test**: Verify feedback roles/wrapping, loading state, keyboard focus visibility, narrow/short window scrolling, and existing test suites passing.

- [x] T010 [US3] Refine feedback and accessibility in `src/app/App.tsx`: error block `role="alert"`, notice `aria-live="polite"` with wrapping, labels associated to inputs, visible focus rings, and consistent disabled/busy styling citing `Auth Form State.error`, `Auth Form State.notice`, and `Feedback region` in `specs/006-login-ui-redesign/data-model.md`
- [x] T011 [P] [US3] Add tests in `tests/login-ui.test.tsx` for loading-state frame, error/notice accessibility roles, and no-password-in-DOM-attribute/no-storage checks on login flows per `specs/006-login-ui-redesign/contracts/ui-contract.md`
- [x] T012 [P] [US3] Verify/adjust scroll-safe responsive layout and keyboard focus order in `src/app/App.tsx` and `src/styles/globals.css` to satisfy narrow (~360px) and short (~480px) viewport rules in `specs/006-login-ui-redesign/contracts/ui-contract.md`
- [x] T013 [US3] Run manual Windows GUI validation per `specs/006-login-ui-redesign/quickstart.md` and record evidence (do not mark complete without user-confirmed results)

## Phase 6: Polish & Cross-Cutting

- [x] T014 [P] Run automated checks (`pnpm lint`, `pnpm test`, `pnpm build`, `cargo test --manifest-path src-tauri/Cargo.toml`) and fix any failures in `src/app/App.tsx`, `src/styles/globals.css`, or `tests/login-ui.test.tsx`
- [x] T015 [P] Confirm existing dashboard/security tests in `tests/vault-ui.test.tsx` and `tests/vault-security-storage.test.tsx` still pass unchanged
- [x] T016 Rebuild Windows portable package with `pnpm tauri build --target x86_64-pc-windows-gnu --no-bundle` and update `dist-release/SecretBox-windows-x64-portable.zip` and `dist-release/SHA256SUMS.txt`

## Dependencies & Execution Order

- Phase 1 → Phase 2 (T003–T005) → US1 (T006–T007) → US2 (T008–T009) → US3 (T010–T013) → Polish (T014–T016)
- T003, T006, T011, T012, T014, T015 are parallelizable across different files or independent checks.
- US2 and US3 share `src/app/App.tsx` with US1 and must edit sequentially.

## Parallel Execution Examples

- US1: `T006` test writing (`tests/login-ui.test.tsx`) can proceed alongside `T003` styling work (`src/styles/globals.css`) once `AuthShell` prop contract is agreed.
- US3: `T011` tests and `T012` responsive verification can run in parallel.
- Polish: `T014` automated checks and `T015` existing-test audit can run together.

## Implementation Strategy

MVP first: complete Setup + Foundational + US1 (T001–T007) to deliver the redesigned unlock screen and verify it independently. Then deliver US2 setup screen consistency, then US3 accessibility/states and regression checks, followed by manual validation and portable-package rebuild. No new dependencies, permissions, or network behavior at any step.

## Notes / Evidence (2026-12-24)

- Implemented in `src/app/App.tsx` + `src/styles/globals.css`; tests in `tests/login-ui.test.tsx` (7 tests).
- Automated: `pnpm lint` PASS; `pnpm test` PASS (4 files, 13 tests); `pnpm build` PASS; `cargo test --manifest-path src-tauri/Cargo.toml` PASS (6 passed).
- `pnpm tauri build --target x86_64-pc-windows-gnu --no-bundle` PASS; `dist-release/SecretBox-windows-x64-portable.zip` rebuilt at 15:18 with updated `SHA256SUMS.txt`.
- T013 PASS: user manual Windows GUI acceptance confirmed 2026-12-24 ("已人工验收").
