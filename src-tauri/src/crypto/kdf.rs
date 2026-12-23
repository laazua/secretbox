use argon2::{Algorithm, Argon2, Params, Version};
use rand_core::{OsRng, RngCore};

use crate::crypto::secret::SecretBytes;
use crate::errors::{AppError, AppResult};

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct KdfParams {
    pub memory_kib: u32,
    pub iterations: u32,
    pub parallelism: u32,
    pub output_len: u32,
}

impl Default for KdfParams {
    fn default() -> Self {
        Self { memory_kib: 65_536, iterations: 3, parallelism: 1, output_len: 32 }
    }
}

pub fn generate_salt() -> [u8; 16] {
    let mut salt = [0u8; 16];
    OsRng.fill_bytes(&mut salt);
    salt
}

pub fn derive_kek(master_password: &str, salt: &[u8], params: &KdfParams) -> AppResult<SecretBytes> {
    if params.memory_kib < 19_456 || params.iterations < 2 || params.parallelism < 1 || params.output_len != 32 {
        return Err(AppError::validation("Invalid KDF parameters."));
    }
    let p = Params::new(params.memory_kib, params.iterations, params.parallelism, Some(params.output_len as usize))
        .map_err(|_| AppError::crypto())?;
    let argon2 = Argon2::new(Algorithm::Argon2id, Version::V0x13, p);
    let mut out = vec![0u8; params.output_len as usize];
    argon2.hash_password_into(master_password.as_bytes(), salt, &mut out).map_err(|_| AppError::crypto())?;
    Ok(SecretBytes::new(out))
}
