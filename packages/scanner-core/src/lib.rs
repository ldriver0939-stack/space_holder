//! Filesystem size scanner for *Where Did My Disk Space Go?*
//!
//! The crate is deliberately free of Tauri and UI dependencies so it can be
//! unit tested on any platform and reused by other frontends.
//!
//! ```no_run
//! use std::sync::atomic::AtomicBool;
//! use disk_scanner::{scan_folder, ScanOptions};
//!
//! let cancel = AtomicBool::new(false);
//! let result = scan_folder(
//!     std::path::Path::new("."),
//!     &ScanOptions::default(),
//!     &cancel,
//!     &mut |_progress| {},
//! )?;
//! println!("{} bytes", result.total_size);
//! # Ok::<(), disk_scanner::ScanError>(())
//! ```

mod error;
mod model;
mod top_files;
mod walk;

pub use error::ScanError;
pub use model::{
    LargestFile, ScanIssue, ScanNode, ScanOptions, ScanPhase, ScanProgress, ScanResult,
};
pub use walk::{scan_folder, validate_root};
