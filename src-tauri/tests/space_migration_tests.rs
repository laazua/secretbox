use secretbox_lib::db::{connection, migrations, repository};
use secretbox_lib::models::record::PasswordRecordInput;
use secretbox_lib::services::{record_service, space_service, vault_service};
use secretbox_lib::state::AppState;
use tempfile::tempdir;

fn setup() -> (tempfile::TempDir, rusqlite::Connection, AppState) {
    let dir = tempdir().unwrap();
    let db_path = dir.path().join("secretbox.db");
    let conn = connection::open_db(&db_path).unwrap();
    migrations::migrate(&conn).unwrap();
    let mut state = AppState::new(db_path);
    vault_service::create_vault(&conn, &mut state, "master-password-123", "master-password-123").unwrap();
    (dir, conn, state)
}

#[test]
fn default_space_created_and_backfills_existing_records() {
    let (_dir, conn, mut state) = setup();
    let spaces = space_service::list_spaces(&conn, &mut state).unwrap();
    assert_eq!(spaces.len(), 1);
    assert!(spaces[0].is_default);
    assert_eq!(spaces[0].name, "默认空间");

    // simulate pre-migration record with no space_id
    let rec = record_service::create_record(&conn, &mut state, PasswordRecordInput {
        space_id: spaces[0].id.clone(), title: "Old".into(), username: "".into(), password: "p".into(), url: "".into(), notes: "".into(), tags: vec![],
    }).unwrap();
    conn.execute("UPDATE entries SET space_id = NULL WHERE id=?1", rusqlite::params![rec.id]).unwrap();

    let spaces2 = space_service::list_spaces(&conn, &mut state).unwrap(); // triggers ensure/backfill
    let listed = record_service::list_records(&conn, &mut state, &spaces2[0].id, None).unwrap();
    assert_eq!(listed.len(), 1);
    assert_eq!(listed[0].id, rec.id);
    assert_eq!(listed[0].space_id, spaces2[0].id);
}

#[test]
fn delete_empty_space_ok_and_non_empty_blocked_and_last_blocked() {
    let (_dir, conn, mut state) = setup();
    let default = space_service::list_spaces(&conn, &mut state).unwrap()[0].id.clone();
    let extra = space_service::create_space(&conn, &mut state, "Work").unwrap();

    // non-empty blocked
    record_service::create_record(&conn, &mut state, PasswordRecordInput {
        space_id: extra.id.clone(), title: "A".into(), username: "".into(), password: "p".into(), url: "".into(), notes: "".into(), tags: vec![],
    }).unwrap();
    let err = space_service::delete_space(&conn, &mut state, &extra.id).unwrap_err();
    assert_eq!(err.code, "VALIDATION_ERROR");
    assert!(err.message.contains("not empty"));

    // delete record then delete space ok
    let recs = record_service::list_records(&conn, &mut state, &extra.id, None).unwrap();
    record_service::delete_record(&conn, &mut state, &recs[0].id).unwrap();
    space_service::delete_space(&conn, &mut state, &extra.id).unwrap();
    let spaces = space_service::list_spaces(&conn, &mut state).unwrap();
    assert_eq!(spaces.len(), 1);

    // last/default blocked
    let err2 = space_service::delete_space(&conn, &mut state, &default).unwrap_err();
    assert_eq!(err2.code, "VALIDATION_ERROR");
}
