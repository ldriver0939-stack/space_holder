import {
  FileArchive,
  FileAudio,
  FileCode2,
  FileImage,
  FileText,
  FileVideo,
  File as FileIcon,
  FolderSearch,
} from "lucide-react";
import { formatBytes, formatDateTime, type LargestFile } from "@space-holder/shared";
import { IconButton } from "./Button";
import { revealInFolder } from "../services/backend";

const IMAGE = new Set(["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg", "heic", "avif", "tif", "tiff"]);
const VIDEO = new Set(["mp4", "mkv", "mov", "avi", "webm", "wmv", "m4v"]);
const AUDIO = new Set(["mp3", "wav", "flac", "aac", "ogg", "m4a", "wma"]);
const ARCHIVE = new Set(["zip", "rar", "7z", "tar", "gz", "bz2", "xz", "iso", "dmg"]);
const CODE = new Set(["js", "ts", "tsx", "jsx", "json", "rs", "py", "go", "java", "c", "cpp", "h", "css", "html", "sh"]);
const DOCUMENT = new Set(["pdf", "doc", "docx", "txt", "md", "xls", "xlsx", "ppt", "pptx", "csv"]);

export function fileIconFor(extension: string) {
  if (IMAGE.has(extension)) return <FileImage className="h-4 w-4 text-accent" aria-hidden />;
  if (VIDEO.has(extension)) return <FileVideo className="h-4 w-4 text-violet" aria-hidden />;
  if (AUDIO.has(extension)) return <FileAudio className="h-4 w-4 text-indigo" aria-hidden />;
  if (ARCHIVE.has(extension)) return <FileArchive className="h-4 w-4 text-warning" aria-hidden />;
  if (CODE.has(extension)) return <FileCode2 className="h-4 w-4 text-success" aria-hidden />;
  if (DOCUMENT.has(extension)) return <FileText className="h-4 w-4 text-muted" aria-hidden />;
  return <FileIcon className="h-4 w-4 text-subtle" aria-hidden />;
}

interface FileListProps {
  files: LargestFile[];
  onSelect?: (file: LargestFile) => void;
}

/** Compact "largest files" list used by the overview screen. */
export function FileList({ files, onSelect }: FileListProps) {
  if (files.length === 0) {
    return <p className="px-1 py-6 text-center text-sm text-subtle">No files found.</p>;
  }

  return (
    <ul className="divide-y divide-line">
      {files.map((file) => (
        <li key={file.path} className="flex items-center gap-3 py-2">
          {fileIconFor(file.extension)}
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onSelect?.(file)}
              className="block max-w-full truncate text-left text-sm text-content hover:underline"
              title={file.path}
            >
              {file.name}
            </button>
            <div className="truncate text-[0.6875rem] text-subtle" title={file.parentDir}>
              {file.parentDir} · {formatDateTime(file.modifiedMs)}
            </div>
          </div>
          <span className="tabular shrink-0 text-sm font-medium text-content">
            {formatBytes(file.size)}
          </span>
          <IconButton
            label="Open containing folder"
            onClick={() => void revealInFolder(file.path).catch(() => undefined)}
          >
            <FolderSearch className="h-4 w-4" aria-hidden />
          </IconButton>
        </li>
      ))}
    </ul>
  );
}
