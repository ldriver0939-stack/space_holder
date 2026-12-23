import { Folder, FolderOpen } from "lucide-react";
import { formatBytes, formatCount, formatPercent, type ScanNode } from "@space-holder/shared";

interface FolderListProps {
  nodes: ScanNode[];
  total: number;
  onOpen?: (node: ScanNode) => void;
  emptyLabel?: string;
  showBar?: boolean;
}

export function FolderList({
  nodes,
  total,
  onOpen,
  emptyLabel = "No subfolders here.",
  showBar = true,
}: FolderListProps) {
  if (nodes.length === 0) {
    return <p className="px-1 py-6 text-center text-sm text-subtle">{emptyLabel}</p>;
  }

  return (
    <ul className="space-y-1.5">
      {nodes.map((node) => {
        const share = total > 0 ? node.size / total : 0;
        return (
          <li key={node.path}>
            <button
              type="button"
              onClick={() => onOpen?.(node)}
              className="group w-full rounded-xl border border-transparent px-2 py-2 text-left transition-colors hover:border-line hover:bg-surface-muted"
            >
              <div className="flex items-center gap-2.5">
                {onOpen ? (
                  <FolderOpen
                    className="h-4 w-4 shrink-0 text-accent opacity-80 group-hover:opacity-100"
                    aria-hidden
                  />
                ) : (
                  <Folder className="h-4 w-4 shrink-0 text-accent opacity-80" aria-hidden />
                )}
                <span className="min-w-0 flex-1 truncate text-sm text-content">
                  {node.name}
                </span>
                <span className="tabular shrink-0 text-xs text-muted">
                  {formatPercent(share)}
                </span>
                <span className="tabular shrink-0 text-sm font-medium text-content">
                  {formatBytes(node.size)}
                </span>
              </div>
              {showBar && (
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(share * 100, share > 0 ? 1.5 : 0)}%`,
                        backgroundImage:
                          "linear-gradient(90deg, var(--accent), var(--indigo))",
                      }}
                    />
                  </div>
                  <span className="tabular shrink-0 text-[0.6875rem] text-subtle">
                    {formatCount(node.fileCount)} {node.fileCount === 1 ? "file" : "files"}
                  </span>
                </div>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
