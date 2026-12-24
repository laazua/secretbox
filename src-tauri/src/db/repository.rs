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
pub struct SpaceRow {
    pub id: String,
    pub schema_version: i64,
    pub name_nonce: Vec<u8>,
    pub encrypted_name: Vec<u8>,
    pub is_default: bool,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone)]
pub struct EntryRow {
    pub id: String,
    pub space_id: String,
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

pub fn list_spaces(conn: &Connection) -> AppResult<Vec<SpaceRow>> {
    let mut stmt = conn.prepare("SELECT id,schema_version,name_nonce,encrypted_name,is_default,created_at,updated_at FROM spaces ORDER BY is_default DESC, created_at ASC")
        .map_err(|_| AppError::storage())?;
    let rows = stmt.query_map([], |r| {
        Ok(SpaceRow { id:r.get(0)?, schema_version:r.get(1)?, name_nonce:r.get(2)?, encrypted_name:r.get(3)?, is_default: r.get::<_, i64>(4)? != 0, created_at:r.get(5)?, updated_at:r.get(6)? })
    }).map_err(|_| AppError::storage())?;
    let mut out = Vec::new();
    for row in rows { out.push(row.map_err(|_| AppError::storage())?); }
    Ok(out)
}

pub fn get_space(conn: &Connection, id: &str) -> AppResult<SpaceRow> {
    let mut stmt = conn.prepare("SELECT id,schema_version,name_nonce,encrypted_name,is_default,created_at,updated_at FROM spaces WHERE id=?1")
        .map_err(|_| AppError::storage())?;
    let row = stmt.query_row(params![id], |r| {
        Ok(SpaceRow { id:r.get(0)?, schema_version:r.get(1)?, name_nonce:r.get(2)?, encrypted_name:r.get(3)?, is_default: r.get::<_, i64>(4)? != 0, created_at:r.get(5)?, updated_at:r.get(6)? })
    }).optional().map_err(|_| AppError::storage())?;
    row.ok_or_else(AppError::not_found)
}

pub fn insert_space(conn: &Connection, s: &SpaceRow) -> AppResult<()> {
    conn.execute(
        "INSERT INTO spaces (id,schema_version,name_nonce,encrypted_name,is_default,created_at,updated_at) VALUES (?1,?2,?3,?4,?5,?6,?7)",
        params![s.id,s.schema_version,s.name_nonce,s.encrypted_name, if s.is_default {1i64} else {0i64}, s.created_at,s.updated_at],
    ).map_err(|_| AppError::storage())?;
    Ok(())
}

pub fn update_space(conn: &Connection, s: &SpaceRow) -> AppResult<()> {
    let changed = conn.execute(
        "UPDATE spaces SET schema_version=?2,name_nonce=?3,encrypted_name=?4,is_default=?5,updated_at=?6 WHERE id=?1",
        params![s.id,s.schema_version,s.name_nonce,s.encrypted_name, if s.is_default {1i64} else {0i64}, s.updated_at],
    ).map_err(|_| AppError::storage())?;
    if changed == 0 { return Err(AppError::not_found()); }
    Ok(())
}

pub fn delete_space(conn: &Connection, id: &str) -> AppResult<()> {
    let changed = conn.execute("DELETE FROM spaces WHERE id=?1", params![id]).map_err(|_| AppError::storage())?;
    if changed == 0 { return Err(AppError::not_found()); }
    Ok(())
}

pub fn count_spaces(conn: &Connection) -> AppResult<i64> {
    conn.query_row("SELECT COUNT(*) FROM spaces", [], |r| r.get(0)).map_err(|_| AppError::storage())
}

pub fn count_entries_in_space(conn: &Connection, space_id: &str) -> AppResult<i64> {
    conn.query_row("SELECT COUNT(*) FROM entries WHERE space_id=?1", params![space_id], |r| r.get(0)).map_err(|_| AppError::storage())
}

pub fn insert_entry(conn: &Connection, e: &EntryRow) -> AppResult<()> {
    conn.execute(
        "INSERT INTO entries (id,space_id,entry_type,schema_version,nonce,encrypted_payload,created_at,updated_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8)",
        params![e.id,e.space_id,e.entry_type,e.schema_version,e.nonce,e.encrypted_payload,e.created_at,e.updated_at],
    ).map_err(|_| AppError::storage())?;
    Ok(())
}

pub fn update_entry(conn: &Connection, e: &EntryRow) -> AppResult<()> {
    let changed = conn.execute(
        "UPDATE entries SET space_id=?2,entry_type=?3,schema_version=?4,nonce=?5,encrypted_payload=?6,updated_at=?7 WHERE id=?1",
        params![e.id,e.space_id,e.entry_type,e.schema_version,e.nonce,e.encrypted_payload,e.updated_at],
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
    let mut stmt = conn.prepare("SELECT id,space_id,entry_type,schema_version,nonce,encrypted_payload,created_at,updated_at FROM entries WHERE id=?1")
        .map_err(|_| AppError::storage())?;
    let row = stmt.query_row(params![id], |r| {
        Ok(EntryRow { id:r.get(0)?, space_id:r.get::<_, Option<String>>(1)?.unwrap_or_default(), entry_type:r.get(2)?, schema_version:r.get(3)?, nonce:r.get(4)?, encrypted_payload:r.get(5)?, created_at:r.get(6)?, updated_at:r.get(7)? })
    }).optional().map_err(|_| AppError::storage())?;
    row.ok_or_else(AppError::not_found)
}

pub fn list_entries_by_space(conn: &Connection, space_id: &str) -> AppResult<Vec<EntryRow>> {
    let mut stmt = conn.prepare("SELECT id,space_id,entry_type,schema_version,nonce,encrypted_payload,created_at,updated_at FROM entries WHERE space_id=?1 ORDER BY updated_at DESC")
        .map_err(|_| AppError::storage())?;
    let rows = stmt.query_map(params![space_id], |r| {
        Ok(EntryRow { id:r.get(0)?, space_id:r.get::<_, Option<String>>(1)?.unwrap_or_default(), entry_type:r.get(2)?, schema_version:r.get(3)?, nonce:r.get(4)?, encrypted_payload:r.get(5)?, created_at:r.get(6)?, updated_at:r.get(7)? })
    }).map_err(|_| AppError::storage())?;
    let mut out = Vec::new();
    for row in rows { out.push(row.map_err(|_| AppError::storage())?); }
    Ok(out)
}

pub fn backfill_entries_space(conn: &Connection, space_id: &str) -> AppResult<()> {
    conn.execute("UPDATE entries SET space_id=?1 WHERE space_id IS NULL OR space_id=''", params![space_id])
        .map_err(|_| AppError::storage())?;
    Ok(())
}
