use rusqlite::{Connection, OptionalExtension};
use crate::errors::{AppError, AppResult};

fn has_column(conn: &Connection, table: &str, col: &str) -> AppResult<bool> {
    let mut stmt = conn
        .prepare(&format!("PRAGMA table_info({table})"))
        .map_err(|_| AppError::storage())?;
    let mut rows = stmt.query([]).map_err(|_| AppError::storage())?;
    while let Some(row) = rows.next().map_err(|_| AppError::storage())? {
        let name: String = row.get(1).map_err(|_| AppError::storage())?;
        if name == col { return Ok(true); }
    }
    Ok(false)
}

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
         CREATE TABLE IF NOT EXISTS spaces (
            id TEXT PRIMARY KEY,
            schema_version INTEGER NOT NULL,
            name_nonce BLOB NOT NULL,
            encrypted_name BLOB NOT NULL,
            is_default INTEGER NOT NULL DEFAULT 0,
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL
         );
         COMMIT;"
    ).map_err(|_| AppError::storage())?;

    if !has_column(conn, "entries", "space_id")? {
        conn.execute("ALTER TABLE entries ADD COLUMN space_id TEXT", [])
            .map_err(|_| AppError::storage())?;
    }
    conn.execute("CREATE INDEX IF NOT EXISTS idx_entries_space_updated ON entries(space_id, updated_at DESC)", [])
        .map_err(|_| AppError::storage())?;
    Ok(())
}
