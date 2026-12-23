use std::fmt;
use std::io;
use std::path::{Path, PathBuf};

use serde::ser::{Serialize, SerializeStruct, Serializer};

/// Errors that stop a scan entirely.
///
/// Individual unreadable entries never surface here: they are collected in
/// [`crate::ScanResult::issues`] so that one bad file cannot abort a scan.
#[derive(Debug, Clone)]
pub enum ScanError {
    Cancelled,
    NotFound(PathBuf),
    NotADirectory(PathBuf),
    PermissionDenied(PathBuf),
    Io(String),
}

impl ScanError {
    /// Machine readable code consumed by the frontend.
    pub fn code(&self) -> &'static str {
        match self {
            ScanError::Cancelled => "cancelled",
            ScanError::NotFound(_) => "not_found",
            ScanError::NotADirectory(_) => "not_a_directory",
            ScanError::PermissionDenied(_) => "permission_denied",
            ScanError::Io(_) => "io",
        }
    }

    pub fn message(&self) -> String {
        match self {
            ScanError::Cancelled => "The scan was cancelled.".to_string(),
            ScanError::NotFound(path) => {
                format!("The folder could not be found: {}", path.display())
            }
            ScanError::NotADirectory(path) => {
                format!("The selected path is not a folder: {}", path.display())
            }
            ScanError::PermissionDenied(path) => {
                format!("Permission denied while opening: {}", path.display())
            }
            ScanError::Io(message) => message.clone(),
        }
    }

    pub(crate) fn from_io(path: &Path, error: &io::Error) -> Self {
        match error.kind() {
            io::ErrorKind::PermissionDenied => ScanError::PermissionDenied(path.to_path_buf()),
            io::ErrorKind::NotFound => ScanError::NotFound(path.to_path_buf()),
            _ => ScanError::Io(format!("{}: {}", path.display(), error)),
        }
    }
}

impl fmt::Display for ScanError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}", self.message())
    }
}

impl std::error::Error for ScanError {}

impl Serialize for ScanError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: Serializer,
    {
        let mut state = serializer.serialize_struct("ScanError", 2)?;
        state.serialize_field("code", self.code())?;
        state.serialize_field("message", &self.message())?;
        state.end()
    }
}
