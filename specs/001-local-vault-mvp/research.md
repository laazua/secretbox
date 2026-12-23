# Research: SecretBox Local Vault MVP

**Date**: 2026-12-22  
**Feature**: `specs/001-local-vault-mvp/spec.md`  
**Purpose**: Resolve technical unknowns and lock implementation decisions before design.

All decisions below are compatible with the project constitution and the user-mandated
stack. Items marked "verify at implementation" indicate version pins to confirm against
the local toolchain/crates.io when coding begins; the choice itself is fixed.

## 1. Desktop Shell: Tauri 2

- **Decision**: Use Tauri 2 (stable 2.x) with the Rust backend as the only privileged
  runtime. Frontend invokes Rust via `#[tauri::command]` IPC.
- **Rationale**: Mandated by user. Tauri 2 gives a small attack surface, capability-based
  permissions, and no embedded Node runtime. IPC keeps sensitive operations in Rust.
- **Alternatives considered**: Electron (rejected: larger surface, Node in renderer),
  standalone Go sidecar (rejected: explicit non-goal), local HTTP API (rejected: explicit
  non-goal; adds network surface).

## 2. Frontend Stack

- **Decision**: React + TypeScript + Vite + Tailwind CSS + shadcn/ui.
- **Rationale**: Mandated. Vite gives fast dev/build; shadcn/ui provides accessible,
  composable components without a heavy runtime dependency.
- **Alternatives considered**: None (fixed by user).
- **Notes**: Frontend holds only transient UI state. No secrets in persistent browser
  storage. All vault data comes from Tauri commands returning minimal DTOs.

## 3. Rust Crate Choices (Cryptography)

| Need | Crate | Decision | Rationale |
|---|---|---|---|
| Argon2id KDF | `argon2` (RustCrypto) | Use `argon2` 0.5.x | De facto RustCrypto Argon2 implementation; supports Argon2id, parameterized config, random salt generation. Actively maintained. |
| AEAD | `chacha20poly1305` (RustCrypto) | Use `chacha20poly1305` 0.10.x with XChaCha20-Poly1305 | RustCrypto AEAD crate; explicit XChaCha20Poly1305 type; supports AAD. 24-byte nonce fits "new random nonce per encryption". |
| CSPRNG | `rand_core` + `getrandom` / `OsRng` (via `rand` ecosystem already used by crates) | Use `OsRng` from `rand_core` 0.6 / `argon2`/`chacha20poly1305` compatible source; pin at implementation to the version required by selected crypto crates | OS-backed CSPRNG; no userspace PRNG for keys/nonces/salts. Avoid `rand::thread_rng` for key material. |
| Zeroization | `zeroize` | Use `zeroize` 1.x with `Zeroize`/`ZeroizeOnDrop` derives where possible | Mandated. Best-effort memory clearing for key material and plaintext buffers. |
| Serialization | `serde` + `serde_json` | Use for command DTOs and stored KDF params/envelope metadata | Mandated ecosystem standard. |
| IDs | `uuid` | Use `uuid` 1.x with `v4` (random) for `vault_id` / `record_id` | Simple, collision-resistant IDs; no ordering requirement. |

- **Alternatives considered**:
  - `ring` for AEAD: mature but less ergonomic for XChaCha20-Poly1305 and adds a C
    dependency footprint; RustCrypto is pure-Rust and already mandated by stack.
  - `sodiumoxide`/`libsodium`: strong, but extra native dependency and not requested.
  - Custom crypto: forbidden by constitution.

## 4. Argon2id Parameters

- **Decision**: Argon2id with stored, versioned parameters. MVP defaults:
  - `memory_cost`: 65536 KiB (64 MiB)
  - `time_cost`: 3 iterations
  - `parallelism`: 1 lane (safe default for broad Windows hardware; avoids over-threading)
  - `output_len`: 32 bytes (256-bit KEK)
  - `salt_len`: 16 bytes random (minimum; 16 is standard, 32 also acceptable)
- **Rationale**: Aligns with OWASP Password Storage guidance for Argon2id (64 MiB / 3 / 1
  is a common recommended point) and RFC 9106 first recommended option for memory-constrained
  environments equivalent. Targets ~250-750 ms on typical desktop hardware; actual value is
  validated by a benchmark test during implementation and recorded. Parameters are stored in
  `vault_metadata` so they can be raised later without migration pain.
- **Alternatives considered**:
  - 19 MiB / 2 / 1 (OWASP lower recommendation): acceptable but weaker for a desktop vault;
    rejected as default, kept as fallback only if 64 MiB proves problematic on minimum target.
  - Higher memory (128+ MiB): better resistance but risks slow unlock on low-end machines;
    not chosen as default.
  - SHA-256/PBKDF2: forbidden by constitution.

## 5. AEAD, Nonce, and Envelope

- **Decision**: XChaCha20-Poly1305 for all record encryption and for DEK wrapping.
  - Nonce: 24-byte random nonce generated per encryption via CSPRNG. Never reused.
  - AAD: canonical UTF-8 bytes of `vault_id|record_id|record_type|schema_version`
    (pipe-delimited, fixed field order). For DEK wrap, use `vault_id|vault_meta|dek_wrap|schema_version`.
  - Envelope (stored as columns + blob): `schema_version`, `nonce`, `ciphertext` (includes
    Poly1305 tag as produced by the AEAD crate). Algorithm is implied by schema version.
- **Rationale**: XChaCha20's 24-byte nonce makes random-nonce collision risk negligible.
  AAD binds ciphertext to context, preventing record/field swapping. Fail-closed on any
  decrypt/tag error.
- **Alternatives considered**:
  - AES-256-GCM: good but 96-bit nonce requires stricter nonce discipline; XChaCha20 is
    safer for random nonces.
  - Separate tag column: unnecessary; crate output already includes tag.

## 6. SQLite + Storage Layout

- **Decision**: SQLite via `rusqlite` with `bundled` feature. Single DB file in the
  OS app data directory resolved by Tauri (`app_data_dir`), under `SecretBox/secretbox.db`.
- **Rationale**: Mandated. Bundled SQLite avoids system-library drift on Windows. App data
  dir is the correct per-user writable location.
- **Alternatives considered**: SQLCipher (rejected as primary control; app-level AEAD is
  mandatory per constitution, and double-encryption adds complexity). `sqlx` (acceptable per
  AGENTS but rusqlite is mandated by user).
- **Notes**: WAL mode for normal operation; foreign keys on; restrictive file permissions
  where supported. Atomic backup via SQLite backup API / safe copy after checkpoint.

## 7. Tauri Command / IPC Surface

- **Decision**: Small, explicit command set (see `contracts/tauri-commands.md`). Every
  command returns `Result<T, AppError>` with non-sensitive error codes/messages. Commands
  that require an unlocked vault check state first.
- **Rationale**: Least privilege and auditable surface; matches constitution.
- **Alternatives considered**: Generic CRUD command (rejected: too broad, harder to audit).

## 8. Session / Unlock State

- **Decision**: Rust-managed in-memory session state holding the unwrapped DEK inside a
  `Mutex<Option<SecretKey>>` (or equivalent). Key material implements `Zeroize`/`ZeroizeOnDrop`.
  Lock = zeroize + set None. Auto-lock timer is driven by frontend inactivity events calling
  a `record_activity`/timer reset pattern OR a Rust-side deadline checked on sensitive
  commands; MVP uses a Rust-side last-activity timestamp + a frontend idle timer that calls
  `lock_vault` on timeout (defense in depth: backend also rejects if expired).
- **Rationale**: Frontend must not hold keys. Rust-side expiry is authoritative; frontend
  timer gives timely UX. Both satisfy "lock after inactivity".
- **Alternatives considered**: Frontend-only timer (rejected: not authoritative). Pure
  backend polling thread (adds complexity; not needed for MVP).

## 9. Clipboard Clearing

- **Decision**: Use `tauri-plugin-clipboard-manager` for copy. After copy, store a hash/id
  of the copied value in Rust memory (not the value itself where avoidable) and spawn a
  timed task; on timeout, read clipboard and clear only if it matches the expected value.
  Default timeout 30 seconds.
- **Rationale**: Meets FR-012/constitution. Matching prevents clobbering unrelated content.
  Hash comparison avoids keeping plaintext longer than necessary (best-effort).
- **Alternatives considered**: Frontend clipboard API (rejected: less control, exposes
  secret handling to webview). OS-specific native clipboard watcher (overkill for MVP).

## 10. Windows Packaging

- **Decision**: Tauri 2 Windows bundler with **NSIS** as default installer target for MVP;
  MSI (WiX) evaluated as optional secondary target. Produce a signed-ready installer artifact
  (signing is release-ops, not a code blocker). App identifier uses reverse-domain style
  (e.g., `com.secretbox.app`).
- **Rationale**: NSIS is Tauri's common Windows default, produces a user-friendly installer,
  and supports per-user install (appropriate for local-only app data). MSI is useful for
  enterprise but adds WiX toolchain requirements.
- **Alternatives considered**: MSI-only (heavier toolchain). Portable zip (no install
  integration; can be added later).
- **Verify at implementation**: exact Tauri 2 bundler config keys and WiX/NSIS prerequisites
  on the build machine.

## 11. Change-Master-Password (Architecture Readiness)

- **Decision**: Design supports master-password change by rewrapping DEK with a new
  Argon2id-derived KEK; no record re-encryption. Not exposed in MVP UI/commands unless
  added later.
- **Rationale**: User-mandated architecture requirement; cheap to support in design.

## 12. Testing Strategy

- **Decision**:
  - Rust unit/integration tests: KDF, wrap/unwrap, encrypt/decrypt, wrong password,
    tamper/corruption fail-closed, nonce uniqueness, vault lock gating, CRUD persistence,
    backup/restore (when added), no-plaintext-in-DB test.
  - Frontend: Vitest for UI state/utility logic (no secrets persisted). 
  - Tauri command tests for state/authorization boundaries where feasible.
- **Rationale**: Constitution Principle V and spec acceptance criteria.

## Open/Verified-at-Implementation Items

None blocking design. Version pins (`argon2`, `chacha20poly1305`, `rand_core`/`getrandom`,
`zeroize`, `rusqlite`, `uuid`, `tauri`, plugin versions) are confirmed against the local
toolchain during Phase 2 setup; choices above are stable.
