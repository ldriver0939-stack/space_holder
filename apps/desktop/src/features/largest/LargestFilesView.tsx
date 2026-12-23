import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  FolderSearch,
  Search,
} from "lucide-react";
import {
  fileExtension,
  filterFiles,
  formatBytes,
  formatCount,
  formatDateTime,
  sortFiles,
  uniqueExtensions,
  type FileSortField,
  type SortState,
} from "@space-holder/shared";
import type { ScanController } from "../../hooks/useScanController";
import { useSettings } from "../../hooks/useSettings";
import { Button, IconButton } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { Panel } from "../../components/Panel";
import { fileIconFor } from "../../components/FileList";
import { revealInFolder } from "../../services/backend";

const COLUMNS: Array<{ field: FileSortField; label: string; className: string }> = [
  { field: "name", label: "File name", className: "text-left" },
  { field: "size", label: "Size", className: "text-right" },
  { field: "extension", label: "Type", className: "text-left" },
  { field: "modified", label: "Last modified", className: "text-left" },
];

interface LargestFilesViewProps {
  controller: ScanController;
}

export function LargestFilesView({ controller }: LargestFilesViewProps) {
  const { result } = controller;
  const { settings } = useSettings();
  const [query, setQuery] = useState("");
  const [extension, setExtension] = useState<string>("");
  const [sort, setSort] = useState<SortState>({ field: "size", direction: "desc" });
  const [page, setPage] = useState(0);

  useEffect(() => {
    setQuery("");
    setExtension("");
    setPage(0);
    setSort({ field: "size", direction: "desc" });
  }, [result]);

  useEffect(() => {
    setPage(0);
  }, [query, extension, sort.field, sort.direction]);

  const extensions = useMemo(
    () => (result ? uniqueExtensions(result.largestFiles) : []),
    [result],
  );

  const filtered = useMemo(() => {
    if (!result) return [];
    const matches = filterFiles(result.largestFiles, {
      query,
      extension: extension || null,
    });
    return sortFiles(matches, sort);
  }, [result, query, extension, sort]);

  const pageSize = settings.filesPerPage;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const pageFiles = filtered.slice(currentPage * pageSize, currentPage * pageSize + pageSize);

  if (!result) {
    return (
      <Panel>
        <EmptyState
          icon={<FileSearch className="h-6 w-6" aria-hidden />}
          title="No files to list yet"
          description="Scan a folder from the Overview screen to see the biggest files inside it."
        />
      </Panel>
    );
  }

  const toggleSort = (field: FileSortField) => {
    setSort((current) =>
      current.field === field
        ? { field, direction: current.direction === "desc" ? "asc" : "desc" }
        : { field, direction: field === "name" || field === "extension" ? "asc" : "desc" },
    );
  };

  return (
    <Panel
      title="Largest files"
      subtitle={`${formatCount(filtered.length)} of ${formatCount(result.largestFiles.length)} tracked files · largest first by default`}
      padded={false}
      actions={
        <span className="chip">
          Tracking top {formatCount(settings.maxTopFiles)} — change in Settings
        </span>
      }
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <div className="relative min-w-[12rem] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-subtle"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by file name or path"
            aria-label="Search files"
            className="input pl-8"
          />
        </div>
        <select
          value={extension}
          onChange={(event) => setExtension(event.target.value)}
          aria-label="Filter by file type"
          className="input w-auto py-1.5 text-xs"
        >
          <option value="">All file types</option>
          {extensions.map((value) => (
            <option key={value} value={value}>
              .{value}
            </option>
          ))}
        </select>
        {(query || extension) && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setQuery("");
              setExtension("");
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      <div className="max-h-[calc(100vh-22rem)] overflow-auto scroll-thin">
        <table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-surface">
            <tr className="border-b border-line">
              {COLUMNS.map((column) => {
                const active = sort.field === column.field;
                return (
                  <th key={column.field} scope="col" className={`${column.className} px-4 py-2`}>
                    <button
                      type="button"
                      onClick={() => toggleSort(column.field)}
                      className={`inline-flex items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-wider transition-colors ${
                        active ? "text-accent" : "text-subtle hover:text-content"
                      }`}
                      aria-label={`Sort by ${column.label}`}
                    >
                      {column.label}
                      {active &&
                        (sort.direction === "desc" ? (
                          <ArrowDown className="h-3 w-3" aria-hidden />
                        ) : (
                          <ArrowUp className="h-3 w-3" aria-hidden />
                        ))}
                    </button>
                  </th>
                );
              })}
              <th scope="col" className="px-4 py-2 text-left">
                <span className="table-head">Folder</span>
              </th>
              <th scope="col" className="px-4 py-2 text-right">
                <span className="table-head">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {pageFiles.map((file) => (
              <tr
                key={file.path}
                className="border-b border-line/60 transition-colors last:border-0 hover:bg-surface-muted"
              >
                <td className="max-w-[22rem] px-4 py-2">
                  <div className="flex items-center gap-2">
                    {fileIconFor(file.extension || fileExtension(file.name))}
                    <span className="truncate text-content" title={file.path}>
                      {file.name}
                    </span>
                  </div>
                </td>
                <td className="tabular whitespace-nowrap px-4 py-2 text-right font-medium text-content">
                  {formatBytes(file.size)}
                </td>
                <td className="px-4 py-2">
                  <span className="chip border-transparent bg-surface-muted px-1.5 py-0 text-[0.625rem]">
                    {file.extension || "none"}
                  </span>
                </td>
                <td className="tabular whitespace-nowrap px-4 py-2 text-xs text-muted">
                  {formatDateTime(file.modifiedMs)}
                </td>
                <td className="max-w-[18rem] px-4 py-2">
                  <span className="block truncate font-mono text-[0.6875rem] text-subtle" title={file.parentDir}>
                    {file.parentDir}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-2 text-right">
                  <IconButton
                    label={`Open the folder that contains ${file.name}`}
                    onClick={() => void revealInFolder(file.path).catch(() => undefined)}
                  >
                    <FolderSearch className="h-4 w-4" aria-hidden />
                  </IconButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {pageFiles.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-subtle">
            No files match the current filters.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3">
        <p className="tabular text-xs text-subtle">
          {filtered.length === 0
            ? "No results"
            : `Showing ${formatCount(currentPage * pageSize + 1)}–${formatCount(
                Math.min((currentPage + 1) * pageSize, filtered.length),
              )} of ${formatCount(filtered.length)}`}
        </p>
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            icon={<ChevronLeft className="h-3.5 w-3.5" aria-hidden />}
            onClick={() => setPage((value) => Math.max(0, value - 1))}
            disabled={currentPage === 0}
          >
            Previous
          </Button>
          <span className="tabular px-2 text-xs text-muted">
            {currentPage + 1} / {pageCount}
          </span>
          <Button
            size="sm"
            variant="ghost"
            iconRight={<ChevronRight className="h-3.5 w-3.5" aria-hidden />}
            onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))}
            disabled={currentPage >= pageCount - 1}
          >
            Next
          </Button>
        </div>
      </div>
    </Panel>
  );
}
