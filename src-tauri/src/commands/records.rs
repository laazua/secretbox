use std::sync::Mutex;
use tauri::{AppHandle, State};
use tauri_plugin_clipboard_manager::ClipboardExt;

use crate::db::{connection, migrations};
use crate::errors::{AppError, AppResult};
use crate::models::record::PasswordRecordInput;
use crate::services::record_service;
use crate::state::AppState;

fn with_db<T>(state: &State<'_, Mutex<AppState>>, f: impl FnOnce(&rusqlite::Connection, &mut AppState) -> AppResult<T>) -> AppResult<T> {
    let mut st = state.lock().map_err(|_| AppError::internal())?;
    // expiry check/lock handled inside services via ensure_unlocked; but we also enforce here
    if st.session.is_some() && !st.is_unlocked() { st.lock(); }
    let conn = connection::open_db(&st.db_path)?;
    migrations::migrate(&conn)?;
    f(&conn, &mut st)
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ListInput { pub space_id: String, pub query: Option<String> }

#[tauri::command]
pub fn list_password_records(state: State<'_, Mutex<AppState>>, input: ListInput) -> AppResult<serde_json::Value> {
    with_db(&state, |conn, st| {
        let records = record_service::list_records(conn, st, &input.space_id, input.query)?;
        Ok(serde_json::json!({ "records": records }))
    })
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IdInput { pub id: String }

#[tauri::command]
pub fn get_password_record(state: State<'_, Mutex<AppState>>, input: IdInput) -> AppResult<serde_json::Value> {
    with_db(&state, |conn, st| {
        let record = record_service::get_record(conn, st, &input.id)?;
        Ok(serde_json::json!({ "record": record }))
    })
}

#[tauri::command]
pub fn create_password_record(state: State<'_, Mutex<AppState>>, input: PasswordRecordInput) -> AppResult<serde_json::Value> {
    with_db(&state, |conn, st| {
        let record = record_service::create_record(conn, st, input)?;
        Ok(serde_json::json!({ "record": record }))
    })
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInput { pub id: String, #[serde(flatten)] pub data: PasswordRecordInput }

#[tauri::command]
pub fn update_password_record(state: State<'_, Mutex<AppState>>, input: UpdateInput) -> AppResult<serde_json::Value> {
    with_db(&state, |conn, st| {
        let record = record_service::update_record(conn, st, &input.id, input.data)?;
        Ok(serde_json::json!({ "record": record }))
    })
}

#[tauri::command]
pub fn delete_password_record(state: State<'_, Mutex<AppState>>, input: IdInput) -> AppResult<serde_json::Value> {
    with_db(&state, |conn, st| {
        record_service::delete_record(conn, st, &input.id)?;
        Ok(serde_json::json!({ "deleted": true }))
    })
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CopyInput { pub record_id: String }

#[tauri::command]
pub fn copy_password_to_clipboard(app: AppHandle, state: State<'_, Mutex<AppState>>, input: CopyInput) -> AppResult<serde_json::Value> {
    let password = with_db(&state, |conn, st| {
        let record = record_service::get_record(conn, st, &input.record_id)?;
        Ok(record.password)
    })?;
    app.clipboard().write_text(password.clone()).map_err(|_| AppError::clipboard())?;
    let app2 = app.clone();
    let expected = password;
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_secs(30));
        if let Ok(current) = app2.clipboard().read_text() {
            if crate::services::record_service::clipboard_should_clear(&current, &expected) {
                let _ = app2.clipboard().clear();
            }
        }
    });
    Ok(serde_json::json!({ "copied": true, "clearAfterSeconds": 30 }))
}
