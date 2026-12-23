use secretbox_lib::services::record_service::clipboard_should_clear;

#[test]
fn clears_only_when_clipboard_unchanged() {
    assert!(clipboard_should_clear("S3cret!value", "S3cret!value"));
    assert!(!clipboard_should_clear("user copied something else", "S3cret!value"));
    assert!(!clipboard_should_clear("", "S3cret!value"));
}

#[test]
fn does_not_clear_empty_expected_value() {
    assert!(!clipboard_should_clear("", ""));
}
