use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Instant, SystemTime, UNIX_EPOCH};

use crate::error::ScanError;
use crate::model::{
    LargestFile, ScanIssue, ScanNode, ScanOptions, ScanPhase, ScanProgress, ScanResult,
};
use crate::top_files::TopFiles;

/// How many directory entries to read between progress callbacks.
const ENTRIES_PER_PROGRESS: u32 = 256;
/// Also emit progress when this much time passed, so slow disks still update.
const PROGRESS_INTERVAL_MS: u128 = 100;

struct Node {
    name: String,
    path: PathBuf,
    own_size: u64,
    direct_files: u64,
    children: Vec<usize>,
    inaccessible: bool,
}

/// Resolves and validates the folder to scan.
pub fn validate_root(path: &Path) -> Result<PathBuf, ScanError> {
    if path.as_os_str().is_empty() {
        return Err(ScanError::Io("No folder was selected.".to_string()));
    }
    let canonical = fs::canonicalize(path).map_err(|error| ScanError::from_io(path, &error))?;
    let metadata =
        fs::metadata(&canonical).map_err(|error| ScanError::from_io(&canonical, &error))?;
    if !metadata.is_dir() {
        return Err(ScanError::NotADirectory(canonical));
    }
    Ok(canonical)
}

/// Recursively scans `root` and returns cumulative folder sizes plus the
/// largest files found.
///
/// The walk is iterative (no recursion, so deep trees are safe) and checks
/// `cancel` between entries. Symbolic links are never followed, which makes
/// directory cycles impossible.
pub fn scan_folder(
    root: &Path,
    options: &ScanOptions,
    cancel: &AtomicBool,
    on_progress: &mut dyn FnMut(ScanProgress),
) -> Result<ScanResult, ScanError> {
    let started = Instant::now();
    let root_path = validate_root(root)?;
    let root_name = display_name(&root_path);

    let mut nodes: Vec<Node> = vec![Node {
        name: root_name,
        path: root_path.clone(),
        own_size: 0,
        direct_files: 0,
        children: Vec::new(),
        inaccessible: false,
    }];
    let mut top_files = TopFiles::new(options.max_top_files);
    let mut issues: Vec<ScanIssue> = Vec::new();
    let mut skipped_entries: u64 = 0;
    let mut files_scanned: u64 = 0;
    let mut bytes_scanned: u64 = 0;
    let mut dirs_scanned: u64 = 1;
    let mut pending_entries: u32 = 0;
    let mut last_progress = Instant::now();

    let mut stack: Vec<usize> = vec![0];

    while let Some(index) = stack.pop() {
        if cancel.load(Ordering::Relaxed) {
            return Err(ScanError::Cancelled);
        }

        let dir_path = nodes[index].path.clone();
        let read_dir = match fs::read_dir(&dir_path) {
            Ok(read_dir) => read_dir,
            Err(error) => {
                nodes[index].inaccessible = true;
                skipped_entries += 1;
                record_issue(
                    &mut issues,
                    options.max_issues,
                    &dir_path,
                    format!("Could not open folder: {error}"),
                );
                continue;
            }
        };

        for entry in read_dir {
            if cancel.load(Ordering::Relaxed) {
                return Err(ScanError::Cancelled);
            }
            pending_entries += 1;

            let entry = match entry {
                Ok(entry) => entry,
                Err(error) => {
                    skipped_entries += 1;
                    record_issue(
                        &mut issues,
                        options.max_issues,
                        &dir_path,
                        format!("Could not read entry: {error}"),
                    );
                    continue;
                }
            };

            let path = entry.path();
            // `file_type` comes from the directory entry, so it describes the
            // link itself and not its target.
            let file_type = match entry.file_type() {
                Ok(file_type) => file_type,
                Err(error) => {
                    skipped_entries += 1;
                    record_issue(
                        &mut issues,
                        options.max_issues,
                        &path,
                        format!("Could not read entry type: {error}"),
                    );
                    continue;
                }
            };

            if file_type.is_dir() {
                nodes.push(Node {
                    name: display_name(&path),
                    path,
                    own_size: 0,
                    direct_files: 0,
                    children: Vec::new(),
                    inaccessible: false,
                });
                let child_index = nodes.len() - 1;
                nodes[index].children.push(child_index);
                stack.push(child_index);
                dirs_scanned += 1;
            } else if file_type.is_file() {
                let metadata = match entry.metadata() {
                    Ok(metadata) => metadata,
                    Err(error) => {
                        skipped_entries += 1;
                        record_issue(
                            &mut issues,
                            options.max_issues,
                            &path,
                            format!("Could not read file information: {error}"),
                        );
                        continue;
                    }
                };
                let size = metadata.len();
                nodes[index].own_size += size;
                nodes[index].direct_files += 1;
                files_scanned += 1;
                bytes_scanned += size;
                top_files.push(&path, size, modified_ms(&metadata));
            } else if file_type.is_symlink() {
                // Links are never followed: their own length is just the target
                // path, and following them can duplicate data or loop forever.
                skipped_entries += 1;
                record_issue(
                    &mut issues,
                    options.max_issues,
                    &path,
                    "Skipped symbolic link (links are not followed)".to_string(),
                );
            }
            // Sockets, pipes and device nodes are intentionally ignored.

            if pending_entries >= ENTRIES_PER_PROGRESS
                || last_progress.elapsed().as_millis() >= PROGRESS_INTERVAL_MS
            {
                pending_entries = 0;
                last_progress = Instant::now();
                on_progress(ScanProgress {
                    phase: ScanPhase::Scanning,
                    files_scanned,
                    dirs_scanned,
                    bytes_scanned,
                    current_path: display_path(&dir_path),
                });
            }
        }
    }

    on_progress(ScanProgress {
        phase: ScanPhase::Finalizing,
        files_scanned,
        dirs_scanned,
        bytes_scanned,
        current_path: display_path(&root_path),
    });

    if cancel.load(Ordering::Relaxed) {
        return Err(ScanError::Cancelled);
    }

    // Children always have a larger index than their parent, so a single
    // reverse pass rolls every subtree up into its ancestors.
    let node_count = nodes.len();
    let mut sizes = vec![0u64; node_count];
    let mut file_counts = vec![0u64; node_count];
    let mut dir_counts = vec![0u64; node_count];

    for index in (0..node_count).rev() {
        let mut size = nodes[index].own_size;
        let mut files = nodes[index].direct_files;
        let mut dirs = 0u64;
        for &child in &nodes[index].children {
            size += sizes[child];
            files += file_counts[child];
            dirs += dir_counts[child] + 1;
        }
        sizes[index] = size;
        file_counts[index] = files;
        dir_counts[index] = dirs;
    }

    let mut built: Vec<Option<ScanNode>> = (0..node_count).map(|_| None).collect();
    for index in (0..node_count).rev() {
        let children: Vec<ScanNode> = nodes[index]
            .children
            .iter()
            .filter_map(|&child| built[child].take())
            .collect();
        built[index] = Some(ScanNode {
            name: nodes[index].name.clone(),
            path: display_path(&nodes[index].path),
            size: sizes[index],
            own_size: nodes[index].own_size,
            direct_file_count: nodes[index].direct_files,
            file_count: file_counts[index],
            dir_count: dir_counts[index],
            children,
            inaccessible: nodes[index].inaccessible,
        });
    }

    let root_node = built[0]
        .take()
        .ok_or_else(|| ScanError::Io("The scan produced no result.".to_string()))?;

    let largest_files: Vec<LargestFile> = top_files.into_sorted_vec();

    Ok(ScanResult {
        total_size: root_node.size,
        total_files: root_node.file_count,
        total_dirs: root_node.dir_count,
        root: root_node,
        largest_files,
        skipped_entries,
        issues,
        duration_ms: started.elapsed().as_millis() as u64,
        finished_at: now_ms(),
    })
}

/// Formats a path for the UI.
///
/// `fs::canonicalize` returns verbatim paths on Windows (`\\?\C:\Users\...`),
/// which would otherwise leak into every folder and file row.
pub(crate) fn display_path(path: &Path) -> String {
    let text = path.to_string_lossy();
    if let Some(rest) = text.strip_prefix(r"\\?\UNC\") {
        format!(r"\\{rest}")
    } else if let Some(rest) = text.strip_prefix(r"\\?\") {
        rest.to_string()
    } else {
        text.into_owned()
    }
}

fn display_name(path: &Path) -> String {
    path.file_name()
        .map(|name| name.to_string_lossy().into_owned())
        .unwrap_or_else(|| path.to_string_lossy().into_owned())
}

fn record_issue(issues: &mut Vec<ScanIssue>, max_issues: usize, path: &Path, message: String) {
    if issues.len() < max_issues {
        issues.push(ScanIssue {
            path: display_path(path),
            message,
        });
    }
}

fn modified_ms(metadata: &fs::Metadata) -> Option<i64> {
    metadata
        .modified()
        .ok()
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map(|duration| duration.as_millis() as i64)
}

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_millis() as i64)
        .unwrap_or(0)
}
