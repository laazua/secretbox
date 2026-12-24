use std::time::Instant;
use rusqlite::Connection;
use uuid::Uuid;

use crate::crypto::aead::generate_dek;
use crate::crypto::envelope::{wrap_dek, unwrap_dek};
use crate::crypto::kdf::{derive_kek, generate_salt, KdfParams};
use crate::crypto::secret::SecretBytes;
use crate::db::repository::{self, VaultMetaRow};
use crate::errors::{AppError, AppResult};
use crate::models::vault::VaultStatus;
use crate::services::space_service;
use crate::state::{AppState, VaultSession, AUTO_LOCK_SECS};

const SCHEMA_VERSION: i64 = 1;

fn now_ms() -> i64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_millis() as i64
}

pub fn get_status(conn: &Connection, state: &mut AppState) -> AppResult<VaultStatus> {
    let meta = repository::get_vault_meta(conn)?;
    if state.session.is_some() && !state.is_unlocked() {
        state.lock(); // expired
    }
    Ok(VaultStatus { exists: meta.is_some(), unlocked: meta.is_some() && state.is_unlocked(), auto_lock_timeout_seconds: AUTO_LOCK_SECS })
}

pub fn create_vault(conn: &Connection, state: &mut AppState, master_password: &str, confirm: &str) -> AppResult<()> {
    if repository::get_vault_meta(conn)?.is_some() { return Err(AppError::vault_already_initialized()); }
    if master_password.len() < 10 { return Err(AppError::password_policy()); }
    if master_password != confirm { return Err(AppError::confirmation_mismatch()); }

    let params = KdfParams::default();
    let salt = generate_salt();
    let kek = derive_kek(master_password, &salt, &params)?;
    let dek_bytes = generate_dek();
    let vault_id = Uuid::new_v4().to_string();
    let (wrapped_dek, nonce) = wrap_dek(&kek, &dek_bytes, &vault_id, SCHEMA_VERSION)?;
    let now = now_ms();
    let meta = VaultMetaRow {
        id: vault_id.clone(), schema_version: SCHEMA_VERSION, kdf_algorithm: "argon2id".to_string(),
        kdf_salt: salt.to_vec(), kdf_memory_kib: params.memory_kib as i64, kdf_iterations: params.iterations as i64,
        kdf_parallelism: params.parallelism as i64, kdf_output_len: params.output_len as i64,
        wrapped_dek, wrapped_dek_nonce: nonce.to_vec(), created_at: now, updated_at: now,
    };
    repository::insert_vault_meta(conn, &meta)?;
    state.session = Some(VaultSession { vault_id, dek: SecretBytes::new(dek_bytes.to_vec()), last_activity: Instant::now() });
    state.register_successful_unlock();
    space_service::ensure_default_space(conn, state)?;
    Ok(())
}

pub fn unlock_vault(conn: &Connection, state: &mut AppState, master_password: &str) -> AppResult<()> {
    let meta = repository::get_vault_meta(conn)?.ok_or_else(AppError::vault_not_initialized)?;
    if let Some(remaining) = state.unlock_delay_remaining() {
        std::thread::sleep(remaining);
    }
    let params = KdfParams {
        memory_kib: meta.kdf_memory_kib as u32,
        iterations: meta.kdf_iterations as u32,
        parallelism: meta.kdf_parallelism as u32,
        output_len: meta.kdf_output_len as u32,
    };
    let kek = derive_kek(master_password, &meta.kdf_salt, &params).map_err(|_| AppError::invalid_master_password())?;
    let nonce: [u8; 24] = meta.wrapped_dek_nonce.as_slice().try_into().map_err(|_| AppError::crypto())?;
    let dek = match unwrap_dek(&kek, &meta.wrapped_dek, &nonce, &meta.id, meta.schema_version) {
        Ok(d) => d,
        Err(_) => { state.register_failed_unlock(); return Err(AppError::invalid_master_password()); }
    };
    // verify key length
    if dek.as_slice().len() != 32 { state.register_failed_unlock(); return Err(AppError::invalid_master_password()); }
    state.session = Some(VaultSession { vault_id: meta.id, dek, last_activity: Instant::now() });
    state.register_successful_unlock();
    space_service::ensure_default_space(conn, state)?;
    Ok(())
}

pub fn lock_vault(state: &mut AppState) {
    state.lock();
}
