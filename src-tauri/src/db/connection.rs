use std::path::Path;
use rusqlite::Connection;
use crate::errors::{AppError, AppResult};

pub fn open_db(path: &Path) -> AppResult<Connection> {
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent).map_err(|_| AppError::storage())?;
    }
    let conn = Connection::open(path).map_err(|_| AppError::storage())?;
    conn.execute_batch(
        "PRAGMA journal_mode=WAL;
         PRAGMA foreign_keys=ON;
         PRAGMA synchronous=FULL;"
    ).map_err(|_| AppError::storage())?;
    Ok(conn)
}
