use serde::{Deserialize, Serialize};

/// A directory in the scanned tree. `size`, `file_count` and `dir_count` are
/// cumulative: they include every descendant.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanNode {
    pub name: String,
    pub path: String,
    /// Cumulative size in bytes of this directory and every descendant.
    pub size: u64,
    /// Bytes of the files stored directly in this directory.
    pub own_size: u64,
    /// Files stored directly in this directory.
    pub direct_file_count: u64,
    /// Cumulative file count.
    pub file_count: u64,
    /// Cumulative number of subdirectories.
    pub dir_count: u64,
    pub children: Vec<ScanNode>,
    /// The directory could not be read (permissions, vanished, ...).
    pub inaccessible: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LargestFile {
    pub name: String,
    pub path: String,
    pub size: u64,
    /// Lower case extension without the dot; empty when the file has none.
    pub extension: String,
    pub parent_dir: String,
    /// Unix epoch milliseconds, when the platform reports it.
    pub modified_ms: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanIssue {
    pub path: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanResult {
    pub root: ScanNode,
    pub largest_files: Vec<LargestFile>,
    pub total_size: u64,
    pub total_files: u64,
    pub total_dirs: u64,
    /// Entries that could not be read and were skipped.
    pub skipped_entries: u64,
    pub issues: Vec<ScanIssue>,
    pub duration_ms: u64,
    pub finished_at: i64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ScanPhase {
    /// Walking the directory tree.
    Scanning,
    /// Adding up cumulative folder sizes.
    Finalizing,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanProgress {
    pub phase: ScanPhase,
    pub files_scanned: u64,
    pub dirs_scanned: u64,
    pub bytes_scanned: u64,
    /// Directory currently being read, useful for "Scanning <name>..." hints.
    pub current_path: String,
}

#[derive(Debug, Clone)]
pub struct ScanOptions {
    /// How many of the largest files to keep in the result.
    pub max_top_files: usize,
    /// Upper bound for the collected issue list (the skipped counter is exact).
    pub max_issues: usize,
}

impl Default for ScanOptions {
    fn default() -> Self {
        Self {
            max_top_files: 500,
            max_issues: 100,
        }
    }
}
