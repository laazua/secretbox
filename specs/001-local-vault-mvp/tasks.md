# Tasks: SecretBox Local Vault MVP

**Input**: Design documents from `/specs/001-local-vault-mvp/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: Security/acceptance tests are REQUIRED by constitution (`.specify/memory/constitution.md` Principle V) and plan; include them where they prove required behavior.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Status Snapshot (2026-12-23)

> 复选框语义保持不变：`[x]` 仅表示“已验收通过（有证据）”。“已实现但未验收”不勾选。

- **已验收通过（有证据）**：T001–T057 全部勾选（见下方逐条证据）。
- **逐条证据（本轮补齐）**：
  - T001/T002/T003/T005/T006/T016/T017/T018/T019：对应脚手架/配置/模块入口文件存在且被构建使用（`package.json`、`src-tauri/Cargo.toml`、`vite.config.ts`、`tsconfig.json`、`tailwind.config.ts`、`src-tauri/tauri.conf.json`、`src-tauri/capabilities/default.json`、`src-tauri/src/lib.rs`、`src/lib/tauri.ts`、`src/types/vault.ts`、`src/app/App.tsx`）；`pnpm build` PASS、`cargo check --target x86_64-pc-windows-gnu` PASS。
  - T004：`eslint.config.mjs` + `package.json` lint/test 脚本已配置；`pnpm lint`（tsc + eslint）PASS。
  - T007：`src-tauri/src/errors.rs` 统一错误码；测试/手工错误场景验证（B/H）。
  - T008：`src-tauri/src/crypto/secret.rs` 使用 `Zeroize/ZeroizeOnDrop`。
  - T009/T020：`src-tauri/src/crypto/kdf.rs` + `crypto_tests.rs`（Argon2id）`cargo test` PASS。
  - T010/T011/T021/T049：`aead/envelope` + `crypto_tests.rs`/`record_security_tests.rs`（nonce/AAD/篡改失败/无明文）`cargo test` PASS。
  - T012/T013/T014：`db/connection.rs`、`migrations.rs`、`repository.rs` 存在并被 CRUD/生命周期测试覆盖，`cargo test` PASS。
  - T015/T022/T054：`state/mod.rs` 会话/过期/退避实现；`vault_lifecycle_tests.rs`（含 5 分钟到期拒绝）PASS。
  - T023/T024/T025/T026/T027/T028/T029/T030/T056/T057：vault 命令/状态/UI/空闲锁定/隐藏与恢复同步/Windows 会话锁定监听实现；quickstart A/B/B2/F/F2/I PASS（用户回归）。
  - T031/T032：`vault_lifecycle_tests.rs`（生命周期、错密、策略、退避）PASS。
  - T033/T034/T035/T036/T037/T038/T039/T040：记录服务/命令/UI/掩码显示实现；`record_crud_tests.rs` PASS；quickstart C PASS。
  - T041/T043/T046/T047/T048：搜索与复制命令/UI/锁定态拒绝；`record_security_tests.rs` 搜索覆盖 PASS；quickstart D/E/I PASS。
  - T042：`clipboard_policy_tests.rs`（仅同值清理）PASS；代码 30s 定时清理已实现。
  - T044/T045：`copy_password_to_clipboard` + tauri clipboard 权限/插件配置存在；quickstart E PASS。
  - T050：`tests/vault-ui.test.tsx`（掩码/显示/手动锁定清理）`pnpm test` PASS。
  - T051：错误/日志不含敏感明文（代码审查：通用错误码/无 secret 日志）；quickstart H/I PASS。
  - T052：`README.md` 记录 Windows/打包/5 分钟自动锁定/安全限制。
  - T053：`quickstart.md` A–J 验收记录完成（F2 回归 PASS）。
  - T055：`tests/vault-security-storage.test.tsx`（localStorage/sessionStorage/IndexedDB 检查）`pnpm test` PASS；quickstart J PASS。
- **命令/手工证据**：`cargo test` PASS；`pnpm test` PASS；`pnpm lint` PASS；`pnpm build` PASS；`cargo check --target x86_64-pc-windows-gnu` PASS；quickstart A–J PASS（用户报告）。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Frontend**: `src/` (React + TypeScript)
- **Backend**: `src-tauri/src/` (Rust)
- **Rust tests**: `src-tauri/tests/`
- **Frontend tests**: `tests/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the Tauri 2 + React/TS project skeleton and developer tooling

- [x] T001 Create Tauri 2 + React + TypeScript + Vite project scaffold in `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, and `src-tauri/tauri.conf.json` per plan structure
- [x] T002 Configure Rust backend crate and dependencies in `src-tauri/Cargo.toml` (tauri, rusqlite bundled, argon2, chacha20poly1305/xchacha20, zeroize, serde/serde_json, uuid, rand_core/getrandom, thiserror) per research.md decisions
- [x] T003 [P] Configure Tailwind CSS and shadcn/ui baseline in `tailwind.config.ts`, `postcss.config.js`, `src/styles/globals.css`, and `components.json`
- [x] T004 [P] Configure frontend lint/format/test scripts in `package.json`, `eslint.config.*`, and `vitest.config.ts` (Vitest + React Testing Library)
- [x] T005 [P] Configure Rust formatting/lint/test commands and module layout scaffolding in `src-tauri/src/lib.rs` and `src-tauri/src/main.rs`
- [x] T006 [P] Create Tauri capability/permission baseline with least-privilege allowlist in `src-tauri/capabilities/default.json` (no shell/file broad access)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core crypto, storage, session, and IPC infrastructure that MUST be complete before any user story

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T007 Implement typed non-sensitive `AppError` codes/messages in `src-tauri/src/errors.rs` matching `contracts/tauri-commands.md` error table
- [x] T008 [P] Implement secret wrapper types with `Zeroize`/`ZeroizeOnDrop` for key/password buffers in `src-tauri/src/crypto/secret.rs`
- [x] T009 [P] Implement Argon2id KEK derivation and versioned parameter handling in `src-tauri/src/crypto/kdf.rs` (defaults/limits per `data-model.md` VaultMetadata.kdf_memory_kib/kdf_iterations/kdf_parallelism/kdf_output_len/kdf_algorithm and `data-model.md` VaultMetadata.kdf_salt; validate `data-model.md` VaultMetadata.schema_version support)
- [x] T010 [P] Implement XChaCha20-Poly1305 encrypt/decrypt helpers with fresh 24-byte nonce generation and AAD input in `src-tauri/src/crypto/aead.rs` (nonce constraints per `data-model.md` PasswordRecord.nonce and `data-model.md` VaultMetadata.wrapped_dek_nonce)
- [x] T011 Implement encrypted envelope/DEK-wrap helpers (wrap, unwrap, canonical AAD construction) in `src-tauri/src/crypto/envelope.rs` using `data-model.md` VaultMetadata.wrapped_dek/wrapped_dek_nonce and AAD rule `vault_id|record_id|record_type|schema_version`
- [x] T012 [P] Implement SQLite connection/bootstrap in `src-tauri/src/db/connection.rs` (app-data-dir path, WAL mode, foreign keys, restrictive open) per research.md
- [x] T013 Implement schema v1 migrations for `vault_metadata` and `entries` in `src-tauri/src/db/migrations.rs` aligned to `data-model.md` VaultMetadata (including `data-model.md` VaultMetadata.schema_version) and `data-model.md` PasswordRecord stored-row fields (including `data-model.md` PasswordRecord.entry_type and `data-model.md` PasswordRecord.schema_version)
- [x] T014 [P] Implement DB repository primitives for vault metadata and entry rows in `src-tauri/src/db/repository.rs` (parameterized SQL only)
- [x] T015 Implement in-memory vault session state (locked/unlocked, DEK holder, last_activity_at, 5-min expiry check, zeroize-on-lock) in `src-tauri/src/state/mod.rs` per `data-model.md` VaultSession
- [x] T016 [P] Implement shared domain/DTO models in `src-tauri/src/models/vault.rs` and `src-tauri/src/models/record.rs` aligned to `contracts/tauri-commands.md` payloads
- [x] T017 Wire Tauri app state, command registration, and module exports in `src-tauri/src/lib.rs`, `src-tauri/src/commands/mod.rs`, and `src-tauri/src/main.rs`
- [x] T018 [P] Create frontend IPC client/types wrapper in `src/lib/tauri.ts` and `src/types/vault.ts` mirroring `contracts/tauri-commands.md` DTOs (no secret persistence)
- [x] T019 [P] Create frontend app shell/routing placeholders for setup/unlock/vault screens in `src/app/App.tsx` and `src/app/routes.tsx`
- [x] T020 Add Rust unit tests for KDF determinism/params, AEAD round-trip, nonce uniqueness, wrong-key/AAD-mismatch/tamper fail-closed in `src-tauri/tests/crypto_tests.rs`

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Create and Unlock a Local Vault (Priority: P1) 🎯 MVP

**Goal**: First-run vault creation, master-password unlock, manual lock, auto-lock on inactivity/exit/suspend, and locked-state denial

**Independent Test**: Fresh start -> create vault (>=10 chars, confirmed) -> lock/close/relaunch -> correct password unlocks, wrong password fails, locked state denies protected access; idle/suspend locks vault (per quickstart A/B/F/F2/I/J)

### Tests for User Story 1 (Required by constitution/plan) ⚠️

- [x] T021 [P] [US1] Add Rust integration tests for vault create/unlock/wrong-password/lock gating in `src-tauri/tests/vault_lifecycle_tests.rs` covering `contracts/tauri-commands.md` get_vault_status/create_vault/unlock_vault/lock_vault
- [x] T022 [P] [US1] Add Rust test proving session expiry/lock clears access (5-minute inactivity rule) in `src-tauri/tests/vault_lifecycle_tests.rs`
- [x] T054 [P] [US1] Add Rust test for progressive unlock delay/backoff on repeated wrong passwords in `src-tauri/tests/vault_lifecycle_tests.rs` (covers `contracts/tauri-commands.md` unlock_vault delay rule)
- [x] T055 [P] [US1] Add frontend security test asserting no secrets/master password/record passwords are persisted to localStorage/sessionStorage/IndexedDB in `tests/vault-security-storage.test.tsx`

### Implementation for User Story 1

- [x] T023 [US1] Implement vault service (initialize metadata, derive KEK, generate/wrap DEK, unwrap on unlock, progressive-delay hook, lock/expiry enforcement) in `src-tauri/src/services/vault_service.rs` using `data-model.md` VaultMetadata and `data-model.md` VaultSession
- [x] T024 [US1] Implement vault Tauri commands `get_vault_status`, `create_vault`, `unlock_vault`, `lock_vault` in `src-tauri/src/commands/vault.rs` per `contracts/tauri-commands.md`
- [x] T025 [US1] Register vault commands and session-managed state in `src-tauri/src/lib.rs` and enforce unlock/expiry checks in `src-tauri/src/commands/mod.rs`
- [x] T026 [P] [US1] Build first-run vault setup UI (master password + confirm, policy error, non-recoverable warning) in `src/features/vault/SetupScreen.tsx`
- [x] T027 [P] [US1] Build unlock/locked UI with wrong-password error handling in `src/features/vault/UnlockScreen.tsx`
- [x] T028 [US1] Implement frontend vault state hook/service (status, create, unlock, manual lock, error mapping) in `src/features/vault/useVault.ts`
- [x] T029 [US1] Add frontend idle timer (5 min fixed) that calls `lock_vault` and clears sensitive in-memory UI state in `src/features/vault/autoLock.ts` and `src/app/App.tsx`
- [x] T030 [US1] Add app-level lock/status indicators and post-exit/next-launch locked routing in `src/app/App.tsx` and `src/features/vault/VaultGate.tsx`
- [x] T056 [US1] Handle Windows suspend/session-lock event to invoke `lock_vault` in `src-tauri/src/lib.rs` and `src/features/vault/autoLock.ts` (backend expiry/lock-check remains fallback per `spec.md` FR-016a)
- [x] T057 [US1] Handle app window close/exit event to invoke `lock_vault` and clear in-memory UI state in `src-tauri/src/lib.rs` and `src/app/App.tsx` (defense-in-depth with backend lock-on-next-access per `spec.md` FR-015)

**Checkpoint**: User Story 1 is independently functional and testable (secure vault lifecycle MVP)

---

## Phase 4: User Story 2 - Manage Password Records (Priority: P2)

**Goal**: Create, view, edit, delete password records with masked-by-default reveal and restart persistence

**Independent Test**: Unlock -> create record -> view masked/reveal -> edit -> restart/unlock -> values persist -> delete (per quickstart C)

### Tests for User Story 2 (Required by constitution/plan) ⚠️

- [x] T031 [P] [US2] Add Rust integration tests for record CRUD persistence across reopen and locked-state denial in `src-tauri/tests/record_crud_tests.rs` covering `contracts/tauri-commands.md` list/get/create/update/delete
- [x] T032 [P] [US2] Add Rust security test proving DB contains no plaintext password/title/username/url/notes/tags for saved records in `src-tauri/tests/record_security_tests.rs`

### Implementation for User Story 2

- [x] T033 [US2] Implement record service encrypt/decrypt CRUD (full payload encryption, new nonce per write, AAD binding, hard delete) in `src-tauri/src/services/record_service.rs` using `data-model.md` PasswordRecord and `data-model.md` PasswordRecord.encrypted_payload
- [x] T034 [US2] Add record input validation/normalization (required/length/trim/tag dedupe limits) in `src-tauri/src/services/record_service.rs` citing `data-model.md` PasswordRecord.title, `data-model.md` PasswordRecord.username, `data-model.md` PasswordRecord.password, `data-model.md` PasswordRecord.url, `data-model.md` PasswordRecord.notes, `data-model.md` PasswordRecord.tags
- [x] T035 [US2] Implement record Tauri commands `list_password_records`, `get_password_record`, `create_password_record`, `update_password_record`, `delete_password_record` in `src-tauri/src/commands/records.rs` per `contracts/tauri-commands.md`
- [x] T036 [US2] Register record commands and wire unlock+activity-refresh checks in `src-tauri/src/lib.rs` and `src-tauri/src/commands/mod.rs`
- [x] T037 [P] [US2] Build record list/detail UI with password masked by default and explicit reveal toggle in `src/features/records/RecordList.tsx` and `src/features/records/RecordDetail.tsx`
- [x] T038 [P] [US2] Build record create/edit form with validation feedback and confirm-delete action in `src/features/records/RecordForm.tsx`
- [x] T039 [US2] Implement frontend record state/hooks for load/create/update/delete and clear-on-lock behavior in `src/features/records/useRecords.ts`
- [x] T040 [US2] Integrate record screens into unlocked vault view and empty/loading/error states in `src/app/App.tsx`

**Checkpoint**: User Stories 1 and 2 both work independently (locked vault + persistent encrypted CRUD)

---

## Phase 5: User Story 3 - Find and Safely Use a Credential (Priority: P3)

**Goal**: Fast search and safe password copy with 30-second same-value-only clipboard clear

**Independent Test**: Create multiple records -> search narrows by title/username/url/notes/tag -> copy works -> clears after 30s only when unchanged (per quickstart D/E)

### Tests for User Story 3 (Required by constitution/plan) ⚠️

- [x] T041 [P] [US3] Add Rust tests for case-insensitive search matching across title/username/url/notes/tags in `src-tauri/tests/record_search_tests.rs`
- [x] T042 [P] [US3] Add Rust tests for clipboard clear timeout and ownership-check (no clear when clipboard changed) in `src-tauri/tests/clipboard_policy_tests.rs`

### Implementation for User Story 3

- [x] T043 [US3] Implement in-memory decrypted-record search/filter (case-insensitive substring over title/username/url/notes/tags, empty query returns all) in `src-tauri/src/services/record_service.rs`
- [x] T044 [US3] Implement backend clipboard copy command/service with 30s timed clear and unchanged-value ownership check in `src-tauri/src/commands/records.rs` and `src-tauri/src/services/clipboard_service.rs` per `contracts/tauri-commands.md` copy_password_to_clipboard
- [x] T045 [US3] Register clipboard copy command and required Tauri clipboard permission in `src-tauri/src/lib.rs` and `src-tauri/capabilities/default.json`
- [x] T046 [P] [US3] Add search input and empty/no-match states to record list UI in `src/features/records/RecordList.tsx`
- [x] T047 [US3] Add copy-password action and user feedback (copied/clear-after-30s, clipboard limitation) in `src/features/records/RecordDetail.tsx` and `src/features/records/useRecords.ts`
- [x] T048 [US3] Ensure search/copy actions are disabled or rejected in locked state UX in `src/features/vault/VaultGate.tsx` and `src/features/records/useRecords.ts`

**Checkpoint**: All user stories are independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Security hardening, docs, and release validation across all stories

- [x] T049 [P] Add tamper/corruption fail-closed integration test (modified ciphertext/nonce -> safe error, no plaintext) in `src-tauri/tests/record_security_tests.rs`
- [x] T050 [P] Add frontend tests for masked-by-default reveal and lock-state UI clearing in `tests/vault-ui.test.tsx`
- [x] T051 Harden error/log hygiene (no secrets/keys/passwords/ciphertext in logs or UI messages) in `src-tauri/src/errors.rs` and `src-tauri/src/lib.rs`
- [x] T052 [P] Document Windows runtime/packaging, fixed 5-minute auto-lock, and security limitations (WebView2/NSIS, no-recovery, compromised-OS limit) in `README.md` and in-app About/Help copy in `src/app/App.tsx`
- [x] T053 Run quickstart validation and capture evidence notes in `specs/001-local-vault-mvp/quickstart.md` (do not weaken checks)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational - MVP
- **User Story 2 (Phase 4)**: Depends on Foundational and integrates with US1 unlock/session; independently testable once unlocked
- **User Story 3 (Phase 5)**: Depends on Foundational and US2 record/service surfaces; independently testable with created records
- **Polish (Phase 6)**: Depends on desired user stories being complete

### User Story Dependencies

- **US1 (P1)**: No dependency on other stories (first MVP slice)
- **US2 (P2)**: Requires vault unlock/session from US1; no dependency on US3
- **US3 (P3)**: Requires record retrieval/copy surfaces from US2; no dependency beyond US1/US2

### Within Each User Story

- Required security/acceptance tests are written early in the phase and must fail before implementation is considered done
- Models/DTOs and services before command wiring
- Command wiring before UI integration
- Story checkpoint passes before next priority

### Parallel Opportunities

- Setup: T003, T004, T005, T006 can run in parallel after T001/T002
- Foundational: T008, T009, T010, T012, T014, T016, T018, T019 can run in parallel; T011 depends on T008-T010; T013 depends on T012; T015 depends on T008/T016; T017 depends on T007-T016; T020 depends on T009-T011
- US1: T021/T022/T054/T055 in parallel; T026/T027 in parallel; T028 depends on T024; T029/T030 depend on T028; T056 depends on T029/T030; T057 depends on T024/T030
- US2: T031/T032 in parallel; T037/T038 in parallel; T033-T036 before/alongside UI wiring as dependencies allow
- US3: T041/T042 in parallel; T046 can run in parallel with backend T043 after T033; T047 depends on T044/T046

## Parallel Example: User Story 1

```text
Task: "T021 [US1] Add Rust integration tests for vault create/unlock/wrong-password/lock gating in src-tauri/tests/vault_lifecycle_tests.rs"
Task: "T022 [US1] Add Rust test proving session expiry/lock clears access (5-minute inactivity rule) in src-tauri/tests/vault_lifecycle_tests.rs"
Task: "T054 [US1] Add Rust test for progressive unlock delay/backoff on repeated wrong passwords in src-tauri/tests/vault_lifecycle_tests.rs"
Task: "T055 [US1] Add frontend security test asserting no secrets/master password/record passwords are persisted to localStorage/sessionStorage/IndexedDB in tests/vault-security-storage.test.tsx"

Task: "T026 [US1] Build first-run vault setup UI in src/features/vault/SetupScreen.tsx"
Task: "T027 [US1] Build unlock/locked UI in src/features/vault/UnlockScreen.tsx"
```

## Parallel Example: User Story 2

```text
Task: "T031 [US2] Add Rust integration tests for record CRUD persistence across reopen and locked-state denial in src-tauri/tests/record_crud_tests.rs"
Task: "T032 [US2] Add Rust security test proving DB contains no plaintext ... in src-tauri/tests/record_security_tests.rs"

Task: "T037 [US2] Build record list/detail UI in src/features/records/RecordList.tsx and src/features/records/RecordDetail.tsx"
Task: "T038 [US2] Build record create/edit form in src/features/records/RecordForm.tsx"
```

## Parallel Example: User Story 3

```text
Task: "T041 [US3] Add Rust tests for case-insensitive search matching in src-tauri/tests/record_search_tests.rs"
Task: "T042 [US3] Add Rust tests for clipboard clear timeout and ownership-check in src-tauri/tests/clipboard_policy_tests.rs"

Task: "T043 [US3] Implement in-memory decrypted-record search/filter in src-tauri/src/services/record_service.rs"
Task: "T046 [US3] Add search input and empty/no-match states to record list UI in src/features/records/RecordList.tsx"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: run US1 tests and quickstart sections A/B/F/I
5. Demo secure local vault lifecycle

### Incremental Delivery

1. Setup + Foundational -> crypto/storage/session foundation ready
2. Add US1 -> test independently -> secure vault lifecycle MVP
3. Add US2 -> test independently -> encrypted record management
4. Add US3 -> test independently -> search + safe clipboard copy
5. Finish Polish -> hardening and Windows packaging validation

### Parallel Team Strategy

With multiple developers:

1. Complete Setup + Foundational together
2. After Foundational:
   - Developer A: US1 vault lifecycle
   - Developer B: US2 record services/UI (starts after US1 unlock contract is stable)
   - Developer C: US3 search/clipboard (starts after US2 record surfaces exist)
3. Rejoin for Phase 6 hardening

## Notes

- [P] tasks = different files, no dependencies
- [USn] label maps task to spec user story for traceability
- Every task includes an exact file path
- Security-sensitive tasks must satisfy constitution Principle V (no untested security claims)
- Do not add cloud/network features, plaintext persistence, or key-material IPC outputs
