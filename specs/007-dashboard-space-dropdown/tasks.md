# Tasks: Dashboard Space Dropdown & UI Polish

**Input**: Design documents from `/specs/007-dashboard-space-dropdown/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: Included (dropdown switching, management drawer, lock reset, and existing regression coverage).

## Phase 1: Setup

- [x] T001 Review current unlocked dashboard, space drawer, record list, and handlers in `src/app/App.tsx`, styles in `src/styles/globals.css`, and existing tests in `tests/vault-ui.test.tsx`, `tests/login-ui.test.tsx`, `tests/vault-security-storage.test.tsx` per `specs/007-dashboard-space-dropdown/plan.md`
- [x] T002 Run baseline checks (`pnpm lint`, `pnpm test`, `pnpm build`) and record results for `specs/007-dashboard-space-dropdown/plan.md`

## Phase 2: Foundational

- [x] T003 Add local dashboard background and surface utility styles (`.dash-bg` soft layered gradients, panel/button/input helpers consistent with the login aesthetic) in `src/styles/globals.css` per `specs/007-dashboard-space-dropdown/contracts/ui-contract.md`
- [x] T004 Refactor unlocked dashboard container/header/search layout shell in `src/app/App.tsx` to host brand header, space dropdown, management/new-record/lock actions, and refined search while keeping existing state and handlers (`Transient Dashboard State.spaces`, `selectedSpaceId`, `records`, `query` in `specs/007-dashboard-space-dropdown/data-model.md`)

## Phase 3: User Story 1 - Quick Space Switching via Dropdown (Priority: P1) 🎯 MVP

**Goal**: Main-page dropdown selects active space; spaces drawer no longer selects spaces.

**Independent Test**: Render unlocked dashboard with multiple spaces; confirm dropdown lists all spaces with counts, switching updates active space and reloads records/resets search, and drawer contains no selection controls.

- [x] T005 [US1] Add dropdown behavior tests in `tests/dashboard-space-dropdown.test.tsx` covering option rendering with counts, active selection, switching spaces triggers `list_password_records` for the chosen space id and resets query, and spaces drawer has no space selection controls, citing `Space.id`, `Space.name`, `Space.recordCount`, `Transient Dashboard State.selectedSpaceId`, `Transient Dashboard State.query`, and `Dropdown Interaction States` in `specs/007-dashboard-space-dropdown/data-model.md`
- [x] T006 [US1] Implement the styled native space `<select>` dropdown in `src/app/App.tsx` header wired to `handleSelectSpace` with options labeled name+count, current-space display, and empty-space fallback, citing `Space.id`, `Space.name`, `Space.recordCount`, `selectedSpaceId`, and `Dropdown Interaction States` in `specs/007-dashboard-space-dropdown/data-model.md`
- [x] T007 [US1] Remove space selection list/buttons from the spaces drawer in `src/app/App.tsx` and switch rename/delete handlers to accept an explicit space id parameter (`handleRenameSpace(spaceId)`, `handleDeleteSpace(spaceId)`) so drawer no longer acts as a selector, citing `Space.id` and `Space.name` in `specs/007-dashboard-space-dropdown/data-model.md`

## Phase 4: User Story 2 - Cohesive, Refined Dashboard Experience (Priority: P2)

**Goal**: Dashboard visually matches the upgraded login experience with refined hierarchy and responsive layout.

**Independent Test**: Unlock vault and verify refined header/search/record cards/empty state and working core actions, including narrow/short window usability.

- [x] T008 [P] [US2] Add UI tests in `tests/dashboard-space-dropdown.test.tsx` for empty-state `新增记录` action opening record drawer, record card displaying title/username/password mask/reveal/copy/edit/delete controls, and error/notice feedback rendering per `specs/007-dashboard-space-dropdown/contracts/ui-contract.md`
- [x] T009 [US2] Apply dashboard visual polish in `src/app/App.tsx`: refined glass header with brand/status, polished search bar with icon, styled record cards with clearer metadata/tag/action hierarchy, and polished empty state with direct `新增记录` action per `specs/007-dashboard-space-dropdown/contracts/ui-contract.md`
- [x] T010 [US2] Adjust responsive wrapping/scroll behavior for header, dropdown, search, and record cards in `src/app/App.tsx` and `src/styles/globals.css` for desktop and narrow (~360px) windows per `specs/007-dashboard-space-dropdown/contracts/ui-contract.md`

## Phase 5: User Story 3 - Space Management and Security Preserved (Priority: P3)

**Goal**: Space management drawer remains functional and all existing security/record behaviors are unchanged.

**Independent Test**: Create/rename/delete spaces from management drawer with dropdown refresh and fallback selection; lock clears sensitive UI/dropdown; existing security tests pass.

- [x] T011 [US3] Add space management and lock-reset tests in `tests/dashboard-space-dropdown.test.tsx` covering create space, rename space by row id, delete space with confirmation and fallback selection when active is deleted, and lock resetting dropdown/drawers, citing `Space.id`, `Space.name`, `Space.isDefault`, `Transient Dashboard State.spaces`, `selectedSpaceId`, and `spacesDrawerOpen` in `specs/007-dashboard-space-dropdown/data-model.md`
- [x] T012 [US3] Implement management drawer create input plus per-space rows with `重命名`/`删除` actions in `src/app/App.tsx`, preserving trimmed non-empty name checks, delete confirmations, and backend-enforced rules, citing `Space.id`, `Space.name`, `Space.isDefault`, and `Space Management Drawer` in `specs/007-dashboard-space-dropdown/data-model.md`
- [x] T013 [US3] Verify/repair `clearSensitiveUi` and lock/visibility paths in `src/app/App.tsx` so `spaces`, `selectedSpaceId`, `spacesDrawerOpen` reset and dropdown/drawers close on lock, citing `Transient Dashboard State.spaces`, `selectedSpaceId`, `spacesDrawerOpen`, and `Dropdown Interaction States.Locked` in `specs/007-dashboard-space-dropdown/data-model.md`
- [x] T014 [US3] Update existing tests in `tests/vault-ui.test.tsx` for the `管理空间` drawer trigger and main-page space dropdown while keeping reveal/copy/lock/drawer tests passing per `specs/007-dashboard-space-dropdown/contracts/ui-contract.md`
- [x] T015 [US3] Run manual Windows GUI validation per `specs/007-dashboard-space-dropdown/quickstart.md` and record user-confirmed evidence (do not mark complete without it)

## Phase 6: Polish & Cross-Cutting

- [x] T016 [P] Run automated checks (`pnpm lint`, `pnpm test`, `pnpm build`, `cargo test --manifest-path src-tauri/Cargo.toml`) and fix failures in `src/app/App.tsx`, `src/styles/globals.css`, `tests/dashboard-space-dropdown.test.tsx`, or `tests/vault-ui.test.tsx`
- [x] T017 [P] Confirm existing login and security regression suites (`tests/login-ui.test.tsx`, `tests/vault-security-storage.test.tsx`) still pass unchanged
- [x] T018 Rebuild Windows portable package with `pnpm tauri build --target x86_64-pc-windows-gnu --no-bundle` and update `dist-release/SecretBox-windows-x64-portable.zip` and `dist-release/SHA256SUMS.txt`

## Dependencies & Execution Order

- Phase 1 → Phase 2 (T003–T004) → US1 (T005–T007) → US2 (T008–T010) → US3 (T011–T015) → Polish (T016–T018)
- T005, T008, T016, T017 are parallelizable across files/independent checks.
- Tasks editing `src/app/App.tsx` (T004, T006, T007, T009, T010, T012, T013, T014) must run sequentially.

## Parallel Execution Examples

- US2: `T008` test writing (`tests/dashboard-space-dropdown.test.tsx`) can proceed alongside `T003`/`T009` style work (`src/styles/globals.css`, `src/app/App.tsx`).
- Polish: `T016` automated checks and `T017` existing-suite audit can run together.

## Implementation Strategy

MVP first: Setup + Foundational + US1 (T001–T007) delivers main-page dropdown switching and removes drawer selection. Then US2 polish and US3 management/security regression, followed by manual validation and portable package rebuild. No new dependencies, permissions, IPC commands, or network behavior at any step.

## Notes / Evidence (2026-12-24)

- Implemented in `src/app/App.tsx` + `src/styles/globals.css`; tests in `tests/dashboard-space-dropdown.test.tsx` (6 tests) and updated `tests/vault-ui.test.tsx`.
- Automated: `pnpm lint` PASS; `pnpm test` PASS (5 files, 19 tests); `pnpm build` PASS; `cargo test --manifest-path src-tauri/Cargo.toml` PASS (6 passed).
- `pnpm tauri build --target x86_64-pc-windows-gnu --no-bundle` PASS; `dist-release/SecretBox-windows-x64-portable.zip` rebuilt with updated `SHA256SUMS.txt`.
- T015 PASS: user manual Windows GUI validation confirmed 2026-12-24 ("已经人工验证").
