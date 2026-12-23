use rusqlite::Connection;
use uuid::Uuid;

use crate::crypto::envelope::{aad_record, decrypt_payload, encrypt_payload};
use crate::db::repository::{self, EntryRow};
use crate::errors::{AppError, AppResult};
use crate::models::record::{PasswordRecordDto, PasswordRecordInput, RecordPayload};
use crate::state::AppState;

const SCHEMA_VERSION: i64 = 1;
const ENTRY_TYPE: &str = "password";

fn now_ms() -> i64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_millis() as i64
}

fn normalize_tags(tags: Vec<String>) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for t in tags {
        let tt = t.trim().to_string();
        if tt.is_empty() { continue; }
        if tt.chars().count() > 50 { continue; }
        if !out.iter().any(|x: &String| x.eq_ignore_ascii_case(&tt)) {
            out.push(tt);
        }
        if out.len() >= 20 { break; }
    }
    out
}

fn validate(input: &PasswordRecordInput) -> AppResult<PasswordRecordInput> {
    let title = input.title.trim().to_string();
    if title.is_empty() { return Err(AppError::validation("Title is required.")); }
    if title.chars().count() > 200 { return Err(AppError::validation("Title is too long.")); }
    if input.password.is_empty() { return Err(AppError::validation("Password is required.")); }
    if input.password.chars().count() > 10_000 { return Err(AppError::validation("Password is too long.")); }
    if input.username.chars().count() > 500 { return Err(AppError::validation("Username is too long.")); }
    if input.url.chars().count() > 2048 { return Err(AppError::validation("URL is too long.")); }
    if input.notes.chars().count() > 20_000 { return Err(AppError::validation("Notes are too long.")); }
    Ok(PasswordRecordInput {
        title,
        username: input.username.clone(),
        password: input.password.clone(),
        url: input.url.clone(),
        notes: input.notes.clone(),
        tags: normalize_tags(input.tags.clone()),
    })
}

fn row_to_dto(row: &EntryRow, state: &AppState) -> AppResult<PasswordRecordDto> {
    let session = state.session.as_ref().ok_or_else(AppError::vault_locked)?;
    let nonce: [u8; 24] = row.nonce.as_slice().try_into().map_err(|_| AppError::crypto())?;
    let aad = aad_record(&session.vault_id, &row.id, &row.entry_type, row.schema_version);
    let plain = decrypt_payload(&session.dek, &row.encrypted_payload, &nonce, &aad)?;
    let payload: RecordPayload = serde_json::from_slice(&plain).map_err(|_| AppError::crypto())?;
    Ok(PasswordRecordDto {
        id: row.id.clone(),
        title: payload.title,
        username: payload.username,
        password: payload.password,
        url: payload.url,
        notes: payload.notes,
        tags: payload.tags,
        created_at: row.created_at,
        updated_at: row.updated_at,
    })
}

pub fn create_record(conn: &Connection, state: &mut AppState, input: PasswordRecordInput) -> AppResult<PasswordRecordDto> {
    let session = state.ensure_unlocked()?;
    let input = validate(&input)?;
    let id = Uuid::new_v4().to_string();
    let now = now_ms();
    let payload = RecordPayload { title: input.title, username: input.username, password: input.password, url: input.url, notes: input.notes, tags: input.tags };
    let plain = serde_json::to_vec(&payload).map_err(|_| AppError::internal())?;
    let aad = aad_record(&session.vault_id, &id, ENTRY_TYPE, SCHEMA_VERSION);
    let (ciphertext, nonce) = encrypt_payload(&session.dek, &plain, &aad)?;
    let row = EntryRow { id: id.clone(), entry_type: ENTRY_TYPE.to_string(), schema_version: SCHEMA_VERSION, nonce: nonce.to_vec(), encrypted_payload: ciphertext, created_at: now, updated_at: now };
    repository::insert_entry(conn, &row)?;
    row_to_dto(&row, state)
}

pub fn update_record(conn: &Connection, state: &mut AppState, id: &str, input: PasswordRecordInput) -> AppResult<PasswordRecordDto> {
    let session = state.ensure_unlocked()?;
    let existing = repository::get_entry(conn, id)?;
    let input = validate(&input)?;
    let now = now_ms();
    let payload = RecordPayload { title: input.title, username: input.username, password: input.password, url: input.url, notes: input.notes, tags: input.tags };
    let plain = serde_json::to_vec(&payload).map_err(|_| AppError::internal())?;
    let aad = aad_record(&session.vault_id, &existing.id, ENTRY_TYPE, SCHEMA_VERSION);
    let (ciphertext, nonce) = encrypt_payload(&session.dek, &plain, &aad)?;
    let row = EntryRow { id: existing.id.clone(), entry_type: ENTRY_TYPE.to_string(), schema_version: SCHEMA_VERSION, nonce: nonce.to_vec(), encrypted_payload: ciphertext, created_at: existing.created_at, updated_at: now };
    repository::update_entry(conn, &row)?;
    row_to_dto(&row, state)
}

pub fn delete_record(conn: &Connection, state: &mut AppState, id: &str) -> AppResult<()> {
    state.ensure_unlocked()?;
    repository::delete_entry(conn, id)
}

pub fn get_record(conn: &Connection, state: &mut AppState, id: &str) -> AppResult<PasswordRecordDto> {
    state.ensure_unlocked()?;
    let row = repository::get_entry(conn, id)?;
    row_to_dto(&row, state)
}

pub fn clipboard_should_clear(current: &str, expected: &str) -> bool {
    !expected.is_empty() && current == expected
}

pub fn list_records(conn: &Connection, state: &mut AppState, query: Option<String>) -> AppResult<Vec<PasswordRecordDto>> {
    state.ensure_unlocked()?;
    let rows = repository::list_entries(conn)?;
    let mut out = Vec::new();
    for row in rows {
        let dto = row_to_dto(&row, state)?;
        if let Some(q) = query.as_ref() {
            let ql = q.trim().to_lowercase();
            if !ql.is_empty() {
                let hay = format!("{} {} {} {} {}", dto.title, dto.username, dto.url, dto.notes, dto.tags.join(" ")).to_lowercase();
                if !hay.contains(&ql) { continue; }
            }
        }
        out.push(dto);
    }
    Ok(out)
}
