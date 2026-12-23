/**
 * Data contract shared by the Rust scanner, the desktop UI and the website.
 * Field names match the serde `camelCase` serialisation used in Rust.
 */

export type ScanPhase = "scanning" | "finalizing";

/** A directory in the scanned tree. Sizes and counts are cumulative (recursive). */
export interface ScanNode {
  name: string;
  path: string;
  /** Cumulative size in bytes of this directory including every descendant. */
  size: number;
  /** Bytes of files stored directly in this directory (excluding subdirectories). */
  ownSize: number;
  /** Files directly inside this directory. */
  directFileCount: number;
  /** Cumulative file count including descendants. */
  fileCount: number;
  /** Cumulative directory count including descendants. */
  dirCount: number;
  children: ScanNode[];
  /** True when the directory could not be read (permission denied, vanished, ...). */
  inaccessible: boolean;
}

export interface LargestFile {
  name: string;
  path: string;
  size: number;
  /** Lower case extension without the dot, empty string when the file has none. */
  extension: string;
  parentDir: string;
  /** Last modification time in milliseconds since the Unix epoch, when available. */
  modifiedMs: number | null;
}

export interface ScanIssue {
  path: string;
  message: string;
}

export interface ScanResult {
  root: ScanNode;
  largestFiles: LargestFile[];
  totalSize: number;
  totalFiles: number;
  totalDirs: number;
  /** Entries that could not be read and were skipped. */
  skippedEntries: number;
  issues: ScanIssue[];
  durationMs: number;
  /** Unix epoch milliseconds when the scan finished. */
  finishedAt: number;
}

export interface ScanProgress {
  scanId: string;
  phase: ScanPhase;
  filesScanned: number;
  dirsScanned: number;
  bytesScanned: number;
  currentPath: string;
}

export type ScanErrorCode =
  | "cancelled"
  | "not_found"
  | "not_a_directory"
  | "permission_denied"
  | "io"
  | "busy"
  | "invalid_path";

export interface ScanErrorPayload {
  code: ScanErrorCode;
  message: string;
}

export type SortDirection = "asc" | "desc";

export type FolderSortMode =
  | "size-desc"
  | "size-asc"
  | "name-asc"
  | "name-desc";

export type FileSortField = "size" | "name" | "extension" | "modified";

export interface SortState {
  field: FileSortField;
  direction: SortDirection;
}

export type ThemePreference = "light" | "dark" | "system";
