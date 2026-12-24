use secretbox_lib::db::{connection, migrations};
use secretbox_lib::services::vault_service;
use secretbox_lib::state::AppState;
use tempfile::tempdir;

fn setup() -> (tempfile::TempDir, rusqlite::Connection, AppState) {
    let dir = tempdir().unwrap();
    let db_path = dir.path().join("secretbox.db");
    let conn = connection::open_db(&db_path).unwrap();
    migrations::migrate(&conn).unwrap();
    let state = AppState::new(db_path);
    (dir, conn, state)
}

#[test]
fn create_unlock_lock_flow() {
    let (_dir, conn, mut state) = setup();
    vault_service::create_vault(&conn, &mut state, "master-password-123", "master-password-123").unwrap();
    let status = vault_service::get_status(&conn, &mut state).unwrap();
    assert!(status.exists && status.unlocked);

    vault_service::lock_vault(&mut state);
    let status = vault_service::get_status(&conn, &mut state).unwrap();
    assert!(status.exists && !status.unlocked);

    vault_service::unlock_vault(&conn, &mut state, "master-password-123").unwrap();
    let status = vault_service::get_status(&conn, &mut state).unwrap();
    assert!(status.exists && status.unlocked);
}

#[test]
fn wrong_password_rejected() {
    let (_dir, conn, mut state) = setup();
    vault_service::create_vault(&conn, &mut state, "master-password-123", "master-password-123").unwrap();
    vault_service::lock_vault(&mut state);
    let err = vault_service::unlock_vault(&conn, &mut state, "wrong-password-123").unwrap_err();
    assert_eq!(err.code, "INVALID_MASTER_PASSWORD");
    assert!(!state.is_unlocked());
}

#[test]
fn short_password_rejected() {
    let (_dir, conn, mut state) = setup();
    let err = vault_service::create_vault(&conn, &mut state, "short", "short").unwrap_err();
    assert_eq!(err.code, "PASSWORD_POLICY_VIOLATION");
}

#[test]
fn mismatch_rejected() {
    let (_dir, conn, mut state) = setup();
    let err = vault_service::create_vault(&conn, &mut state, "master-password-123", "master-password-456").unwrap_err();
    assert_eq!(err.code, "PASSWORD_CONFIRMATION_MISMATCH");
}

#[test]
fn progressive_delay_state() {
    let (_dir, _conn, mut state) = setup();
    assert!(state.unlock_delay_remaining().is_none());
    state.register_failed_unlock(); // 1
    assert!(state.unlock_delay_remaining().is_none());
    state.register_failed_unlock(); // 2 -> 1s
    assert!(state.unlock_delay_remaining().is_some());
    state.register_successful_unlock();
    assert!(state.unlock_delay_remaining().is_none());
    assert_eq!(state.failed_unlocks, 0);
}

#[test]
fn session_expiry_locks_access() {
    let (_dir, conn, mut state) = setup();
    vault_service::create_vault(&conn, &mut state, "master-password-123", "master-password-123").unwrap();
    if let Some(s) = state.session.as_mut() {
        s.last_activity = std::time::Instant::now() - std::time::Duration::from_secs(301);
    }
    let err = secretbox_lib::services::record_service::list_records(&conn, &mut state, "any-space", None).unwrap_err();
    assert_eq!(err.code, "VAULT_LOCKED");
    assert!(!state.is_unlocked());
}
