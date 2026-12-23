use rusqlite::Connection;
use crate::errors::{AppError, AppResult};

pub fn migrate(conn: &Connection) -> AppResult<()> {
    conn.execute_batch(
        "BEGIN;
         CREATE TABLE IF NOT EXISTS vault_metadata (
            id TEXT PRIMARY KEY,
            schema_version INTEGER NOT NULL,
            kdf_algorithm TEXT NOT NULL,
            kdf_salt BLOB NOT NULL,
            kdf_memory_kib INTEGER NOT NULL,
            kdf_iterations INTEGER NOT NULL,
            kdf_parallelism INTEGER NOT NULL,
            kdf_output_len INTEGER NOT NULL,
            wrapped_dek BLOB NOT NULL,
            wrapped_dek_nonce BLOB NOT NULL,
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL
         );
         CREATE TABLE IF NOT EXISTS entries (
            id TEXT PRIMARY KEY,
            entry_type TEXT NOT NULL,
            schema_version INTEGER NOT NULL,
            nonce BLOB NOT NULL,
            encrypted_payload BLOB NOT NULL,
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL
         );
         CREATE INDEX IF NOT EXISTS idx_entries_type_updated ON entries(entry_type, updated_at DESC);
         COMMIT;"
    ).map_err(|_| AppError::storage())?;
    Ok(())
}
