# Data Model: Vault Spaces

## Space

| Field | Type/Constraint | Notes |
|---|---|---|
| id | TEXT PK (UUID) | Unique |
| schema_version | INTEGER NOT NULL | Envelope/schema version |
| name_nonce | BLOB NOT NULL | 24-byte nonce |
| encrypted_name | BLOB NOT NULL | Encrypted JSON/string payload `{name}` |
| is_default | INTEGER NOT NULL (0/1) | At least one space exists; default used for migration |
| created_at | INTEGER NOT NULL | ms epoch |
| updated_at | INTEGER NOT NULL | ms epoch |

**Validation**:
- name required, trimmed, 1..100 chars
- unique within vault (case-insensitive) after decryption/normalization

## PasswordRecord (updated)

Existing fields remain. Add:

| Field | Type/Constraint | Notes |
|---|---|---|
| space_id | TEXT NOT NULL FK->spaces.id | Exactly one space per record |

Encrypted payload remains full-record payload; `space_id` is stored as a column for filtering/scoping (metadata). (If later tightened, can move into payload, but migration/filtering simpler this way.)

## State transitions

- **Create space**: insert space row.
- **Rename space**: re-encrypt name with new nonce, update updated_at.
- **Delete space**: allowed only when no records reference it and not last remaining space.
- **Create record**: requires existing space_id.
- **Move record**: update record space_id.

## Migration

1. Create `spaces` table.
2. Add `space_id` column to `entries` (nullable during migration).
3. Ensure one default space exists.
4. Set `entries.space_id = default_space.id` where NULL/empty.
5. Enforce non-null at application level (and/or rebuild table in later hardening migration).
