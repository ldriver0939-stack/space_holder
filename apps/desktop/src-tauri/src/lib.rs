use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;

use disk_scanner::{scan_folder, ScanOptions};
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, State};

const EVENT_PROGRESS: &str = "scan-progress";
const EVENT_COMPLETE: &str = "scan-complete";
const EVENT_CANCELLED: &str = "scan-cancelled";
const EVENT_FAILED: &str = "scan-failed";

/// Holds the cancellation flags of running scans. Only one scan runs at a time
/// so memory usage stays predictable.
#[derive(Default)]
struct ScannerState {
    active: Mutex<HashMap<String, Arc<AtomicBool>>>,
}

impl ScannerState {
    fn register(&self, scan_id: &str) -> Result<Arc<AtomicBool>, ScanCommandError> {
        let mut active = self.active.lock().expect("scanner state poisoned");
        if !active.is_empty() {
            return Err(ScanCommandError::new(
                "busy",
                "A scan is already running. Cancel it before starting another one.",
            ));
        }
        let flag = Arc::new(AtomicBool::new(false));
        active.insert(scan_id.to_string(), Arc::clone(&flag));
        Ok(flag)
    }

    fn cancel(&self, scan_id: &str) -> bool {
        let active = self.active.lock().expect("scanner state poisoned");
        match active.get(scan_id) {
            Some(flag) => {
                flag.store(true, Ordering::SeqCst);
                true
            }
            None => false,
        }
    }

    fn release(&self, scan_id: &str) {
        let mut active = self.active.lock().expect("scanner state poisoned");
        active.remove(scan_id);
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct ScanCommandError {
    code: String,
    message: String,
}

impl ScanCommandError {
    fn new(code: impl Into<String>, message: impl Into<String>) -> Self {
        Self {
            code: code.into(),
            message: message.into(),
        }
    }
}

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct ProgressPayload {
    scan_id: String,
    #[serde(flatten)]
    progress: disk_scanner::ScanProgress,
}

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct CompletePayload {
    scan_id: String,
    result: disk_scanner::ScanResult,
}

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct FailedPayload {
    scan_id: String,
    error: disk_scanner::ScanError,
}

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct CancelledPayload {
    scan_id: String,
}

/// Starts a scan on a background thread. Progress and the final result are
/// delivered as events so the UI never blocks.
#[tauri::command]
fn start_scan(
    app: AppHandle,
    state: State<'_, ScannerState>,
    scan_id: String,
    path: String,
    max_top_files: Option<usize>,
) -> Result<(), ScanCommandError> {
    let root = PathBuf::from(&path);

    // Validate up front so the UI can show a precise error.
    if let Err(error) = disk_scanner::validate_root(&root) {
        return Err(ScanCommandError::new(error.code(), error.message()));
    }

    let cancel = state.register(&scan_id)?;
    let options = ScanOptions {
        max_top_files: max_top_files.unwrap_or(500).clamp(10, 5_000),
        max_issues: 100,
    };

    let thread_scan_id = scan_id.clone();
    thread::Builder::new()
        .name("disk-scan".to_string())
        .spawn(move || {
            let progress_handle = app.clone();
            let progress_scan_id = thread_scan_id.clone();

            let outcome = scan_folder(&root, &options, &cancel, &mut |progress| {
                let _ = progress_handle.emit(
                    EVENT_PROGRESS,
                    ProgressPayload {
                        scan_id: progress_scan_id.clone(),
                        progress,
                    },
                );
            });

            match outcome {
                Ok(result) => {
                    let _ = app.emit(
                        EVENT_COMPLETE,
                        CompletePayload {
                            scan_id: thread_scan_id.clone(),
                            result,
                        },
                    );
                }
                Err(disk_scanner::ScanError::Cancelled) => {
                    let _ = app.emit(
                        EVENT_CANCELLED,
                        CancelledPayload {
                            scan_id: thread_scan_id.clone(),
                        },
                    );
                }
                Err(error) => {
                    let _ = app.emit(
                        EVENT_FAILED,
                        FailedPayload {
                            scan_id: thread_scan_id.clone(),
                            error,
                        },
                    );
                }
            }

            app.state::<ScannerState>().release(&thread_scan_id);
        })
        .map_err(|error| {
            state.release(&scan_id);
            ScanCommandError::new("io", format!("Could not start the scan thread: {error}"))
        })?;

    Ok(())
}

/// Requests cancellation of a running scan. Returns true when a scan was found.
#[tauri::command]
fn cancel_scan(state: State<'_, ScannerState>, scan_id: String) -> bool {
    state.cancel(&scan_id)
}

/// Small, non-sensitive facts about the running build, shown in Settings.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct AppInfo {
    name: String,
    version: String,
    tauri_version: String,
    platform: String,
    arch: String,
}

#[tauri::command]
fn app_info(app: AppHandle) -> AppInfo {
    AppInfo {
        name: app.package_info().name.clone(),
        version: app.package_info().version.to_string(),
        tauri_version: tauri::VERSION.to_string(),
        platform: std::env::consts::OS.to_string(),
        arch: std::env::consts::ARCH.to_string(),
    }
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(ScannerState::default())
        .invoke_handler(tauri::generate_handler![start_scan, cancel_scan, app_info])
        .run(tauri::generate_context!())
        .expect("error while running the application");
}
