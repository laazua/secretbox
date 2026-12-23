use rusqlite::{params, Connection, OptionalExtension};
use crate::errors::{AppError, AppResult};

#[derive(Debug, Clone)]
pub struct VaultMetaRow {
    pub id: String,
    pub schema_version: i64,
    pub kdf_algorithm: String,
    pub kdf_salt: Vec<u8>,
    pub kdf_memory_kib: i64,
    pub kdf_iterations: i64,
    pub kdf_parallelism: i64,
    pub kdf_output_len: i64,
    pub wrapped_dek: Vec<u8>,
    pub wrapped_dek_nonce: Vec<u8>,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone)]
pub struct EntryRow {
    pub id: String,
    pub entry_type: String,
    pub schema_version: i64,
    pub nonce: Vec<u8>,
    pub encrypted_payload: Vec<u8>,
    pub created_at: i64,
    pub updated_at: i64,
}

pub fn get_vault_meta(conn: &Connection) -> AppResult<Option<VaultMetaRow>> {
    let mut stmt = conn.prepare("SELECT id,schema_version,kdf_algorithm,kdf_salt,kdf_memory_kib,kdf_iterations,kdf_parallelism,kdf_output_len,wrapped_dek,wrapped_dek_nonce,created_at,updated_at FROM vault_metadata LIMIT 1")
        .map_err(|_| AppError::storage())?;
    let row = stmt.query_row([], |r| {
        Ok(VaultMetaRow {
            id: r.get(0)?, schema_version: r.get(1)?, kdf_algorithm: r.get(2)?, kdf_salt: r.get(3)?,
            kdf_memory_kib: r.get(4)?, kdf_iterations: r.get(5)?, kdf_parallelism: r.get(6)?, kdf_output_len: r.get(7)?,
            wrapped_dek: r.get(8)?, wrapped_dek_nonce: r.get(9)?, created_at: r.get(10)?, updated_at: r.get(11)?,
        })
    }).optional().map_err(|_| AppError::storage())?;
    Ok(row)
}

pub fn insert_vault_meta(conn: &Connection, m: &VaultMetaRow) -> AppResult<()> {
    conn.execute(
        "INSERT INTO vault_metadata (id,schema_version,kdf_algorithm,kdf_salt,kdf_memory_kib,kdf_iterations,kdf_parallelism,kdf_output_len,wrapped_dek,wrapped_dek_nonce,created_at,updated_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)",
        params![m.id,m.schema_version,m.kdf_algorithm,m.kdf_salt,m.kdf_memory_kib,m.kdf_iterations,m.kdf_parallelism,m.kdf_output_len,m.wrapped_dek,m.wrapped_dek_nonce,m.created_at,m.updated_at],
    ).map_err(|_| AppError::storage())?;
    Ok(())
}

pub fn insert_entry(conn: &Connection, e: &EntryRow) -> AppResult<()> {
    conn.execute(
        "INSERT INTO entries (id,entry_type,schema_version,nonce,encrypted_payload,created_at,updated_at) VALUES (?1,?2,?3,?4,?5,?6,?7)",
        params![e.id,e.entry_type,e.schema_version,e.nonce,e.encrypted_payload,e.created_at,e.updated_at],
    ).map_err(|_| AppError::storage())?;
    Ok(())
}

pub fn update_entry(conn: &Connection, e: &EntryRow) -> AppResult<()> {
    let changed = conn.execute(
        "UPDATE entries SET entry_type=?2,schema_version=?3,nonce=?4,encrypted_payload=?5,updated_at=?6 WHERE id=?1",
        params![e.id,e.entry_type,e.schema_version,e.nonce,e.encrypted_payload,e.updated_at],
    ).map_err(|_| AppError::storage())?;
    if changed == 0 { return Err(AppError::not_found()); }
    Ok(())
}

pub fn delete_entry(conn: &Connection, id: &str) -> AppResult<()> {
    let changed = conn.execute("DELETE FROM entries WHERE id=?1", params![id]).map_err(|_| AppError::storage())?;
    if changed == 0 { return Err(AppError::not_found()); }
    Ok(())
}

pub fn get_entry(conn: &Connection, id: &str) -> AppResult<EntryRow> {
    let mut stmt = conn.prepare("SELECT id,entry_type,schema_version,nonce,encrypted_payload,created_at,updated_at FROM entries WHERE id=?1")
        .map_err(|_| AppError::storage())?;
    let row = stmt.query_row(params![id], |r| {
        Ok(EntryRow { id:r.get(0)?, entry_type:r.get(1)?, schema_version:r.get(2)?, nonce:r.get(3)?, encrypted_payload:r.get(4)?, created_at:r.get(5)?, updated_at:r.get(6)? })
    }).optional().map_err(|_| AppError::storage())?;
    row.ok_or_else(AppError::not_found)
}

pub fn list_entries(conn: &Connection) -> AppResult<Vec<EntryRow>> {
    let mut stmt = conn.prepare("SELECT id,entry_type,schema_version,nonce,encrypted_payload,created_at,updated_at FROM entries ORDER BY updated_at DESC")
        .map_err(|_| AppError::storage())?;
    let rows = stmt.query_map([], |r| {
        Ok(EntryRow { id:r.get(0)?, entry_type:r.get(1)?, schema_version:r.get(2)?, nonce:r.get(3)?, encrypted_payload:r.get(4)?, created_at:r.get(5)?, updated_at:r.get(6)? })
    }).map_err(|_| AppError::storage())?;
    let mut out = Vec::new();
    for row in rows { out.push(row.map_err(|_| AppError::storage())?); }
    Ok(out)
}
