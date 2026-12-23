use secretbox_lib::crypto::aead::{self, KEY_LEN, NONCE_LEN};
use secretbox_lib::crypto::envelope;
use secretbox_lib::crypto::kdf::{derive_kek, KdfParams};
use secretbox_lib::crypto::secret::SecretBytes;

#[test]
fn kdf_derives_same_key_for_same_input() {
    let salt = [7u8; 16];
    let params = KdfParams { memory_kib: 19_456, iterations: 2, parallelism: 1, output_len: 32 };
    let a = derive_kek("master-password-123", &salt, &params).unwrap();
    let b = derive_kek("master-password-123", &salt, &params).unwrap();
    assert_eq!(a.as_slice(), b.as_slice());
}

#[test]
fn kdf_different_passwords_differ() {
    let salt = [7u8; 16];
    let params = KdfParams { memory_kib: 19_456, iterations: 2, parallelism: 1, output_len: 32 };
    let a = derive_kek("master-password-123", &salt, &params).unwrap();
    let b = derive_kek("different-password-123", &salt, &params).unwrap();
    assert_ne!(a.as_slice(), b.as_slice());
}

#[test]
fn aead_round_trip() {
    let key = [3u8; KEY_LEN];
    let nonce = [4u8; NONCE_LEN];
    let pt = b"hello secret";
    let aad = b"vault|rec|password|1";
    let ct = aead::encrypt(&key, &nonce, pt, aad).unwrap();
    let out = aead::decrypt(&key, &nonce, &ct, aad).unwrap();
    assert_eq!(out, pt);
}

#[test]
fn aead_tamper_fails() {
    let key = [3u8; KEY_LEN];
    let nonce = [4u8; NONCE_LEN];
    let mut ct = aead::encrypt(&key, &nonce, b"hello secret", b"aad").unwrap();
    ct[0] ^= 1;
    let err = aead::decrypt(&key, &nonce, &ct, b"aad").unwrap_err();
    assert_eq!(err.code, "CRYPTO_ERROR");
}

#[test]
fn aead_wrong_aad_fails() {
    let key = [3u8; KEY_LEN];
    let nonce = [4u8; NONCE_LEN];
    let ct = aead::encrypt(&key, &nonce, b"hello secret", b"aad-1").unwrap();
    let err = aead::decrypt(&key, &nonce, &ct, b"aad-2").unwrap_err();
    assert_eq!(err.code, "CRYPTO_ERROR");
}

#[test]
fn nonce_uniqueness_smoke() {
    let a = aead::generate_nonce();
    let b = aead::generate_nonce();
    assert_ne!(a, b);
}

#[test]
fn wrap_unwrap_dek_round_trip() {
    let kek = SecretBytes::new(vec![9u8; 32]);
    let dek = [8u8; 32];
    let (wrapped, nonce) = envelope::wrap_dek(&kek, &dek, "vault1", 1).unwrap();
    let unwrapped = envelope::unwrap_dek(&kek, &wrapped, &nonce, "vault1", 1).unwrap();
    assert_eq!(unwrapped.as_slice(), &dek);
}

#[test]
fn wrap_unwrap_wrong_password_fails() {
    let kek1 = SecretBytes::new(vec![9u8; 32]);
    let kek2 = SecretBytes::new(vec![1u8; 32]);
    let dek = [8u8; 32];
    let (wrapped, nonce) = envelope::wrap_dek(&kek1, &dek, "vault1", 1).unwrap();
    let err = envelope::unwrap_dek(&kek2, &wrapped, &nonce, "vault1", 1).unwrap_err();
    assert_eq!(err.code, "CRYPTO_ERROR");
}
