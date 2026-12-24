pub mod commands;
pub mod crypto;
pub mod db;
pub mod errors;
pub mod models;
pub mod platform_windows;
pub mod services;
pub mod state;

use std::sync::Mutex;
use tauri::{Manager, RunEvent, WindowEvent};
use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_clipboard_manager::init())
        .setup(|app| {
            let exe = std::env::current_exe().map_err(|e| std::io::Error::other(e.to_string()))?;
            let app_dir = exe.parent().ok_or_else(|| std::io::Error::other("no exe parent dir"))?.to_path_buf();
            std::fs::create_dir_all(&app_dir)?;
            let db_path = app_dir.join("secretbox.db");
            app.manage(Mutex::new(AppState::new(db_path)));
            platform_windows::start_session_lock_listener(app.handle().clone());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::vault::get_vault_status,
            commands::vault::create_vault,
            commands::vault::unlock_vault,
            commands::vault::lock_vault,
            commands::spaces::list_spaces,
            commands::spaces::create_space,
            commands::spaces::rename_space,
            commands::spaces::delete_space,
            commands::records::list_password_records,
            commands::records::get_password_record,
            commands::records::create_password_record,
            commands::records::update_password_record,
            commands::records::delete_password_record,
            commands::records::copy_password_to_clipboard,
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|app_handle, event| {
        if let RunEvent::WindowEvent { label: _, event: WindowEvent::CloseRequested { .. }, .. } = &event {
            if let Some(state) = app_handle.try_state::<Mutex<AppState>>() {
                if let Ok(mut st) = state.lock() {
                    st.lock();
                }
            }
        }
        // Best-effort: on exit, lock session (memory will be dropped anyway).
        if let RunEvent::Exit = &event {
            if let Some(state) = app_handle.try_state::<Mutex<AppState>>() {
                if let Ok(mut st) = state.lock() {
                    st.lock();
                }
            }
        }
    });
}
