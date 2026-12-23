use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};

use disk_scanner::{scan_folder, validate_root, ScanError, ScanNode, ScanOptions, ScanPhase};
use tempfile::TempDir;

fn write_file(path: &Path, size: usize) {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).expect("create parent dir");
    }
    fs::write(path, vec![b'x'; size]).expect("write file");
}

fn find_child<'a>(node: &'a ScanNode, name: &str) -> &'a ScanNode {
    node.children
        .iter()
        .find(|child| child.name == name)
        .unwrap_or_else(|| panic!("child {name} not found in {}", node.path))
}

fn sample_tree(root: &Path) {
    write_file(&root.join("a.txt"), 100);
    write_file(&root.join("sub1/b.bin"), 200);
    write_file(&root.join("sub1/deeper/c.dat"), 300);
    write_file(&root.join("sub2/d.log"), 50);
}

fn scan(root: &Path) -> disk_scanner::ScanResult {
    let cancel = AtomicBool::new(false);
    scan_folder(root, &ScanOptions::default(), &cancel, &mut |_| {}).expect("scan succeeds")
}

#[test]
fn reports_cumulative_sizes_and_counts() {
    let dir = TempDir::new().unwrap();
    sample_tree(dir.path());

    let result = scan(dir.path());

    assert_eq!(result.total_size, 650);
    assert_eq!(result.total_files, 4);
    assert_eq!(result.total_dirs, 3);
    assert_eq!(result.skipped_entries, 0);
    assert!(result.issues.is_empty());

    let root = &result.root;
    assert_eq!(root.size, 650);
    assert_eq!(root.own_size, 100);
    assert_eq!(root.direct_file_count, 1);
    assert_eq!(root.file_count, 4);
    assert_eq!(root.dir_count, 3);

    let sub1 = find_child(root, "sub1");
    assert_eq!(sub1.size, 500);
    assert_eq!(sub1.own_size, 200);
    assert_eq!(sub1.file_count, 2);
    assert_eq!(sub1.dir_count, 1);

    let deeper = find_child(sub1, "deeper");
    assert_eq!(deeper.size, 300);
    assert_eq!(deeper.children.len(), 0);

    let sub2 = find_child(root, "sub2");
    assert_eq!(sub2.size, 50);
    assert_eq!(sub2.file_count, 1);
}

#[test]
fn lists_largest_files_first() {
    let dir = TempDir::new().unwrap();
    sample_tree(dir.path());

    let result = scan(dir.path());

    let sizes: Vec<u64> = result.largest_files.iter().map(|file| file.size).collect();
    assert_eq!(sizes, vec![300, 200, 100, 50]);

    let biggest = &result.largest_files[0];
    assert_eq!(biggest.name, "c.dat");
    assert_eq!(biggest.extension, "dat");
    // Compare canonical paths: on Windows canonicalize expands the temp
    // directory's short name (RUNNER~1), and the scanner strips the verbatim
    // prefix, so raw string equality is not portable.
    assert_eq!(
        Path::new(&biggest.parent_dir).canonicalize().unwrap(),
        dir.path()
            .canonicalize()
            .unwrap()
            .join("sub1")
            .join("deeper")
    );
    assert!(PathBuf::from(&biggest.path).exists());
    assert!(biggest.modified_ms.is_some());
}

#[test]
fn paths_are_display_friendly() {
    let dir = TempDir::new().unwrap();
    sample_tree(dir.path());

    let result = scan(dir.path());

    // Windows canonicalize returns `\\?\C:\...`; users must never see that.
    assert!(!result.root.path.starts_with(r"\\?\"));
    for file in &result.largest_files {
        assert!(!file.path.starts_with(r"\\?\"), "{}", file.path);
        assert!(!file.parent_dir.starts_with(r"\\?\"), "{}", file.parent_dir);
    }
}

#[test]
fn respects_top_file_limit() {
    let dir = TempDir::new().unwrap();
    for index in 0..20 {
        write_file(&dir.path().join(format!("file-{index}.bin")), index + 1);
    }

    let cancel = AtomicBool::new(false);
    let options = ScanOptions {
        max_top_files: 5,
        max_issues: 10,
    };
    let result = scan_folder(dir.path(), &options, &cancel, &mut |_| {}).unwrap();

    assert_eq!(result.largest_files.len(), 5);
    assert_eq!(result.largest_files[0].size, 20);
    assert_eq!(result.total_files, 20);
}

#[test]
fn scans_empty_directory() {
    let dir = TempDir::new().unwrap();
    let result = scan(dir.path());

    assert_eq!(result.total_size, 0);
    assert_eq!(result.total_files, 0);
    assert_eq!(result.total_dirs, 0);
    assert!(result.largest_files.is_empty());
    assert_eq!(result.root.children.len(), 0);
}

#[test]
fn includes_hidden_files() {
    let dir = TempDir::new().unwrap();
    write_file(&dir.path().join(".hidden"), 42);
    write_file(&dir.path().join(".config/settings.json"), 8);

    let result = scan(dir.path());

    assert_eq!(result.total_files, 2);
    assert_eq!(result.total_size, 50);
    assert!(find_child(&result.root, ".config").size == 8);
}

#[test]
fn handles_unicode_names() {
    let dir = TempDir::new().unwrap();
    write_file(&dir.path().join("Ordner mit Ümlauten/naïve café.txt"), 12);

    let result = scan(dir.path());

    let folder = find_child(&result.root, "Ordner mit Ümlauten");
    assert_eq!(folder.size, 12);
    assert_eq!(result.largest_files[0].name, "naïve café.txt");
}

#[test]
fn handles_deeply_nested_directories() {
    let dir = TempDir::new().unwrap();
    let mut current = dir.path().to_path_buf();
    for index in 0..40 {
        current = current.join(format!("level-{index}"));
    }
    write_file(&current.join("deep.bin"), 64);

    let result = scan(dir.path());

    assert_eq!(result.total_dirs, 40);
    assert_eq!(result.total_size, 64);
    let mut node = &result.root;
    for index in 0..40 {
        node = find_child(node, &format!("level-{index}"));
        assert_eq!(node.size, 64);
    }
    assert_eq!(node.children.len(), 0);
}

#[test]
fn progress_is_reported_and_finalised() {
    let dir = TempDir::new().unwrap();
    sample_tree(dir.path());

    let cancel = AtomicBool::new(false);
    let mut phases = Vec::new();
    let mut last_files = 0;
    let result = scan_folder(
        dir.path(),
        &ScanOptions::default(),
        &cancel,
        &mut |progress| {
            phases.push(progress.phase);
            last_files = progress.files_scanned;
        },
    )
    .unwrap();

    assert_eq!(result.total_files, 4);
    assert_eq!(last_files, 4);
    assert_eq!(phases.last(), Some(&ScanPhase::Finalizing));
}

#[test]
fn cancellation_before_scan_returns_cancelled() {
    let dir = TempDir::new().unwrap();
    sample_tree(dir.path());

    let cancel = AtomicBool::new(true);
    let error = scan_folder(dir.path(), &ScanOptions::default(), &cancel, &mut |_| {}).unwrap_err();
    assert!(matches!(error, ScanError::Cancelled));
    assert_eq!(error.code(), "cancelled");
}

#[test]
fn cancellation_from_progress_callback_stops_the_scan() {
    let dir = TempDir::new().unwrap();
    for index in 0..600 {
        write_file(
            &dir.path()
                .join(format!("dir-{}/file-{index}.bin", index % 7)),
            4,
        );
    }

    let cancel = AtomicBool::new(false);
    let error = scan_folder(dir.path(), &ScanOptions::default(), &cancel, &mut |_| {
        cancel.store(true, Ordering::Relaxed);
    })
    .unwrap_err();

    assert!(matches!(error, ScanError::Cancelled));
}

#[test]
fn missing_path_is_reported() {
    let dir = TempDir::new().unwrap();
    let missing = dir.path().join("does-not-exist");

    let cancel = AtomicBool::new(false);
    let error = scan_folder(&missing, &ScanOptions::default(), &cancel, &mut |_| {}).unwrap_err();

    assert!(matches!(error, ScanError::NotFound(_)));
    assert_eq!(error.code(), "not_found");
}

#[test]
fn file_path_is_rejected() {
    let dir = TempDir::new().unwrap();
    let file = dir.path().join("plain.txt");
    write_file(&file, 5);

    let cancel = AtomicBool::new(false);
    let error = scan_folder(&file, &ScanOptions::default(), &cancel, &mut |_| {}).unwrap_err();

    assert!(matches!(error, ScanError::NotADirectory(_)));
    assert_eq!(error.code(), "not_a_directory");
}

#[test]
fn empty_path_is_rejected() {
    let cancel = AtomicBool::new(false);
    let error =
        scan_folder(Path::new(""), &ScanOptions::default(), &cancel, &mut |_| {}).unwrap_err();
    assert_eq!(error.code(), "io");
}

#[test]
fn validate_root_canonicalises_paths() {
    let dir = TempDir::new().unwrap();
    let resolved = validate_root(dir.path()).unwrap();
    assert_eq!(resolved, fs::canonicalize(dir.path()).unwrap());
}

#[cfg(unix)]
#[test]
fn unreadable_directory_is_skipped_without_failing() {
    use std::os::unix::fs::PermissionsExt;

    let dir = TempDir::new().unwrap();
    write_file(&dir.path().join("readable/file.bin"), 30);
    let locked = dir.path().join("locked");
    fs::create_dir(&locked).unwrap();
    write_file(&locked.join("secret.bin"), 900);
    fs::set_permissions(&locked, fs::Permissions::from_mode(0o000)).unwrap();

    let result = scan(dir.path());

    // Running as root bypasses permission checks, so only assert when denied.
    if result.skipped_entries > 0 {
        assert_eq!(result.total_size, 30);
        assert_eq!(result.skipped_entries, 1);
        assert_eq!(result.issues.len(), 1);
        let locked_node = find_child(&result.root, "locked");
        assert!(locked_node.inaccessible);
        assert_eq!(locked_node.size, 0);
    }

    // Restore permissions so the temp dir can be removed.
    fs::set_permissions(&locked, fs::Permissions::from_mode(0o755)).unwrap();
}

#[cfg(unix)]
#[test]
fn symbolic_link_cycles_are_not_followed() {
    use std::os::unix::fs::symlink;

    let dir = TempDir::new().unwrap();
    write_file(&dir.path().join("data/file.bin"), 20);
    symlink(dir.path(), dir.path().join("data/loop")).unwrap();
    symlink(
        dir.path().join("data/file.bin"),
        dir.path().join("data/alias.bin"),
    )
    .unwrap();

    let result = scan(dir.path());

    // The loop link must not be treated as a directory we descend into.
    assert_eq!(result.total_dirs, 1);
    let data = find_child(&result.root, "data");
    assert_eq!(data.children.len(), 0);
    // Links are reported as skipped rather than counted as files or bytes.
    assert_eq!(data.direct_file_count, 1);
    assert_eq!(result.total_size, 20);
    assert_eq!(result.total_files, 1);
    assert_eq!(result.skipped_entries, 2);
    assert_eq!(result.issues.len(), 2);
    assert!(result
        .issues
        .iter()
        .all(|issue| issue.message.contains("symbolic link")));
}

#[test]
fn repeated_scans_are_stable() {
    let dir = TempDir::new().unwrap();
    sample_tree(dir.path());

    let first = scan(dir.path());
    let second = scan(dir.path());

    assert_eq!(first.total_size, second.total_size);
    assert_eq!(first.total_files, second.total_files);
    assert_eq!(first.root.children.len(), second.root.children.len());
}
