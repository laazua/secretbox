use std::sync::Mutex;
use tauri::State;
use crate::db::{connection, migrations};
use crate::errors::AppResult;
use crate::models::vault::VaultStatus;
use crate::services::vault_service;
use crate::state::AppState;

fn with_db<T>(state: &State<'_, Mutex<AppState>>, f: impl FnOnce(&rusqlite::Connection, &mut AppState) -> AppResult<T>) -> AppResult<T> {
    let mut st = state.lock().map_err(|_| crate::errors::AppError::internal())?;
    let conn = connection::open_db(&st.db_path)?;
    migrations::migrate(&conn)?;
    f(&conn, &mut st)
}

#[tauri::command]
pub fn get_vault_status(state: State<'_, Mutex<AppState>>) -> AppResult<VaultStatus> {
    with_db(&state, |conn, st| vault_service::get_status(conn, st))
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateVaultInput { pub master_password: String, pub master_password_confirm: String }

#[tauri::command]
pub fn create_vault(state: State<'_, Mutex<AppState>>, input: CreateVaultInput) -> AppResult<serde_json::Value> {
    with_db(&state, |conn, st| {
        vault_service::create_vault(conn, st, &input.master_password, &input.master_password_confirm)?;
        Ok(serde_json::json!({"created": true, "unlocked": true}))
    })
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UnlockInput { pub master_password: String }

#[tauri::command]
pub fn unlock_vault(state: State<'_, Mutex<AppState>>, input: UnlockInput) -> AppResult<serde_json::Value> {
    with_db(&state, |conn, st| {
        vault_service::unlock_vault(conn, st, &input.master_password)?;
        Ok(serde_json::json!({"unlocked": true}))
    })
}

#[tauri::command]
pub fn lock_vault(state: State<'_, Mutex<AppState>>) -> AppResult<serde_json::Value> {
    let mut st = state.lock().map_err(|_| crate::errors::AppError::internal())?;
    vault_service::lock_vault(&mut st);
    Ok(serde_json::json!({"locked": true}))
}
