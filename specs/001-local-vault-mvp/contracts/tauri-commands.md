# Contract: Tauri Commands (Frontend <-> Rust)

**Date**: 2026-12-22  
**Scope**: MVP vault lifecycle + password record management + clipboard copy.  
**Rule**: Frontend calls these commands via Tauri IPC only. No direct DB access. No
long-lived keys returned to frontend.

## Common Conventions

- **Result shape**: every command returns `Result<SuccessPayload, AppError>`.
- **AppError**:
  ```json
  { "code": "STRING_CODE", "message": "Non-sensitive human message" }
  ```
- **No secrets in errors**: no passwords, keys, SQL, stack traces, or ciphertext.
- **Auth gate**: commands marked `Requires unlock = yes` MUST fail with
  `VAULT_LOCKED` when vault is not unlocked or session expired.
- **Auto-lock enforcement**: every unlock-required command checks session expiry
  (now > last_activity + 5 min). On expiry, backend locks (zeroizes DEK) and returns
  `VAULT_LOCKED`.
- **Activity refresh**: successful unlock-required commands refresh `last_activity_at`.
- **Input validation**: all inputs validated before use (lengths, required fields,
  UUID format, enum values).

## Error Codes (MVP)

| Code | Meaning |
|---|---|
| `VAULT_NOT_INITIALIZED` | No vault exists yet |
| `VAULT_ALREADY_INITIALIZED` | Setup attempted when vault exists |
| `VAULT_LOCKED` | Operation requires unlocked vault / session expired |
| `INVALID_MASTER_PASSWORD` | Wrong master password (generic) |
| `PASSWORD_POLICY_VIOLATION` | Master password does not meet policy (e.g. < 10 chars) |
| `PASSWORD_CONFIRMATION_MISMATCH` | Setup confirmation mismatch |
| `VALIDATION_ERROR` | Invalid input fields |
| `NOT_FOUND` | Record not found |
| `CRYPTO_ERROR` | Encryption/decryption/integrity failure (generic, no details) |
| `STORAGE_ERROR` | Local storage failure (generic) |
| `CLIPBOARD_ERROR` | Clipboard operation failed |
| `INTERNAL_ERROR` | Unexpected internal failure (generic) |

## Commands

### 1) `get_vault_status`

- **Purpose**: Determine initial UI route.
- **Requires unlock**: no
- **Input**: none
- **Output**:
  ```json
  {
    "exists": true,
    "unlocked": false,
    "autoLockTimeoutSeconds": 300
  }
  ```
- **Errors**: `STORAGE_ERROR`, `INTERNAL_ERROR`

### 2) `create_vault`

- **Purpose**: First-run vault creation.
- **Requires unlock**: no (but vault must not exist)
- **Input**:
  ```json
  {
    "masterPassword": "string",
    "masterPasswordConfirm": "string"
  }
  ```
- **Output**:
  ```json
  { "created": true, "unlocked": true }
  ```
- **Rules**:
  - Reject if vault exists (`VAULT_ALREADY_INITIALIZED`).
  - Reject if confirmation mismatch.
  - Reject if password length < 10 (`PASSWORD_POLICY_VIOLATION`).
  - Generate vault_id, salt, DEK; derive KEK; wrap DEK; persist metadata atomically.
  - On success, session is unlocked.
- **Errors**: `VAULT_ALREADY_INITIALIZED`, `PASSWORD_CONFIRMATION_MISMATCH`,
  `PASSWORD_POLICY_VIOLATION`, `STORAGE_ERROR`, `CRYPTO_ERROR`, `INTERNAL_ERROR`

### 3) `unlock_vault`

- **Purpose**: Unlock existing vault.
- **Requires unlock**: no (vault must exist)
- **Input**:
  ```json
  { "masterPassword": "string" }
  ```
- **Output**:
  ```json
  { "unlocked": true }
  ```
- **Rules**:
  - Reject if vault missing (`VAULT_NOT_INITIALIZED`).
  - Derive KEK, attempt unwrap/verify; on failure return `INVALID_MASTER_PASSWORD`.
  - Apply progressive delay on repeated failures (backend-enforced): first failure has no
    mandatory extra delay; subsequent consecutive failures apply increasing delay (e.g.
    1s, 2s, 4s, 8s...) capped at 30s; counter resets after successful unlock.
  - On success, store DEK in session, set activity timestamps.
- **Errors**: `VAULT_NOT_INITIALIZED`, `INVALID_MASTER_PASSWORD`, `STORAGE_ERROR`,
  `CRYPTO_ERROR`, `INTERNAL_ERROR`

### 4) `lock_vault`

- **Purpose**: Manual/automatic lock.
- **Requires unlock**: no (idempotent)
- **Input**: none
- **Output**:
  ```json
  { "locked": true }
  ```
- **Rules**: Zeroize DEK and clear session. Safe to call when already locked.
- **Errors**: `INTERNAL_ERROR`

### 5) `list_password_records`

- **Purpose**: List records for display/search.
- **Requires unlock**: yes
- **Input**:
  ```json
  { "query": "optional string" }
  ```
- **Output**:
  ```json
  {
    "records": [
      {
        "id": "uuid",
        "title": "string",
        "username": "string",
        "password": "string",
        "url": "string",
        "notes": "string",
        "tags": ["string"],
        "createdAt": 0,
        "updatedAt": 0
      }
    ]
  }
  ```
- **Rules**:
  - Decrypt records in Rust; never query plaintext in SQL.
  - If `query` is non-empty, case-insensitive substring match across title, username,
    url, notes, tags. Empty query returns all.
  - Sort by `updatedAt` desc (stable, predictable).
  - `password` is returned for detail/reveal UX; frontend MUST mask by default and MUST
    not persist it.
- **Errors**: `VAULT_LOCKED`, `CRYPTO_ERROR`, `STORAGE_ERROR`, `INTERNAL_ERROR`

### 6) `get_password_record`

- **Purpose**: Fetch one record.
- **Requires unlock**: yes
- **Input**:
  ```json
  { "id": "uuid" }
  ```
- **Output**:
  ```json
  { "record": { /* same shape as list item */ } }
  ```
- **Errors**: `VAULT_LOCKED`, `NOT_FOUND`, `VALIDATION_ERROR`, `CRYPTO_ERROR`,
  `STORAGE_ERROR`, `INTERNAL_ERROR`

### 7) `create_password_record`

- **Purpose**: Create a new password record.
- **Requires unlock**: yes
- **Input**:
  ```json
  {
    "title": "string",
    "username": "string",
    "password": "string",
    "url": "string",
    "notes": "string",
    "tags": ["string"]
  }
  ```
- **Output**:
  ```json
  { "record": { /* created record */ } }
  ```
- **Rules**:
  - Validate: title required (trimmed non-empty, <=200), password required (non-empty,
    <=10000), username/url/notes/tags within limits.
  - Normalize tags (trim, drop empty, dedupe case-insensitively, max 20).
  - Generate record id, timestamps, fresh nonce; encrypt payload; insert.
- **Errors**: `VAULT_LOCKED`, `VALIDATION_ERROR`, `CRYPTO_ERROR`, `STORAGE_ERROR`,
  `INTERNAL_ERROR`

### 8) `update_password_record`

- **Purpose**: Edit existing record.
- **Requires unlock**: yes
- **Input**:
  ```json
  {
    "id": "uuid",
    "title": "string",
    "username": "string",
    "password": "string",
    "url": "string",
    "notes": "string",
    "tags": ["string"]
  }
  ```
- **Output**:
  ```json
  { "record": { /* updated record */ } }
  ```
- **Rules**: Same validation as create. Re-encrypt with new nonce. Update `updated_at`.
  Fails if record missing.
- **Errors**: `VAULT_LOCKED`, `NOT_FOUND`, `VALIDATION_ERROR`, `CRYPTO_ERROR`,
  `STORAGE_ERROR`, `INTERNAL_ERROR`

### 9) `delete_password_record`

- **Purpose**: Delete a record (after UI confirmation).
- **Requires unlock**: yes
- **Input**:
  ```json
  { "id": "uuid" }
  ```
- **Output**:
  ```json
  { "deleted": true }
  ```
- **Rules**: Hard delete row. Idempotent delete may return NOT_FOUND (preferred explicit).
- **Errors**: `VAULT_LOCKED`, `NOT_FOUND`, `VALIDATION_ERROR`, `STORAGE_ERROR`,
  `INTERNAL_ERROR`

### 10) `copy_password_to_clipboard`

- **Purpose**: Copy a record password to clipboard with safe auto-clear.
- **Requires unlock**: yes
- **Input**:
  ```json
  { "recordId": "uuid" }
  ```
- **Output**:
  ```json
  { "copied": true, "clearAfterSeconds": 30 }
  ```
- **Rules**:
  - Backend reads/decrypts password for the record; copies to clipboard.
  - Backend schedules clear after 30s. Clear only if clipboard content still equals the
    copied value (or equivalent ownership check). Never clear unrelated content.
  - Frontend does not need to receive the password for copy.
- **Errors**: `VAULT_LOCKED`, `NOT_FOUND`, `VALIDATION_ERROR`, `CLIPBOARD_ERROR`,
  `CRYPTO_ERROR`, `STORAGE_ERROR`, `INTERNAL_ERROR`

## Frontend DTO Notes

- `PasswordRecordDto` fields are strings/lists/timestamps only; no key material.
- Frontend masks `password` by default and reveals only on explicit user action.
- Frontend clears any in-memory revealed/copied state on lock, navigation away, or dialog close.
- Frontend idle timer calls `lock_vault` after 5 minutes of no user activity; backend is
  the authority for expiry.

## Explicitly Not Exposed (MVP)

- No raw SQL command.
- No file-path read/write command.
- No command returning DEK/KEK/salt/wrapped key material.
- No export/import/backup command in MVP contract (future phases).
- No master-password change command in MVP (architecture supports it).
