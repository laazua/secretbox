use std::time::{Duration, Instant};
use crate::crypto::secret::SecretBytes;

pub const AUTO_LOCK_SECS: u64 = 300;

pub struct VaultSession {
    pub vault_id: String,
    pub dek: SecretBytes,
    pub last_activity: Instant,
}

pub struct AppState {
    pub db_path: std::path::PathBuf,
    pub session: Option<VaultSession>,
    pub failed_unlocks: u32,
    pub next_unlock_allowed_at: Option<Instant>,
}

impl AppState {
    pub fn new(db_path: std::path::PathBuf) -> Self {
        Self { db_path, session: None, failed_unlocks: 0, next_unlock_allowed_at: None }
    }

    pub fn is_unlocked(&self) -> bool {
        self.session.as_ref().map(|s| s.last_activity.elapsed() < Duration::from_secs(AUTO_LOCK_SECS)).unwrap_or(false)
    }

    pub fn touch(&mut self) {
        if let Some(s) = self.session.as_mut() { s.last_activity = Instant::now(); }
    }

    pub fn lock(&mut self) {
        self.session = None; // SecretBytes zeroizes on drop
    }

    pub fn ensure_unlocked(&mut self) -> Result<&VaultSession, crate::errors::AppError> {
        let expired = self.session.as_ref().map(|s| s.last_activity.elapsed() >= Duration::from_secs(AUTO_LOCK_SECS)).unwrap_or(true);
        if self.session.is_none() || expired {
            self.lock();
            return Err(crate::errors::AppError::vault_locked());
        }
        self.touch();
        Ok(self.session.as_ref().unwrap())
    }

    pub fn register_failed_unlock(&mut self) {
        self.failed_unlocks = self.failed_unlocks.saturating_add(1);
        let delay = match self.failed_unlocks {
            0 | 1 => 0,
            2 => 1,
            3 => 2,
            4 => 4,
            5 => 8,
            6 => 16,
            _ => 30,
        };
        self.next_unlock_allowed_at = if delay == 0 { None } else { Some(Instant::now() + Duration::from_secs(delay)) };
    }

    pub fn register_successful_unlock(&mut self) {
        self.failed_unlocks = 0;
        self.next_unlock_allowed_at = None;
    }

    pub fn unlock_delay_remaining(&self) -> Option<Duration> {
        self.next_unlock_allowed_at.and_then(|t| {
            let now = Instant::now();
            if t > now { Some(t - now) } else { None }
        })
    }
}
