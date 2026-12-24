# Implementation Plan: Vault Spaces

**Branch**: `003-vault-spaces` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/003-vault-spaces/spec.md`

## Summary

Add user-managed Spaces to organize password records by project/type. Introduce a `spaces` entity, associate each record with exactly one space, migrate existing records into a default space, and update Rust commands/UI to filter and manage records per selected space while preserving existing security invariants.

## Technical Context

**Language/Version**: Rust 1.75+ (backend), TypeScript 5.x + React 18 (frontend)  
**Primary Dependencies**: Tauri 2, rusqlite, argon2, chacha20poly1305, zeroize, serde, uuid, existing Tailwind/React stack  
**Storage**: Local SQLite (`secretbox.db`) with encrypted record payloads; new spaces table + record space association (migration required)  
**Testing**: `cargo test` (Rust unit/integration), `pnpm test` (Vitest/RTL), `pnpm lint`, manual quickstart  
**Target Platform**: Windows desktop (Tauri/WebView2), portable exe  
**Project Type**: Desktop app (Tauri backend + React frontend)  
**Performance Goals**: Space switch/list feels immediate for typical local vault sizes (<10k records)  
**Constraints**: Offline-only; no plaintext secrets; no new permissions beyond existing; preserve lock/clipboard/auto-lock behavior; migration must not lose data; non-empty space deletion blocked  
**Scale/Scope**: Single-vault local DB; small number of spaces; existing password-record MVP

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Local-Only**: PASS. No network/sync.
- **II. Security-First**: PASS. Space names stored encrypted (DEK + AAD) or as minimal metadata; record payload encryption unchanged; migration uses transactions.
- **III. Tauri + React + Rust**: PASS. Existing stack only.
- **IV. Minimal Attack Surface**: PASS. No new plugins/permissions; only new Tauri commands.
- **V. Tests Required**: PASS. Add Rust tests for migration/space CRUD/record-space scoping; update frontend tests.
- **VI. Simplicity**: PASS. One-space-per-record model; no tags overhaul, no cross-space search.

Post-design re-check: PASS.

## Project Structure

### Documentation (this feature)

```text
specs/003-vault-spaces/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── tauri-commands.md
└── tasks.md
```

### Source Code (repository root)

```text
src-tauri/src/
├── db/
│   ├── migrations.rs        # add spaces table + entries.space_id migration
│   └── repository.rs        # space CRUD + record queries by space
├── models/
│   ├── record.rs            # add space_id
│   └── space.rs             # new
├── services/
│   ├── record_service.rs    # scope by space, move record
│   └── space_service.rs     # new
├── commands/
│   ├── records.rs           # space-aware list/create/update
│   └── spaces.rs            # new
└── lib.rs                   # register commands

src/
├── app/App.tsx              # space UI + filtering
├── lib/tauri.ts             # new commands
└── types/vault.ts           # Space type, spaceId on record
```

**Structure Decision**: Extend existing single desktop project; no new crates/packages.

## Complexity Tracking

> No constitution violations.
