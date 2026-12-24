# Tasks: Collapsible Dashboard UI

**Input**: Design documents from `/specs/004-collapsible-dashboard-ui/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: Include focused Vitest/RTL UI regression updates (constitution requires tests for behavior changes).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm baseline and touchpoints

- [x] T001 Review current dashboard layout and tests in `src/app/App.tsx` and `tests/vault-ui.test.tsx`
- [x] T002 Capture baseline automated checks (`pnpm lint`, `pnpm test`, `pnpm build`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared UI state/structure for collapsible blocks

- [x] T003 Add collapsible block state (`spacesOpen`, `editorOpen`) and reset-on-lock behavior in `src/app/App.tsx` (per `data-model.md` UI State)
- [x] T004 [P] Add/adjust small layout styles for collapsible sections in `src/styles/globals.css` (only if needed)

**Checkpoint**: Foundation ready

---

## Phase 3: User Story 1 - Focused Main Workspace (Priority: P1) 🎯 MVP

**Goal**: Dashboard is organized into clear blocks; Spaces and Record Editor can collapse/expand.

**Independent Test**: Unlock vault, collapse/expand Spaces and Record Editor, confirm record list remains usable.

### Implementation for User Story 1

- [x] T005 [US1] Refactor unlocked dashboard layout into clear blocks (header/search, spaces, editor, records) in `src/app/App.tsx`
- [x] T006 [US1] Implement Spaces block collapse/expand control and conditional body rendering in `src/app/App.tsx`
- [x] T007 [US1] Implement Record Editor block collapse/expand control and conditional body rendering in `src/app/App.tsx`
- [x] T008 [P] [US1] Add UI test for collapsing/expanding blocks while record list remains visible in `tests/vault-ui.test.tsx`

**Checkpoint**: US1 independently functional

---

## Phase 4: User Story 2 - Manage Records Without Clutter (Priority: P2)

**Goal**: Collapsed blocks do not block record/space workflows.

**Independent Test**: Collapse blocks, then edit a record (editor auto-opens) and use space actions after expanding.

### Implementation for User Story 2

- [x] T009 [US2] Auto-expand editor when `startEdit` is triggered in `src/app/App.tsx` (per `contracts/ui-contract.md`)
- [x] T010 [US2] Ensure collapsed Spaces/editor states do not break create/select/rename/delete space flows in `src/app/App.tsx`
- [x] T011 [P] [US2] Add UI test for edit action opening collapsed editor in `tests/vault-ui.test.tsx`

**Checkpoint**: US1+US2 functional

---

## Phase 5: User Story 3 - Preserved Security and Behavior (Priority: P3)

**Goal**: Redesign does not regress existing security/functional behavior.

**Independent Test**: Existing lock/copy/CRUD/space flows still pass.

### Implementation for User Story 3

- [x] T012 [US3] Verify lock/visibility-clear paths still reset sensitive UI state with new collapse state in `src/app/App.tsx`
- [x] T013 [P] [US3] Update security/storage regression test selectors if needed in `tests/vault-security-storage.test.tsx`
- [ ] T014 [US3] Run manual regression against `specs/004-collapsible-dashboard-ui/quickstart.md` and note results

**Checkpoint**: All stories functional

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T015 [P] Run automated checks (`pnpm lint`, `pnpm test`, `pnpm build`, `cargo test --manifest-path src-tauri/Cargo.toml`)
- [x] T016 Rebuild Windows portable package with `pnpm tauri build --target x86_64-pc-windows-gnu --no-bundle` and update `dist-release/`

---

## Dependencies & Execution Order

- **Phase 1**: No dependencies
- **Phase 2**: Depends on Phase 1; blocks US1-US3
- **US1**: Depends on Phase 2
- **US2**: Depends on US1
- **US3**: Depends on US1/US2
- **Polish**: Depends on US3

## Parallel Opportunities

- T004 can run in parallel with T003.
- T008 can run in parallel with T006/T007 once structure stabilizes.
- T011 and T013 can run in parallel.
- T015 can run after code changes complete.

## Implementation Strategy

### MVP First (US1)
1. Phase 1-2
2. US1 collapsible Spaces/Editor
3. Validate list remains usable

### Incremental Delivery
1. US1 collapsible layout
2. US2 edit-auto-expand and workflow safety
3. US3 regression/security confirmation
4. Rebuild portable package

## Notes

- Evidence (2026-12-24): `pnpm lint` PASS, `pnpm test` PASS (6 tests, incl. collapse/edit auto-expand), `pnpm build` PASS, `cargo test --manifest-path src-tauri/Cargo.toml` PASS. `pnpm tauri build --target x86_64-pc-windows-gnu --no-bundle` PASS; `dist-release/SecretBox-windows-x64-portable.zip` rebuilt.
- T004: no `src/styles/globals.css` change needed.
- T014 pending: manual Windows GUI regression (quickstart) needs user confirmation.

- Do not add deps/permissions/network.
- Do not persist sensitive data or collapse state across lock.
- Do not mark manual tasks complete without evidence.
