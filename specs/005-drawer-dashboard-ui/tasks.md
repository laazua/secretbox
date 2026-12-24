# Tasks: Drawer Dashboard UI

**Input**: Design documents from `/specs/005-drawer-dashboard-ui/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: Include focused Vitest/RTL UI regression updates.

## Phase 1: Setup

- [x] T001 Review current dashboard implementation in `src/app/App.tsx` and tests in `tests/vault-ui.test.tsx`
- [x] T002 Capture baseline automated checks (`pnpm lint`, `pnpm test`, `pnpm build`)

## Phase 2: Foundational

- [x] T003 Add drawer state (`spacesDrawerOpen`, `recordDrawerOpen`) and close/reset helpers in `src/app/App.tsx` (per `data-model.md`)

**Checkpoint**: Foundation ready

## Phase 3: User Story 1 - Clean Main Record View (Priority: P1) 🎯 MVP

**Goal**: Main page focuses on search+records; spaces/editor not flat in-page blocks.

**Independent Test**: Unlock vault; main page shows records/search and drawer triggers, not inline spaces/editor blocks.

- [x] T004 [US1] Refactor unlocked layout to record-focused main view with header triggers in `src/app/App.tsx`
- [x] T005 [US1] Implement Spaces drawer panel (overlay + close button) in `src/app/App.tsx`
- [x] T006 [US1] Implement Record drawer panel (overlay + close button) in `src/app/App.tsx`
- [x] T007 [P] [US1] Update UI test for main view + drawer open/close behavior in `tests/vault-ui.test.tsx`

## Phase 4: User Story 2 - Drawer Workflows (Priority: P2)

**Goal**: Existing space/record workflows work inside drawers.

**Independent Test**: Create/select space and create/edit record via drawers.

- [x] T008 [US2] Wire "新增记录" and "编辑" to open Record drawer (edit prefilled) in `src/app/App.tsx`
- [x] T009 [US2] Keep space/record actions working inside drawers (save/move/select/rename/delete) in `src/app/App.tsx`
- [x] T010 [P] [US2] Add UI test for edit opening record drawer with data in `tests/vault-ui.test.tsx`

## Phase 5: User Story 3 - Safe Dismiss and Preserved Security (Priority: P3)

**Goal**: Drawers close safely; lock/security behavior preserved.

**Independent Test**: Close drawers, lock/visibility lock clears sensitive state.

- [x] T011 [US3] Ensure lock/visibility clear paths close drawers and clear sensitive UI state in `src/app/App.tsx`
- [x] T012 [P] [US3] Adjust security/storage regression test selectors if needed in `tests/vault-security-storage.test.tsx`
- [x] T013 [US3] Run manual quickstart validation per `specs/005-drawer-dashboard-ui/quickstart.md`

## Phase 6: Polish

- [x] T014 [P] Run automated checks (`pnpm lint`, `pnpm test`, `pnpm build`, `cargo test --manifest-path src-tauri/Cargo.toml`)
- [x] T015 Rebuild Windows portable package with `pnpm tauri build --target x86_64-pc-windows-gnu --no-bundle` and update `dist-release/`

## Dependencies & Execution Order

- Phase 1 -> Phase 2 -> US1 -> US2 -> US3 -> Polish
- MVP = US1 (T001-T007)

## Notes

- Evidence (2026-12-24): `pnpm lint` PASS, `pnpm test` PASS (6 tests), `pnpm build` PASS. `pnpm tauri build --target x86_64-pc-windows-gnu --no-bundle` PASS. `dist-release/SecretBox-windows-x64-portable.zip` rebuilt.
- T013 PASS: user Windows GUI manual acceptance 2026-12-24 ("验收通过").

- No new deps/permissions/network.
- Do not persist sensitive data or drawer state across lock.
- Do not mark manual tasks complete without evidence.
