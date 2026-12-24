use secretbox_lib::db::{connection, migrations};
use secretbox_lib::models::record::PasswordRecordInput;
use secretbox_lib::services::{record_service, space_service, vault_service};
use secretbox_lib::state::AppState;
use tempfile::tempdir;

fn setup() -> (tempfile::TempDir, rusqlite::Connection, AppState, String) {
    let dir = tempdir().unwrap();
    let db_path = dir.path().join("secretbox.db");
    let conn = connection::open_db(&db_path).unwrap();
    migrations::migrate(&conn).unwrap();
    let mut state = AppState::new(db_path);
    vault_service::create_vault(&conn, &mut state, "master-password-123", "master-password-123").unwrap();
    let space_id = space_service::list_spaces(&conn, &mut state).unwrap()[0].id.clone();
    (dir, conn, state, space_id)
}

fn sample(space_id: &str) -> PasswordRecordInput {
    PasswordRecordInput {
        space_id: space_id.into(),
        title: "GitHub".into(), username: "alice".into(), password: "S3cret!value".into(),
        url: "https://github.com".into(), notes: "personal".into(), tags: vec!["dev".into(), "personal".into()],
    }
}

#[test]
fn crud_and_persist() {
    let (dir, conn, mut state, space_id) = setup();
    let created = record_service::create_record(&conn, &mut state, sample(&space_id)).unwrap();
    assert_eq!(created.title, "GitHub");
    assert_eq!(created.password, "S3cret!value");
    assert_eq!(created.space_id, space_id);

    let listed = record_service::list_records(&conn, &mut state, &space_id, None).unwrap();
    assert_eq!(listed.len(), 1);

    let updated = record_service::update_record(&conn, &mut state, &created.id, PasswordRecordInput {
        space_id: space_id.clone(),
        title: "GitHub2".into(), username: "alice".into(), password: "NewPass123".into(),
        url: "https://github.com".into(), notes: "n".into(), tags: vec!["dev".into()],
    }).unwrap();
    assert_eq!(updated.title, "GitHub2");

    // reopen
    vault_service::lock_vault(&mut state);
    drop(conn);
    let db_path = dir.path().join("secretbox.db");
    let conn2 = connection::open_db(&db_path).unwrap();
    migrations::migrate(&conn2).unwrap();
    let mut state2 = AppState::new(db_path);
    vault_service::unlock_vault(&conn2, &mut state2, "master-password-123").unwrap();
    let space2 = space_service::list_spaces(&conn2, &mut state2).unwrap()[0].id.clone();
    let listed2 = record_service::list_records(&conn2, &mut state2, &space2, None).unwrap();
    assert_eq!(listed2.len(), 1);
    assert_eq!(listed2[0].title, "GitHub2");
    assert_eq!(listed2[0].password, "NewPass123");

    record_service::delete_record(&conn2, &mut state2, &listed2[0].id).unwrap();
    let listed3 = record_service::list_records(&conn2, &mut state2, &space2, None).unwrap();
    assert!(listed3.is_empty());
}

#[test]
fn locked_state_denies() {
    let (_dir, conn, mut state, space_id) = setup();
    vault_service::lock_vault(&mut state);
    let err = record_service::list_records(&conn, &mut state, &space_id, None).unwrap_err();
    assert_eq!(err.code, "VAULT_LOCKED");
}

#[test]
fn no_plaintext_in_db() {
    let (dir, conn, mut state, space_id) = setup();
    record_service::create_record(&conn, &mut state, sample(&space_id)).unwrap();
    drop(state);
    drop(conn);
    let bytes = std::fs::read(dir.path().join("secretbox.db")).unwrap();
    let hay = String::from_utf8_lossy(&bytes);
    assert!(!hay.contains("S3cret!value"));
    assert!(!hay.contains("alice"));
    assert!(!hay.contains("personal"));
    assert!(!hay.contains("https://github.com"));
}
