use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppError {
    pub code: String,
    pub message: String,
}

impl AppError {
    pub fn new(code: &str, message: impl Into<String>) -> Self {
        Self { code: code.to_string(), message: message.into() }
    }
    pub fn vault_not_initialized() -> Self { Self::new("VAULT_NOT_INITIALIZED", "Vault is not initialized.") }
    pub fn vault_already_initialized() -> Self { Self::new("VAULT_ALREADY_INITIALIZED", "Vault already exists.") }
    pub fn vault_locked() -> Self { Self::new("VAULT_LOCKED", "Vault is locked.") }
    pub fn invalid_master_password() -> Self { Self::new("INVALID_MASTER_PASSWORD", "Master password is incorrect.") }
    pub fn password_policy() -> Self { Self::new("PASSWORD_POLICY_VIOLATION", "Master password must be at least 10 characters.") }
    pub fn confirmation_mismatch() -> Self { Self::new("PASSWORD_CONFIRMATION_MISMATCH", "Master password confirmation does not match.") }
    pub fn validation(msg: impl Into<String>) -> Self { Self::new("VALIDATION_ERROR", msg) }
    pub fn not_found() -> Self { Self::new("NOT_FOUND", "Record not found.") }
    pub fn crypto() -> Self { Self::new("CRYPTO_ERROR", "A security operation failed.") }
    pub fn storage() -> Self { Self::new("STORAGE_ERROR", "Local storage operation failed.") }
    pub fn clipboard() -> Self { Self::new("CLIPBOARD_ERROR", "Clipboard operation failed.") }
    pub fn internal() -> Self { Self::new("INTERNAL_ERROR", "An unexpected error occurred.") }
}

impl std::fmt::Display for AppError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}: {}", self.code, self.message)
    }
}
impl std::error::Error for AppError {}

pub type AppResult<T> = Result<T, AppError>;
