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
    let default_id = space_service::list_spaces(&conn, &mut state).unwrap()[0].id.clone();
    (dir, conn, state, default_id)
}

fn mk(space_id: &str, title: &str) -> PasswordRecordInput {
    PasswordRecordInput { space_id: space_id.into(), title: title.into(), username: "u".into(), password: "p".into(), url: "".into(), notes: "".into(), tags: vec![] }
}

#[test]
fn records_are_scoped_to_space() {
    let (_dir, conn, mut state, default_id) = setup();
    let work = space_service::create_space(&conn, &mut state, "Work").unwrap();
    let personal = space_service::create_space(&conn, &mut state, "Personal").unwrap();

    record_service::create_record(&conn, &mut state, mk(&work.id, "work-1")).unwrap();
    record_service::create_record(&conn, &mut state, mk(&personal.id, "personal-1")).unwrap();

    let work_records = record_service::list_records(&conn, &mut state, &work.id, None).unwrap();
    let personal_records = record_service::list_records(&conn, &mut state, &personal.id, None).unwrap();
    let default_records = record_service::list_records(&conn, &mut state, &default_id, None).unwrap();

    assert_eq!(work_records.len(), 1);
    assert_eq!(work_records[0].title, "work-1");
    assert_eq!(personal_records.len(), 1);
    assert_eq!(personal_records[0].title, "personal-1");
    assert!(default_records.is_empty());
}

#[test]
fn rename_space_and_move_record() {
    let (_dir, conn, mut state, _default_id) = setup();
    let a = space_service::create_space(&conn, &mut state, "A").unwrap();
    let b = space_service::create_space(&conn, &mut state, "B").unwrap();
    let rec = record_service::create_record(&conn, &mut state, mk(&a.id, "r1")).unwrap();

    let renamed = space_service::rename_space(&conn, &mut state, &a.id, "A2").unwrap();
    assert_eq!(renamed.name, "A2");

    let moved = record_service::update_record(&conn, &mut state, &rec.id, PasswordRecordInput {
        space_id: b.id.clone(), title: "r1".into(), username: "u".into(), password: "p".into(), url: "".into(), notes: "".into(), tags: vec![],
    }).unwrap();
    assert_eq!(moved.space_id, b.id);

    let a_records = record_service::list_records(&conn, &mut state, &a.id, None).unwrap();
    let b_records = record_service::list_records(&conn, &mut state, &b.id, None).unwrap();
    assert!(a_records.is_empty());
    assert_eq!(b_records.len(), 1);
    assert_eq!(b_records[0].id, rec.id);
}
