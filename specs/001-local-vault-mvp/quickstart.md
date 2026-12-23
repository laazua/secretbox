# Quickstart / Validation Guide: SecretBox Local Vault MVP

**Date**: 2026-12-22  
**Feature**: `specs/001-local-vault-mvp/`  
**Goal**: Run and validate the MVP end-to-end on Windows.

## Prerequisites

- Windows 10/11 (x64) development machine.
- Rust stable toolchain (MSVC target) installed via rustup.
- Node.js LTS + pnpm.
- Tauri 2 prerequisites for Windows (Microsoft Visual Studio C++ Build Tools, WebView2 runtime).
- NSIS (for installer bundling) when producing release installer.

Verify:
```powershell
rustc --version
cargo --version
node --version
pnpm --version
```

## Setup

```powershell
pnpm install
```

(First implementation creates `package.json`, `src-tauri/`, and frontend scaffold per plan.)

## Run (Development)

```powershell
pnpm tauri dev
```

Expected: SecretBox desktop window opens. On first run it shows the vault setup screen.

## Automated Tests

Frontend:
```powershell
pnpm test
pnpm lint
pnpm typecheck
```

Rust:
```powershell
cargo test --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml -- -D warnings
```

## Manual Acceptance Validation

### A. First-run vault creation
1. Start app with no existing app-data vault.
2. Enter master password shorter than 10 chars -> setup blocked with clear message.
3. Enter mismatched confirmation -> setup blocked.
4. Enter valid master password (>=10 chars) + matching confirmation -> vault created, app unlocked.

Expected: user lands in empty vault view; no crash; no secret shown in logs.

### B. Unlock / wrong password / restart
1. Create a record (see C).
2. Lock vault manually -> record list/content inaccessible.
3. Close and relaunch app.
4. Enter wrong master password -> unlock denied, no records shown.
5. Enter correct master password -> unlock succeeds.

Expected: wrong password never reveals data; correct password restores access.

### B2. Exit lock
1. Unlock vault.
2. Close app window / exit process.
3. Relaunch app.

Expected: vault requires master password; no record content is shown before unlock.

### C. Record CRUD + persistence
1. Unlock vault.
2. Create record: title `GitHub`, username `alice`, password `S3cret!value`, URL `https://github.com`, notes `personal`, tags `dev,personal`.
3. Confirm list shows record; password is masked by default.
4. Reveal password explicitly -> visible; hide/collapse -> masked.
5. Edit title/password -> save -> updated values shown.
6. Close app, relaunch, unlock -> record still present with updated values.
7. Delete record and confirm -> record removed.

Expected: CRUD works only when unlocked; saved data survives restart.

### D. Search
1. Create 3 records with distinct titles/usernames/tags.
2. Search by title fragment, username, URL, note text, and tag.

Expected: matching records shown, non-matching hidden; empty search shows all; no-match shows empty state.

### E. Clipboard copy safety
1. Copy a record password.
2. Paste within 30s -> pasted value equals the record password.
3. Wait >30s without copying anything else -> paste yields empty/cleared clipboard (platform-dependent empty value).
4. Copy a record password again, then immediately copy different text.
5. Wait >30s -> the different text remains.

Expected: auto-clear only when clipboard still contains SecretBox-copied value.

### F. Auto-lock
1. Unlock vault.
2. Leave app idle for 5 minutes.
3. Attempt to view/copy/edit.

Expected: vault is locked; action requires unlock. README/in-app About text states “auto-lock: 5 minutes inactivity (fixed)”.

### F2. OS suspend/session lock (where supported)
1. Unlock vault.
2. Lock Windows session or put system to sleep/hibernate.
3. Resume and attempt to view/copy/edit.

Expected: vault is locked (or next sensitive operation is denied by backend lock/expiry if event was missed).

### G. Security checks (local storage)
1. Save a known password value (e.g., `S3cret!value`).
2. Inspect `secretbox.db` in app data dir with a binary/text search.

```powershell
# Example check (PowerShell) - should find no match
Select-String -Path "$env:APPDATA\com.secretbox.app\secretbox.db" -Pattern "S3cret!value" -SimpleMatch
```

Expected: no plaintext password match. (Path/identifier confirmed during implementation.)

### H. Tamper / corruption
1. Close app.
2. Backup DB file.
3. Modify bytes in `entries.encrypted_payload` or `nonce` for a record.
4. Relaunch, unlock, attempt to read record.

Expected: read fails safely with non-sensitive error; no plaintext returned; app remains usable.

### I. Locked-state access control
1. Lock vault.
2. Attempt record list/get/create/update/delete/copy via UI.

Expected: all denied until unlock.

### J. Frontend persistent storage check
1. After create/unlock/CRUD/copy flows, inspect webview persistent storage (localStorage/sessionStorage/IndexedDB).
2. Search for master password, record passwords, and key material.

Expected: no secrets/master password/record passwords/keys persisted in frontend storage.

## Build (Windows)

```powershell
pnpm tauri build
```

Expected: NSIS installer artifact produced under `src-tauri/target/release/bundle/`.

## Validation Evidence to Capture

- Test command outputs (Vitest + cargo test/clippy).
- Screenshot/notes for setup/unlock/lock/CRUD/search/copy flows.
- DB plaintext search result (no matches).
- Tamper test result (safe failure).
- Clipboard 30s unchanged/changed cases.

## Validation Evidence (fill during manual run)

- Date/Env: 2026-12-23，Windows 手工验收（便携版 exe）
- `cargo test`: PASS（用户报告）
- `pnpm lint`: PASS（用户报告）
- `pnpm test`: PASS（用户报告）
- `pnpm build`: PASS (2026-12-23, local)
- `pnpm tauri dev`: GUI 手工验收已执行（Windows）

| Case | Result (PASS/FAIL) | Notes |
|---|---|---|
| A. First-run vault creation | PASS |  |
| B. Unlock/wrong password/restart | PASS |  |
| B2. Exit lock | PASS |  |
| C. Record CRUD + persistence | PASS | 发现问题：标签输入框无法输入英文逗号（已修复代码，需回归） |
| D. Search | PASS |  |
| E. Clipboard copy safety | PASS |  |
| F. Auto-lock (5 min) | PASS |  |
| F2. OS suspend/session lock | FAIL | Windows 会话锁定/睡眠/休眠后未按预期锁定；T056 未完整实现 |
| G. No plaintext in DB | PASS |  |
| H. Tamper/corruption | PASS |  |
| I. Locked-state access control | PASS |  |
| J. Frontend persistent storage check | PASS |  |
