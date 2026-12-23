use secretbox_lib::db::{connection, migrations};
use secretbox_lib::models::record::PasswordRecordInput;
use secretbox_lib::services::{record_service, vault_service};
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
fn tampered_ciphertext_fails() {
    let (_dir, conn, mut state) = setup();
    let rec = record_service::create_record(&conn, &mut state, PasswordRecordInput {
        title: "T".into(), username: "u".into(), password: "TopSecret123".into(),
        url: "".into(), notes: "".into(), tags: vec![],
    }).unwrap();

    // tamper in DB
    conn.execute("UPDATE entries SET encrypted_payload = zeroblob(32) WHERE id=?1", rusqlite::params![rec.id]).unwrap();
    let err = record_service::get_record(&conn, &mut state, &rec.id).unwrap_err();
    assert_eq!(err.code, "CRYPTO_ERROR");
}

#[test]
fn search_filters_case_insensitive_across_fields() {
    let (_dir, conn, mut state) = setup();
    let mk = |title:&str, username:&str, url:&str, notes:&str, tags:Vec<&str>| PasswordRecordInput {
        title: title.into(), username: username.into(), password: "P@ssw0rd!".into(),
        url: url.into(), notes: notes.into(), tags: tags.into_iter().map(|s|s.to_string()).collect(),
    };
    record_service::create_record(&conn, &mut state, mk("GitHub","alice","https://github.com","personal",vec!["dev"])).unwrap();
    record_service::create_record(&conn, &mut state, mk("Bank","bob","https://bank.example","money",vec!["finance"])).unwrap();

    let all = record_service::list_records(&conn, &mut state, None).unwrap();
    assert_eq!(all.len(), 2);
    // title
    let r = record_service::list_records(&conn, &mut state, Some("git".into())).unwrap();
    assert_eq!(r.len(), 1); assert_eq!(r[0].title, "GitHub");
    // username case-insensitive
    let r = record_service::list_records(&conn, &mut state, Some("ALICE".into())).unwrap();
    assert_eq!(r.len(), 1);
    // url
    let r = record_service::list_records(&conn, &mut state, Some("bank.example".into())).unwrap();
    assert_eq!(r.len(), 1); assert_eq!(r[0].title, "Bank");
    // notes
    let r = record_service::list_records(&conn, &mut state, Some("PERSONAL".into())).unwrap();
    assert_eq!(r.len(), 1);
    // tag
    let r = record_service::list_records(&conn, &mut state, Some("finance".into())).unwrap();
    assert_eq!(r.len(), 1); assert_eq!(r[0].title, "Bank");
    // no match
    let r = record_service::list_records(&conn, &mut state, Some("zzzz".into())).unwrap();
    assert_eq!(r.len(), 0);
}
