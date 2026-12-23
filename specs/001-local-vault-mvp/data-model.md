# Data Model: SecretBox Local Vault MVP

**Date**: 2026-12-22  
**Source**: `spec.md`, `research.md`, constitution

## Design Rules

- Sensitive record fields are stored only inside encrypted payloads. No plaintext secret
  or user-identifying record field is persisted in clear form.
- Every encrypted blob uses XChaCha20-Poly1305 with a fresh random 24-byte nonce.
- AAD binds ciphertext to context: `vault_id|record_id|record_type|schema_version`.
- SQLite stores encrypted blobs + minimal operational metadata. Frontend never reads SQLite.

## Entities

### 1. VaultMetadata (singleton)

Represents the local vault's cryptographic and schema identity. One row per vault.

| Field | Type (logical) | Required | Notes |
|---|---|---|---|
| `id` | UUID (text) | yes | `vault_id`; stable for vault lifetime; used in AAD |
| `schema_version` | integer | yes | Starts at `1` |
| `kdf_algorithm` | text | yes | `argon2id` |
| `kdf_salt` | bytes (BLOB) | yes | 16-byte random salt |
| `kdf_memory_kib` | integer | yes | Default 65536 |
| `kdf_iterations` | integer | yes | Default 3 |
| `kdf_parallelism` | integer | yes | Default 1 |
| `kdf_output_len` | integer | yes | 32 |
| `wrapped_dek` | bytes (BLOB) | yes | AEAD ciphertext (+tag) of DEK wrapped by KEK |
| `wrapped_dek_nonce` | bytes (BLOB) | yes | 24-byte nonce for DEK wrap |
| `created_at` | integer (unix ms) | yes | creation time |
| `updated_at` | integer (unix ms) | yes | metadata update time (e.g. password change) |

**Validation rules**
- Exactly one metadata row exists for an initialized vault.
- `schema_version` must be supported by the running app.
- KDF params must be within safe bounds (memory >= 19456 KiB, iterations >= 2,
  parallelism >= 1, output_len == 32).

**State transitions**
- `uninitialized` -> `initialized`: on first-run setup (create salt, generate DEK, wrap, persist).
- `initialized` (locked) <-> `initialized` (unlocked): runtime session state only; DB unchanged.
- `initialized` -> `initialized` (rewrapped): master-password change (future) rewraps DEK only.

### 2. PasswordRecord (logical; stored as EncryptedEntry row)

The MVP credential record the user manages.

| Field | Type (logical) | Required | Validation |
|---|---|---|---|
| `id` | UUID (text) | yes | unique record id; used in AAD |
| `entry_type` | text enum | yes | MVP value: `password` |
| `title` | text | yes (non-empty after trim) | max 200 chars |
| `username` | text | no | max 500 chars |
| `password` | text | yes (may be empty? no: allow empty string not useful; require non-empty) | max 10_000 chars |
| `url` | text | no | max 2048 chars; no reachability check |
| `notes` | text | no | max 20_000 chars |
| `tags` | list<text> | no | each tag trimmed, non-empty, max 50 chars; max 20 tags; dedup case-insensitively |
| `created_at` | integer (unix ms) | yes | set on create |
| `updated_at` | integer (unix ms) | yes | updated on edit |

**Sensitive fields (encrypted inside payload)**: `title`, `username`, `password`, `url`,
`notes`, `tags` (all user content encrypted to avoid metadata leakage).

**Stored row shape (`entries` table)**:

| Column | Type | Required | Notes |
|---|---|---|---|
| `id` | TEXT PRIMARY KEY | yes | same as record id |
| `entry_type` | TEXT NOT NULL | yes | `password` |
| `schema_version` | INTEGER NOT NULL | yes | envelope/schema version |
| `nonce` | BLOB NOT NULL | yes | 24-byte random nonce |
| `encrypted_payload` | BLOB NOT NULL | yes | AEAD ciphertext of JSON payload |
| `created_at` | INTEGER NOT NULL | yes | unix ms |
| `updated_at` | INTEGER NOT NULL | yes | unix ms |

**Encrypted payload JSON (plaintext before encryption, never persisted)**:
```json
{
  "title": "...",
  "username": "...",
  "password": "...",
  "url": "...",
  "notes": "...",
  "tags": ["..."]
}
```

**Validation rules**
- `title` required.
- `password` required (non-empty) for MVP password records.
- Unknown fields rejected on write.
- On decrypt, schema version and AAD must match; any mismatch = fail closed.

**State transitions**
- `new` -> `persisted`: create (encrypt + insert).
- `persisted` -> `persisted` (updated): edit (re-encrypt with new nonce + update row).
- `persisted` -> `deleted`: delete (hard delete from DB after confirmation).
- Any state -> `read-failed`: tamper/corruption detected; no plaintext returned.

### 3. VaultSession (runtime only, not persisted)

| Field | Type | Notes |
|---|---|---|
| `vault_id` | UUID | loaded from metadata |
| `dek` | secret bytes (32) | zeroized on lock/drop |
| `unlocked_at` | timestamp | for audit/debug-free internal use |
| `last_activity_at` | timestamp | refreshed on sensitive operations |
| `expires_at` | timestamp | last_activity + 5 minutes |

**State transitions**
- `locked` -> `unlocked`: successful unwrap of DEK with KEK derived from correct master password.
- `unlocked` -> `locked`: manual lock, app exit, inactivity timeout, or explicit session invalidation.
- Wrong password: remains `locked` (no partial session).

### 4. ClipboardCopyEvent (runtime only)

| Field | Type | Notes |
|---|---|---|
| `copied_value_fingerprint` | bytes/hash | used to verify clipboard still owns SecretBox value |
| `expires_at` | timestamp | now + 30s |

Not persisted. No plaintext clipboard value stored longer than needed for the copy call.

## Relationships

- `VaultMetadata (1)` owns `PasswordRecord (0..*)` (by vault context; single-vault MVP).
- `VaultSession (0..1)` references active `VaultMetadata` at runtime.
- `PasswordRecord` has no cross-record relationships in MVP.

## Indexes / Query Notes

- Primary key on `entries.id`.
- Optional index on `entries.entry_type, entries.updated_at` for listing.
- Search is performed in Rust after decrypting records in an unlocked session (case-insensitive
  substring match over title/username/url/notes/tags). This avoids plaintext indexes.

## Migration / Versioning

- `schema_version` stored in `vault_metadata` and per entry row.
- Migrations run forward-only at startup under a transaction.
- MVP ships schema v1 only; future versions add explicit migration steps.
