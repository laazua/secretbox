# Security & Privacy Requirements Quality Checklist: SecretBox Local Vault MVP

**Purpose**: Release-gate review of security/privacy requirement quality (completeness, clarity, consistency, measurability, coverage) for the local vault MVP.  
**Created**: 2026-12-22  
**Feature**: [spec.md](../spec.md) | [plan.md](../plan.md) | [research.md](../research.md) | [data-model.md](../data-model.md) | [contracts/tauri-commands.md](../contracts/tauri-commands.md)

**Note**: This custom checklist is generated for requirements-quality review, not implementation testing.
**Review Ownership**: This checklist is a reviewer-owned requirements-quality review artifact. Mark an item `[x]` only when the reviewer determines the requirements-quality criterion is satisfied.
**Marker Semantics**: `[x]` means the criterion has been reviewed and satisfied for requirements quality. It does not mean implementation work is complete.

## Master Password Lifecycle & Authentication

- [x] CHK001 Are master-password lifecycle requirements fully specified across setup, confirmation, unlock, lock, and "never stored/recovered" states, with each state boundary documented? [Completeness, Spec §FR-002, §FR-003, §FR-004, §Assumptions]
- [x] CHK002 Is the minimum master-password acceptance rule quantified with an explicit, testable threshold (length/value) and the rejection behavior defined? [Clarity, Spec §FR-002, §Edge Cases]
- [x] CHK003 Are "wrong master password" outcomes specified as non-revealing (no partial correctness hint, no protected data exposure) with measurable acceptance criteria? [Clarity, Spec §FR-007, §SC-002]
- [x] CHK004 Are repeated-failed-unlock requirements specified with concrete progressive-delay behavior (trigger, delay growth/limits, reset condition) rather than vague "slow down"? [Clarity, Gap, Spec §Edge Cases, Plan §Risk/Mitigation]
- [ ] CHK005 Is the "master password cannot be recovered" limitation explicitly required as a user-visible setup disclosure, with wording responsibility/placement defined? [Completeness, Gap, Spec §Assumptions]
- [x] CHK006 Are requirements consistent between "master password is the only unlock secret" and any future/change-password architecture notes so MVP scope is unambiguous? [Consistency, Spec §FR-003, Plan §Design Decisions #5]

## KEK/DEK Key Management & Argon2id Parameters

- [x] CHK007 Are KEK/DEK responsibilities explicitly separated (derive KEK from master password; generate random DEK; KEK wraps/unwraps DEK; DEK encrypts records) with no conflicting statement? [Completeness, Spec §FR-004, Plan §Summary, Research §3-§5]
- [x] CHK008 Are DEK generation requirements specified as CSPRNG-sourced with required key length and randomness source constraints documented? [Clarity, Spec §FR-004, Research §3]
- [x] CHK009 Are Argon2id parameters (algorithm id, memory, iterations, parallelism, output length, salt length) specified as concrete values/ranges and stored as versioned metadata? [Clarity, Research §4, Data-Model §VaultMetadata]
- [x] CHK010 Is the Argon2id performance target (unlock latency range) defined with an objective measurement context and a documented fallback decision rule if targets are not met? [Measurability, Research §4, Plan §Technical Context, Plan §Risks]
- [x] CHK011 Are salt requirements specified as unique per vault, cryptographically random, minimum length, and persisted only as non-secret metadata? [Completeness, Research §4, Data-Model §VaultMetadata]
- [x] CHK012 Are key-lifetime requirements defined for KEK/DEK (in-memory only, zeroize on lock/exit/expiry, no persistence, no frontend exposure)? [Coverage, Spec §FR-004, Constitution §III, Plan §Phase 1]
- [x] CHK013 Is the "change master password rewraps DEK only" requirement documented with explicit MVP boundary (architecture-ready vs exposed command/UI) to prevent scope drift? [Clarity, Plan §Design Decisions #5, Research §11, Contract §Explicitly Not Exposed]

## Encryption Envelope, Nonce, AAD & Tamper Detection

- [x] CHK014 Are XChaCha20-Poly1305 algorithm and envelope fields (version, nonce, ciphertext/tag handling) fully specified for both record encryption and DEK wrapping? [Completeness, Research §5, Data-Model §Design Rules]
- [x] CHK015 Is the nonce requirement specified as "fresh random 24-byte nonce per encryption operation" with an explicit prohibition on reuse and a testable uniqueness criterion? [Clarity, Spec §FR-005, Research §5, Data-Model §Design Rules]
- [x] CHK016 Are AAD composition requirements precisely defined (exact fields, canonical encoding/order, delimiter) for record payloads and separately for DEK-wrap context? [Clarity, Spec §FR-005, Research §5, Data-Model §Design Rules]
- [x] CHK017 Are requirements defined for AAD/schema-version mismatch handling (fail closed, no plaintext, non-sensitive error) across decrypt/read paths? [Coverage, Spec §FR-020, Data-Model §Validation rules]
- [x] CHK018 Are ciphertext-tamper/corruption detection requirements specified as AEAD-authenticated fail-closed behavior with measurable "no plaintext returned" outcomes? [Measurability, Spec §FR-020, §SC-005, Quickstart §H]
- [x] CHK019 Is "no plaintext downgrade on encryption failure" specified for all write paths (create/update/setup/wrap), including the required user-visible error outcome? [Completeness, Spec §FR-020, §FR-022, Constitution §II]
- [x] CHK020 Are encryption-version migration/compatibility requirements defined (supported versions, reject unknown versions, migration trigger) so future schema changes are governed? [Coverage, Gap, Data-Model §Migration / Versioning]

## Data Storage & Plaintext Leakage (SQLite/WAL/SHM/Journal)

- [x] CHK021 Are requirements explicit that all sensitive record fields (including title/username/password/URL/notes/tags) are encrypted before persistence and never stored as plaintext columns? [Completeness, Spec §FR-005, §FR-021, Data-Model §PasswordRecord]
- [x] CHK022 Is the "no plaintext discoverable in persistent local storage" requirement defined with an objective inspection method/scope for acceptance? [Measurability, Spec §SC-004, Quickstart §G]
- [x] CHK023 Are SQLite runtime-file leakage requirements (main DB, WAL, SHM, journal/rollback/temp files) specified, including lifecycle/cleanup expectations and what data may appear in them? [Coverage, Gap]
- [x] CHK024 Are local storage location and file-permission requirements specified for the OS app-data directory, including minimum permission expectations on supported platforms? [Clarity, Plan §Technical Context, Research §6, Constitution §Technology & Architecture Constraints]
- [x] CHK025 Are requirements defined to prevent sensitive data in temp files, crash dumps, backups-in-progress, or atomic-write leftovers? [Coverage, Gap, Constitution §I/§II]
- [x] CHK026 Are database integrity/safety requirements (transactions, migrations, corruption handling) specified so partial writes cannot produce trusted-but-broken records? [Consistency, Spec §FR-020, Research §6, Data-Model §Migration / Versioning]

## Session Locking, Clipboard & Runtime Exposure

- [x] CHK027 Are all lock triggers specified with consistent behavior (manual lock, 5-minute inactivity, app exit) and is the "next access boundary requires unlock" rule unambiguous? [Completeness, Spec §FR-014-§FR-016, §User Story 1]
- [x] CHK028 Is the auto-lock timeout defined as a fixed, measurable 5-minute inactivity value with authoritative enforcement location (backend) and documented user-facing disclosure? [Clarity, Spec §FR-016, Contract §Common Conventions, Quickstart §F]
- [x] CHK029 Are locked-state denial requirements enumerated for all protected operations (list/get/create/update/delete/copy/reveal/export) with consistent error semantics? [Consistency, Spec §FR-017, Contract §Commands, Quickstart §I]
- [x] CHK030 Are clipboard-copy requirements fully specified: copy action scope, 30-second timeout, "only clear if unchanged" ownership check, and "never overwrite unrelated content"? [Completeness, Spec §FR-011-§FR-012, §SC-008, Contract §10]
- [x] CHK031 Are clipboard-failure/limitation requirements defined (unsupported platform behavior, user notification/documentation, no unsafe fallback)? [Coverage, Spec §Edge Cases, Plan §Risks]
- [x] CHK032 Are frontend runtime-exposure requirements specified (masked by default, explicit reveal, clear in-memory state on lock/close/navigation, no persistent web storage)? [Completeness, Spec §FR-010, Constitution §III, Contract §Frontend DTO Notes]
- [x] CHK033 Are logging/error-handling requirements defined to forbid secrets/master password/keys/ciphertext/plaintext in logs, UI errors, and diagnostics while remaining actionable? [Clarity, Spec §FR-022, Constitution §III, Contract §AppError]

## Backup/Recovery, Master-Password Change & Exception Flows

- [x] CHK034 Are backup/restore requirements (or explicit MVP exclusion) documented consistently across spec, plan, and contracts to avoid ambiguous implementation expectations? [Consistency, Spec §Scope Boundaries, Plan §Design Decisions #8, Contract §Explicitly Not Exposed, Gap]
- [x] CHK035 If backup/restore is deferred, are the resulting user risks and "no backup/export in MVP" limitations explicitly documented for release notes/help? [Completeness, Gap]
- [x] CHK036 Are master-password-change requirements traceable to a decision (deferred MVP UI/command but rewrap-DEK architecture) with security constraints preserved? [Traceability, Plan §Design Decisions #5, Research §11]
- [x] CHK037 Are recovery/exception requirements defined for unrecoverable master password, corrupted metadata, and decrypt-failure scenarios with safe user outcomes? [Coverage, Spec §Edge Cases, §Assumptions, §FR-020]

## IPC, Permissions, Offline & Windows Runtime

- [x] CHK038 Is the Tauri IPC command surface fully enumerated with least-privilege intent, and are forbidden capabilities (raw SQL/file/shell/key export) explicitly excluded? [Completeness, Contract §Commands, Contract §Explicitly Not Exposed, Constitution §III/§IV]
- [x] CHK039 Are per-command authorization requirements specified (vault exists/locked/unlocked/state checks, input validation) with consistent error codes for denial? [Consistency, Contract §Common Conventions, Contract §Error Codes]
- [x] CHK040 Are offline-only/no-network requirements specified so all MVP flows and dependencies function without internet and no telemetry/update/network calls are permitted? [Coverage, Spec §FR-019, §SC assumptions, Constitution §I]
- [x] CHK041 Are Windows installation/runtime dependency requirements specified (supported Windows versions, WebView2/runtime prerequisites, installer type, app-data path expectations) in a verifiable form? [Clarity, Plan §Technical Context, Research §10, Quickstart §Prerequisites]
- [x] CHK042 Are Windows packaging security requirements defined (installer artifact identity, signing readiness/responsibility, per-user install scope) without conflicting with local-only constraints? [Completeness, Gap, Research §10]
- [x] CHK043 Is an overall requirements traceability scheme present (FR/SC/edge-case IDs mapped to plan/contracts/tests) so every security/privacy requirement can be objectively reviewed? [Traceability, Spec §Requirements, §Success Criteria, Quickstart]

## Notes

- Mark items `[x]` only after review confirms the requirement-quality criterion is satisfied.
- Leave items unchecked when they still require clarification, correction, or reviewer evaluation.
- `/speckit.implement` reads checklist checkbox state as a gate and must not modify markers.
- `checklists/requirements.md` has a separate built-in lifecycle maintained by `/speckit.specify` and `/speckit.clarify`.
- Findings should be recorded inline next to the affected item (e.g., "Finding: FR-016 states timeout but not expiry authority in spec; plan/contract define backend authority").
