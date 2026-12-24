use std::sync::Mutex;
use tauri::State;

use crate::db::{connection, migrations};
use crate::errors::{AppError, AppResult};
use crate::services::space_service;
use crate::state::AppState;

fn with_db<T>(state: &State<'_, Mutex<AppState>>, f: impl FnOnce(&rusqlite::Connection, &mut AppState) -> AppResult<T>) -> AppResult<T> {
    let mut st = state.lock().map_err(|_| AppError::internal())?;
    if st.session.is_some() && !st.is_unlocked() { st.lock(); }
    let conn = connection::open_db(&st.db_path)?;
    migrations::migrate(&conn)?;
    f(&conn, &mut st)
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateSpaceInput { pub name: String }

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RenameSpaceInput { pub id: String, pub name: String }

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IdInput { pub id: String }

#[tauri::command]
pub fn list_spaces(state: State<'_, Mutex<AppState>>) -> AppResult<serde_json::Value> {
    with_db(&state, |conn, st| {
        let spaces = space_service::list_spaces(conn, st)?;
        Ok(serde_json::json!({ "spaces": spaces }))
    })
}

#[tauri::command]
pub fn create_space(state: State<'_, Mutex<AppState>>, input: CreateSpaceInput) -> AppResult<serde_json::Value> {
    with_db(&state, |conn, st| {
        let space = space_service::create_space(conn, st, &input.name)?;
        Ok(serde_json::json!({ "space": space }))
    })
}

#[tauri::command]
pub fn rename_space(state: State<'_, Mutex<AppState>>, input: RenameSpaceInput) -> AppResult<serde_json::Value> {
    with_db(&state, |conn, st| {
        let space = space_service::rename_space(conn, st, &input.id, &input.name)?;
        Ok(serde_json::json!({ "space": space }))
    })
}

#[tauri::command]
pub fn delete_space(state: State<'_, Mutex<AppState>>, input: IdInput) -> AppResult<serde_json::Value> {
    with_db(&state, |conn, st| {
        space_service::delete_space(conn, st, &input.id)?;
        Ok(serde_json::json!({ "deleted": true }))
    })
}
