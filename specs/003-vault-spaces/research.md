# Research: Vault Spaces

## Decision 1: Data model shape
- **Decision**: Add `spaces` table and `entries.space_id` (NOT NULL after migration). Each record belongs to exactly one space.
- **Rationale**: Matches spec; simple query/filter semantics; easy migration.
- **Alternatives considered**: Tags/folders many-to-many (over-scope), separate DB per space (breaks single-vault model).

## Decision 2: Space name protection
- **Decision**: Store space name encrypted with vault DEK (XChaCha20-Poly1305) using AAD bound to `vault_id|space_id|space|schema_version`; keep only id/timestamps/default flag/plain structural fields as needed.
- **Rationale**: Avoids leaking user project/type names in plaintext DB; consistent with existing record encryption.
- **Alternatives considered**: Plaintext name (metadata leak), hashing (not recoverable for display).

## Decision 3: Migration
- **Decision**: Transactional migration: create `spaces` if missing; add `space_id` to `entries` if missing; create default space when vault has no spaces; assign existing entries with NULL/empty space_id to default space.
- **Rationale**: Preserves pre-upgrade records (SC-002) and is idempotent.
- **Alternatives considered**: Manual migration (error-prone), destructive reset (unacceptable).

## Decision 4: Deletion rule
- **Decision**: Block deletion when space has records; also block deleting last remaining space.
- **Rationale**: Spec FR-010 + prevents no-space state.
- **Alternatives considered**: Move records to default (not chosen by clarification), cascade delete (unsafe).

## Decision 5: Search scope
- **Decision**: Keep search in-memory but only over records loaded for selected space.
- **Rationale**: Matches spec FR-009 and current architecture.
- **Alternatives considered**: Cross-space search (out of scope).
