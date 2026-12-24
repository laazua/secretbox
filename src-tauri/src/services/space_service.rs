use rusqlite::Connection;
use uuid::Uuid;

use crate::crypto::envelope::{aad_space, decrypt_payload, encrypt_payload};
use crate::db::repository::{self, SpaceRow};
use crate::errors::{AppError, AppResult};
use crate::models::space::SpaceDto;
use crate::state::AppState;

const SCHEMA_VERSION: i64 = 1;
pub const DEFAULT_SPACE_NAME: &str = "默认空间";

fn now_ms() -> i64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_millis() as i64
}

fn validate_name(name: &str) -> AppResult<String> {
    let n = name.trim().to_string();
    if n.is_empty() { return Err(AppError::validation("Space name is required.")); }
    if n.chars().count() > 100 { return Err(AppError::validation("Space name is too long.")); }
    Ok(n)
}

fn decrypt_name(row: &SpaceRow, state: &AppState) -> AppResult<String> {
    let session = state.session.as_ref().ok_or_else(AppError::vault_locked)?;
    let nonce: [u8; 24] = row.name_nonce.as_slice().try_into().map_err(|_| AppError::crypto())?;
    let aad = aad_space(&session.vault_id, &row.id, row.schema_version);
    let plain = decrypt_payload(&session.dek, &row.encrypted_name, &nonce, &aad)?;
    let name = String::from_utf8(plain).map_err(|_| AppError::crypto())?;
    Ok(name)
}

fn row_to_dto(row: &SpaceRow, state: &AppState, record_count: i64) -> AppResult<SpaceDto> {
    Ok(SpaceDto {
        id: row.id.clone(),
        name: decrypt_name(row, state)?,
        is_default: row.is_default,
        created_at: row.created_at,
        updated_at: row.updated_at,
        record_count,
    })
}

fn ensure_unique_name(conn: &Connection, state: &AppState, name: &str, exclude_id: Option<&str>) -> AppResult<()> {
    let needle = name.to_lowercase();
    for row in repository::list_spaces(conn)? {
        if exclude_id.map(|id| id == row.id).unwrap_or(false) { continue; }
        let existing = decrypt_name(&row, state)?;
        if existing.to_lowercase() == needle {
            return Err(AppError::validation("Space name already exists."));
        }
    }
    Ok(())
}

pub fn ensure_default_space(conn: &Connection, state: &mut AppState) -> AppResult<SpaceRow> {
    state.ensure_unlocked()?;
    let spaces = repository::list_spaces(conn)?;
    if let Some(default) = spaces.iter().find(|s| s.is_default).cloned() {
        repository::backfill_entries_space(conn, &default.id)?;
        return Ok(default);
    }
    if let Some(first) = spaces.first().cloned() {
        repository::backfill_entries_space(conn, &first.id)?;
        return Ok(first);
    }
    let (vault_id, dek) = {
        let session = state.session.as_ref().ok_or_else(AppError::vault_locked)?;
        (session.vault_id.clone(), session.dek.clone())
    };
    let id = Uuid::new_v4().to_string();
    let now = now_ms();
    let aad = aad_space(&vault_id, &id, SCHEMA_VERSION);
    let (encrypted_name, nonce) = encrypt_payload(&dek, DEFAULT_SPACE_NAME.as_bytes(), &aad)?;
    let row = SpaceRow { id: id.clone(), schema_version: SCHEMA_VERSION, name_nonce: nonce.to_vec(), encrypted_name, is_default: true, created_at: now, updated_at: now };
    repository::insert_space(conn, &row)?;
    repository::backfill_entries_space(conn, &id)?;
    Ok(row)
}

pub fn list_spaces(conn: &Connection, state: &mut AppState) -> AppResult<Vec<SpaceDto>> {
    state.ensure_unlocked()?;
    ensure_default_space(conn, state)?;
    let rows = repository::list_spaces(conn)?;
    let mut out = Vec::new();
    for row in rows {
        let count = repository::count_entries_in_space(conn, &row.id)?;
        out.push(row_to_dto(&row, state, count)?);
    }
    Ok(out)
}

pub fn create_space(conn: &Connection, state: &mut AppState, name: &str) -> AppResult<SpaceDto> {
    state.ensure_unlocked()?;
    ensure_default_space(conn, state)?;
    let name = validate_name(name)?;
    ensure_unique_name(conn, state, &name, None)?;
    let (vault_id, dek) = {
        let session = state.session.as_ref().ok_or_else(AppError::vault_locked)?;
        (session.vault_id.clone(), session.dek.clone())
    };
    let id = Uuid::new_v4().to_string();
    let now = now_ms();
    let aad = aad_space(&vault_id, &id, SCHEMA_VERSION);
    let (encrypted_name, nonce) = encrypt_payload(&dek, name.as_bytes(), &aad)?;
    let row = SpaceRow { id, schema_version: SCHEMA_VERSION, name_nonce: nonce.to_vec(), encrypted_name, is_default: false, created_at: now, updated_at: now };
    repository::insert_space(conn, &row)?;
    row_to_dto(&row, state, 0)
}

pub fn rename_space(conn: &Connection, state: &mut AppState, id: &str, name: &str) -> AppResult<SpaceDto> {
    state.ensure_unlocked()?;
    ensure_default_space(conn, state)?;
    let mut row = repository::get_space(conn, id)?;
    let name = validate_name(name)?;
    ensure_unique_name(conn, state, &name, Some(id))?;
    let (vault_id, dek) = {
        let session = state.session.as_ref().ok_or_else(AppError::vault_locked)?;
        (session.vault_id.clone(), session.dek.clone())
    };
    let aad = aad_space(&vault_id, &row.id, SCHEMA_VERSION);
    let (encrypted_name, nonce) = encrypt_payload(&dek, name.as_bytes(), &aad)?;
    row.encrypted_name = encrypted_name;
    row.name_nonce = nonce.to_vec();
    row.updated_at = now_ms();
    repository::update_space(conn, &row)?;
    let count = repository::count_entries_in_space(conn, &row.id)?;
    row_to_dto(&row, state, count)
}

pub fn delete_space(conn: &Connection, state: &mut AppState, id: &str) -> AppResult<()> {
    state.ensure_unlocked()?;
    ensure_default_space(conn, state)?;
    let row = repository::get_space(conn, id)?;
    let count = repository::count_entries_in_space(conn, id)?;
    if count > 0 {
        return Err(AppError::validation("Space is not empty. Move or delete records first."));
    }
    let total = repository::count_spaces(conn)?;
    if total <= 1 || row.is_default {
        return Err(AppError::validation("Cannot delete the last/default space."));
    }
    repository::delete_space(conn, id)?;
    Ok(())
}

pub fn ensure_space_exists(conn: &Connection, state: &mut AppState, space_id: &str) -> AppResult<()> {
    state.ensure_unlocked()?;
    ensure_default_space(conn, state)?;
    repository::get_space(conn, space_id)?;
    Ok(())
}
