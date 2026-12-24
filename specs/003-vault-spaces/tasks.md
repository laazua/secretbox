# Tasks: Vault Spaces

**Input**: Design documents from `/specs/003-vault-spaces/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: Required by constitution (security/data-migration behavior). Include focused Rust tests and frontend regression updates.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm scope and baseline

- [x] T001 Review existing record/vault implementation and contracts in `src-tauri/src/db/migrations.rs`, `src-tauri/src/services/record_service.rs`, `src/app/App.tsx`, and `specs/003-vault-spaces/contracts/tauri-commands.md`
- [x] T002 Capture baseline automated checks (`cargo test --manifest-path src-tauri/Cargo.toml`, `pnpm test`, `pnpm lint`) before changes

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema/model/command foundation required by all stories

**⚠️ CRITICAL**: No user story work should begin until this phase is complete

- [x] T003 Add `spaces` table and `entries.space_id` migration/default-space backfill in `src-tauri/src/db/migrations.rs` (per `data-model.md` Space.id/Space.encrypted_name/Space.name_nonce/Space.is_default, PasswordRecord.space_id)
- [x] T004 [P] Add Space DTO/model and record `space_id` field in `src-tauri/src/models/space.rs`, `src-tauri/src/models/record.rs`, and `src-tauri/src/models/mod.rs` (per `data-model.md` Space.*, PasswordRecord.space_id)
- [x] T005 [P] Add frontend Space types and `spaceId` record fields in `src/types/vault.ts` and `src/lib/tauri.ts` (contract: `specs/003-vault-spaces/contracts/tauri-commands.md`)
- [x] T006 Implement space repository CRUD/count helpers in `src-tauri/src/db/repository.rs` (per `data-model.md` Space.id/Space.is_default/Space.created_at/Space.updated_at)
- [x] T007 Implement space service (create/list default, encrypt/decrypt name with AAD, name validation 1..100 trim+case-insensitive uniqueness) in `src-tauri/src/services/space_service.rs` and `src-tauri/src/services/mod.rs` (per `data-model.md` Space.name_nonce/Space.encrypted_name)
- [x] T008 Register new space command module wiring in `src-tauri/src/commands/spaces.rs`, `src-tauri/src/commands/mod.rs`, and `src-tauri/src/lib.rs`

**Checkpoint**: DB/model/service foundation ready

---

## Phase 3: User Story 1 - Organize Records by Space (Priority: P1) 🎯 MVP

**Goal**: Users can create/select spaces and see/create records only within the selected space.

**Independent Test**: Create two spaces, add records to each, switch spaces; each space shows only its own records. Existing records appear in default space after migration.

### Tests for User Story 1

- [x] T009 [P] [US1] Add Rust migration/service tests for default space creation and existing-record backfill in `src-tauri/tests/space_migration_tests.rs` (covers `data-model.md` PasswordRecord.space_id migration)
- [x] T010 [P] [US1] Add Rust tests for space-scoped record create/list isolation in `src-tauri/tests/space_record_tests.rs`

### Implementation for User Story 1

- [x] T011 [US1] Implement `list_spaces` and `create_space` commands in `src-tauri/src/commands/spaces.rs` using `src-tauri/src/services/space_service.rs`
- [x] T012 [US1] Update record service/commands to require and filter by `spaceId` for list/create in `src-tauri/src/services/record_service.rs` and `src-tauri/src/commands/records.rs` (per `data-model.md` PasswordRecord.space_id)
- [x] T013 [US1] Add space list/create/select UI and selected-space state in `src/app/App.tsx`
- [x] T014 [US1] Wire frontend create/list flows to selected space in `src/app/App.tsx` and `src/lib/tauri.ts` (contract: list/create record with spaceId)

**Checkpoint**: US1 independently functional (MVP)

---

## Phase 4: User Story 2 - Manage Spaces (Priority: P2)

**Goal**: Users can rename spaces and move records between spaces.

**Independent Test**: Rename a space and move a record; record appears only in destination space.

### Tests for User Story 2

- [x] T015 [P] [US2] Add Rust tests for rename and move-record behavior in `src-tauri/tests/space_record_tests.rs`

### Implementation for User Story 2

- [x] T016 [US2] Implement `rename_space` command/service/repo path in `src-tauri/src/commands/spaces.rs`, `src-tauri/src/services/space_service.rs`, and `src-tauri/src/db/repository.rs` (per `data-model.md` Space.encrypted_name/Space.name_nonce/Space.updated_at)
- [x] T017 [US2] Update record update flow to allow space move (`spaceId`) in `src-tauri/src/services/record_service.rs` and `src-tauri/src/commands/records.rs` (per `data-model.md` PasswordRecord.space_id)
- [x] T018 [US2] Add rename-space and move-record controls in `src/app/App.tsx`

**Checkpoint**: US1+US2 functional

---

## Phase 5: User Story 3 - Safe Space Removal (Priority: P3)

**Goal**: Users can delete empty spaces safely; non-empty deletion is blocked.

**Independent Test**: Delete empty space succeeds; deleting non-empty space is blocked with clear message and no data loss.

### Tests for User Story 3

- [x] T019 [P] [US3] Add Rust tests for delete-empty, block-non-empty, and last-space protection in `src-tauri/tests/space_migration_tests.rs`

### Implementation for User Story 3

- [x] T020 [US3] Implement `delete_space` with non-empty/last-space guards in `src-tauri/src/services/space_service.rs`, `src-tauri/src/db/repository.rs`, and `src-tauri/src/commands/spaces.rs` (per `data-model.md` Space.id/Space.is_default)
- [x] T021 [US3] Add delete-space UI with confirmation and error handling in `src/app/App.tsx`
- [x] T022 [US3] Ensure selected-space fallback after deletion in `src/app/App.tsx`

**Checkpoint**: All user stories functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Regression, docs, and delivery

- [x] T023 [P] Update frontend tests for space-aware flows in `tests/vault-ui.test.tsx` and `tests/vault-security-storage.test.tsx`
- [x] T024 [P] Update quickstart/notes if command names differ in `specs/003-vault-spaces/quickstart.md`
- [x] T025 Run automated checks (`cargo test --manifest-path src-tauri/Cargo.toml`, `pnpm lint`, `pnpm test`, `pnpm build`)
- [x] T026 Run manual quickstart validation from `specs/003-vault-spaces/quickstart.md` and record results
- [x] T027 Rebuild Windows portable package and update `dist-release/`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1**: No dependencies
- **Phase 2**: Depends on Phase 1; blocks all user stories
- **US1 (Phase 3)**: Depends on Phase 2
- **US2 (Phase 4)**: Depends on US1 (shared record/space flows)
- **US3 (Phase 5)**: Depends on US1 (space selection/listing)
- **Polish**: Depends on completed stories

### User Story Dependencies

- **US1**: MVP, no story dependency
- **US2**: Builds on US1 record/space model
- **US3**: Builds on US1 space management UI/service

### Parallel Opportunities

- T004 and T005 can run in parallel.
- T009 and T010 can run in parallel.
- T023 and T024 can run in parallel.

## Parallel Example: User Story 1

```text
T009 [US1] migration/backfill tests in src-tauri/tests/space_migration_tests.rs
T010 [US1] space-scoped record tests in src-tauri/tests/space_record_tests.rs
```

## Implementation Strategy

### MVP First (US1)
1. Complete Phase 1-2
2. Complete US1
3. Validate space create/select + scoped records + migration

### Incremental Delivery
1. US1 scoped spaces
2. US2 rename/move
3. US3 safe deletion
4. Polish/regression/rebuild

## Notes

- Evidence (2026-12-24): `cargo test --manifest-path src-tauri/Cargo.toml` PASS (22 tests incl. space migration/record scoping). `pnpm lint/test/build` PASS. `cargo build --manifest-path src-tauri/Cargo.toml --target x86_64-pc-windows-gnu --release` PASS. `dist-release/SecretBox-windows-x64-portable.zip` rebuilt.
- T026 手工验收：用户确认通过（2026-12-24）。

- Keep all existing security invariants (encryption, lock, clipboard, no network).
- Migration must be transactional/idempotent.
- Do not mark tasks complete without evidence.
