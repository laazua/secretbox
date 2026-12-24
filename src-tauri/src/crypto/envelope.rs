use crate::crypto::aead::{self, KEY_LEN, NONCE_LEN};
use crate::crypto::secret::SecretBytes;
use crate::errors::{AppError, AppResult};

pub fn aad_vault_meta(vault_id: &str, schema_version: i64) -> Vec<u8> {
    format!("{vault_id}|vault_meta|dek_wrap|{schema_version}").into_bytes()
}

pub fn aad_record(vault_id: &str, record_id: &str, record_type: &str, schema_version: i64) -> Vec<u8> {
    format!("{vault_id}|{record_id}|{record_type}|{schema_version}").into_bytes()
}

pub fn aad_space(vault_id: &str, space_id: &str, schema_version: i64) -> Vec<u8> {
    format!("{vault_id}|{space_id}|space|{schema_version}").into_bytes()
}

pub fn wrap_dek(kek: &SecretBytes, dek: &[u8; KEY_LEN], vault_id: &str, schema_version: i64) -> AppResult<(Vec<u8>, [u8; NONCE_LEN])> {
    let nonce = aead::generate_nonce();
    let kek_bytes: &[u8; KEY_LEN] = kek.as_slice().try_into().map_err(|_| AppError::crypto())?;
    let aad = aad_vault_meta(vault_id, schema_version);
    let wrapped = aead::encrypt(kek_bytes, &nonce, dek, &aad)?;
    Ok((wrapped, nonce))
}

pub fn unwrap_dek(kek: &SecretBytes, wrapped: &[u8], nonce: &[u8; NONCE_LEN], vault_id: &str, schema_version: i64) -> AppResult<SecretBytes> {
    let kek_bytes: &[u8; KEY_LEN] = kek.as_slice().try_into().map_err(|_| AppError::crypto())?;
    let aad = aad_vault_meta(vault_id, schema_version);
    let dek = aead::decrypt(kek_bytes, nonce, wrapped, &aad)?;
    if dek.len() != KEY_LEN { return Err(AppError::crypto()); }
    Ok(SecretBytes::new(dek))
}

pub fn encrypt_payload(dek: &SecretBytes, plaintext: &[u8], aad: &[u8]) -> AppResult<(Vec<u8>, [u8; NONCE_LEN])> {
    let nonce = aead::generate_nonce();
    let key: &[u8; KEY_LEN] = dek.as_slice().try_into().map_err(|_| AppError::crypto())?;
    let ct = aead::encrypt(key, &nonce, plaintext, aad)?;
    Ok((ct, nonce))
}

pub fn decrypt_payload(dek: &SecretBytes, ciphertext: &[u8], nonce: &[u8; NONCE_LEN], aad: &[u8]) -> AppResult<Vec<u8>> {
    let key: &[u8; KEY_LEN] = dek.as_slice().try_into().map_err(|_| AppError::crypto())?;
    aead::decrypt(key, nonce, ciphertext, aad)
}
