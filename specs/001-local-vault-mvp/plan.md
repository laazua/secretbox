# Implementation Plan: SecretBox Local Vault MVP

**Branch**: `001-local-vault-mvp` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/001-local-vault-mvp/spec.md`

## Summary

Build a local-only Windows desktop password manager MVP. The app uses a Tauri 2 shell
with a React/TypeScript UI and a Rust backend that owns all security-critical work:
Argon2id KDF (master password -> KEK), random DEK generation, XChaCha20-Poly1305 AEAD
encryption for password records, SQLite persistence in the OS app-data directory, and
an in-memory unlock session with manual/idle/exit locking. The frontend talks to Rust
only through a small Tauri command surface and never accesses SQLite or long-lived keys.

## Technical Context

**Language/Version**: TypeScript (frontend, strict), Rust stable (backend, 2021 edition)  
**Primary Dependencies**: Tauri 2, React, Vite, Tailwind CSS, shadcn/ui, rusqlite (bundled), argon2, chacha20poly1305, zeroize, serde/serde_json, uuid, tauri-plugin-clipboard-manager  
**Storage**: SQLite (`secretbox.db`) in OS app-data dir via Tauri path resolver; encrypted blobs only for sensitive fields  
**Testing**: Vitest + React Testing Library (frontend), `cargo test` (Rust unit/integration), `cargo clippy`  
**Target Platform**: Windows 10/11 desktop (x64) MVP; Tauri 2 cross-platform capable but MVP acceptance targets Windows
**Project Type**: Desktop app (Tauri: web frontend + Rust backend)  
**Performance Goals**: Unlock KDF target 250-750 ms on typical desktop; CRUD/search feels instantaneous for MVP data sizes (< 5,000 records local)  
**Constraints**: Offline-only, no cloud/telemetry, no local HTTP server, no Go sidecar; secrets never in frontend storage/logs; 5-min fixed auto-lock; clipboard clear after 30s only if unchanged; fail-closed on crypto errors  
**Scale/Scope**: Single user, single local vault, password-record type only (MVP); ~10 screens/views max

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Status | Notes |
|---|---|---|---|
| I. Local-Only Data Sovereignty | No network/cloud/telemetry; core features offline | PASS | No HTTP server, no sync, no analytics. All data in local app-data dir. |
| II. Security-First Cryptographic Integrity | Rust-only crypto; Argon2id KEK; random DEK; XChaCha20-Poly1305 AEAD; unique nonce; fail-closed; no plaintext persistence | PASS | Envelope + AAD defined in research/data-model; master password never stored. |
| III. Zero-Trust Secret Handling | No frontend crypto/keys/secret persistence; validated IPC; masked by default; clipboard safe clear | PASS | Tauri commands only; DTOs exclude key material; copy via backend command. |
| IV. Minimal Attack Surface & Dependency Discipline | Small IPC surface; no unnecessary deps; parameterized SQL; least privilege | PASS | Explicit command allowlist; rusqlite bundled; no extra services. |
| V. Verifiable Quality | Security tests required before complete | PASS | Test plan covers KDF/AEAD/tamper/wrong-password/lock gating/progressive-delay/no-plaintext/clipboard cases; backup/restore deferred by explicit MVP scope (constitution v1.1.0 allows deferral only with documented owner approval and no-plaintext-backup invariant). |

**Gate result (pre-research): PASS** — no violations.

## Project Structure

### Documentation (this feature)

```text
specs/001-local-vault-mvp/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── tauri-commands.md
└── tasks.md             # created by /speckit.tasks (not this command)
```

### Source Code (repository root)

```text
src/                              # React + TypeScript frontend
├── app/                          # app shell, routing, providers
├── components/                   # shared UI components (shadcn/ui wrappers)
├── features/
│   ├── vault/                    # setup/unlock/lock screens + state
│   └── records/                  # list/detail/editor/search flows
├── lib/                          # frontend utilities (no secrets persistence)
├── types/                        # DTO/types mirroring contracts
└── styles/

src-tauri/                        # Rust backend (Tauri 2)
├── Cargo.toml
├── tauri.conf.json
├── capabilities/                 # Tauri capability/permission config
└── src/
    ├── main.rs
    ├── lib.rs
    ├── commands/                 # Tauri command handlers (thin, validated)
    │   ├── mod.rs
    │   ├── vault.rs
    │   └── records.rs
    ├── services/                 # business logic
    │   ├── mod.rs
    │   ├── vault_service.rs
    │   ├── record_service.rs
    │   └── clipboard_service.rs
    ├── crypto/                   # KDF, AEAD, key wrap, envelope, zeroize helpers
    │   ├── mod.rs
    │   ├── kdf.rs
    │   ├── aead.rs
    │   ├── envelope.rs
    │   └── secret.rs
    ├── db/                       # SQLite connection, migrations, repositories
    │   ├── mod.rs
    │   ├── connection.rs
    │   ├── migrations.rs
    │   └── repository.rs
    ├── models/                   # domain + DTO structs
    │   ├── mod.rs
    │   ├── vault.rs
    │   └── record.rs
    ├── state/                    # in-memory session state (DEK, lock/expiry)
    │   └── mod.rs
    └── errors.rs                 # typed AppError (non-sensitive)

tests/                            # frontend tests (Vitest)
└── ...

src-tauri/tests/                  # Rust integration/security tests
└── ...
```

**Structure Decision**: Tauri desktop layout (`src/` frontend + `src-tauri/` backend).
This is the smallest structure that enforces the constitution's frontend/Rust boundary.
No separate server package, no Go process.

## Phase 0: Research (complete)

See [research.md](./research.md). Key decisions locked:

- Crypto crates: `argon2` 0.5.x, `chacha20poly1305` 0.10.x (XChaCha20-Poly1305),
  `zeroize` 1.x, OS CSPRNG via `OsRng`/`getrandom` as required by crate ecosystem.
- Argon2id defaults: 64 MiB memory, 3 iterations, parallelism 1, 32-byte output, 16-byte salt.
- AAD: `vault_id|record_id|record_type|schema_version` (and DEK-wrap context variant).
- Nonce: fresh random 24 bytes per encryption.
- SQLite: `rusqlite` bundled, app-data-dir DB path, WAL, migrations.
- Clipboard: `tauri-plugin-clipboard-manager`; backend copy + 30s clear only if value unchanged.
- Windows packaging: NSIS default via Tauri 2 bundler.
- Auto-lock: fixed 5 min inactivity; backend expiry authoritative, frontend idle timer calls lock. OS suspend/session-lock event triggers lock where supported (backend expiry remains fallback).

All technical unknowns resolved; no open clarifications.

## Phase 1: Design & Contracts (complete)

- Data model: [data-model.md](./data-model.md)
- IPC contract: [contracts/tauri-commands.md](./contracts/tauri-commands.md)
- Validation guide: [quickstart.md](./quickstart.md)

### Design Decisions (explicit)

1. **Encrypt full record payload** (title/username/password/url/notes/tags) to avoid
   metadata leakage. Search is performed in Rust after decrypt into memory; no plaintext
   SQL search index.
2. **Backend-authoritative lock**. Frontend idle timer is UX; Rust checks expiry on every
   sensitive command and zeroizes DEK on lock/expiry.
3. **Copy via backend command** (`copy_password_to_clipboard`) so frontend need not
   receive password just to copy; `list/get` still return password for reveal UX (transient,
   masked by default, cleared on lock/close).
4. **AAD binding** prevents ciphertext swapping across records/vault/schema versions.
5. **Master-password change ready** (rewrap DEK) but not exposed in MVP commands/UI.
6. **Hard delete** after confirmation; no soft-delete tombstones in MVP.
7. **Progressive unlock delay** on failed attempts (backend state), no permanent lockout.
8. **No plaintext export/backup** in MVP.

## Constitution Check (post-design)

| Principle | Status | Evidence |
|---|---|---|
| I. Local-Only | PASS | No network deps/commands; app-data local DB; quickstart has no net steps. |
| II. Crypto Integrity | PASS | data-model defines envelope/AAD/nonce/DEK-wrap; research picks RustCrypto crates; fail-closed errors. |
| III. Zero-Trust Handling | PASS | contract has no key material outputs; copy command avoids extra exposure; errors non-sensitive. |
| IV. Minimal Surface | PASS | 10 commands total; no file/shell/SQL passthrough; capability-restricted Tauri. |
| V. Verifiable Quality | PASS | quickstart defines security validation (plaintext scan, tamper, wrong pw, lock gating, clipboard, frontend-storage check); backup/restore tests deferred with explicit MVP scope per constitution v1.1.0. |

**Gate result (post-design): PASS** — no violations. Complexity Tracking not required.

## Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Argon2id 64MiB too slow on low-end Windows | Poor unlock UX | Store KDF params in metadata; benchmark on target; fall back to 19MiB/2/1 only with documented decision |
| Clipboard clear unsupported in some environments | Secret lingers | Best-effort clear + user warning in docs; never clear unrelated content |
| Frontend accidentally persists secret | Leakage | No secret fields in persistent stores; code review rule; test for absence in web storage |
| Memory remnants after zeroize | Residual exposure | Use zeroize/ZeroizeOnDrop; minimize copies; document honest limitation |
| Tauri capability misconfiguration | Privilege escalation | Explicit allowlist; review capabilities; no shell/fs broad permissions |

## Implementation Phases (for /speckit.tasks)

1. **Foundation**: scaffold Tauri2+React+TS+Vite+Tailwind+shadcn; app-data dir; Rust module layout; CI-local test commands.
2. **Crypto core**: Argon2id KDF, DEK gen/wrap/unwrap, XChaCha20-Poly1305 encrypt/decrypt, AAD, nonce, zeroize; unit tests.
3. **Vault lifecycle**: metadata/init/unlock/lock/session expiry; wrong-password handling; tests.
4. **Record CRUD**: encrypted payload storage, list/get/create/update/delete, search; tests including no-plaintext-in-DB.
5. **Desktop UX**: setup/unlock/lock screens, record list/detail/editor, search, reveal/copy, idle timer.
6. **Hardening**: clipboard timeout+ownership check, tamper-fail tests, error hygiene, capability review, Windows packaging.

## Complexity Tracking

> No constitution violations. Table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| (none) | — | — |
