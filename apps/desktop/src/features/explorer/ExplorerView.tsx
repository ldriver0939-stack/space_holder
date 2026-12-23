import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  CornerUpLeft,
  Folder,
  FolderOpen,
  Search,
  ArrowUpRight,
} from "lucide-react";
import {
  collectFolders,
  findNodeByPath,
  formatBytes,
  formatCount,
  formatPercent,
  pathToNode,
  sortNodes,
  type FolderSortMode,
  type ScanNode,
} from "@space-holder/shared";
import type { ScanController } from "../../hooks/useScanController";
import { useSettings } from "../../hooks/useSettings";
import { Button, IconButton } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { FolderList } from "../../components/FolderList";
import { Panel } from "../../components/Panel";
import { PathBar } from "../../components/PathBar";
import { ProgressBar } from "../../components/ProgressBar";

const SORT_LABELS: Record<FolderSortMode, string> = {
  "size-desc": "Largest first",
  "size-asc": "Smallest first",
  "name-asc": "Name A → Z",
  "name-desc": "Name Z → A",
};

interface ExplorerViewProps {
  controller: ScanController;
  /** Requests coming from the overview treemap ("open this folder here"). */
  focusRequest?: { path: string; token: number } | null;
}

interface Row {
  node: ScanNode;
  depth: number;
  parentSize: number;
  expanded: boolean;
}

export function ExplorerView({ controller, focusRequest }: ExplorerViewProps) {
  const { result } = controller;
  const { settings } = useSettings();
  const [sortMode, setSortMode] = useState<FolderSortMode>(settings.defaultFolderSort);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [focusPath, setFocusPath] = useState<string | null>(null);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!result) return;
    setExpanded(new Set([result.root.path]));
    setFocusPath(result.root.path);
    setSelectedPath(result.root.path);
    setQuery("");
  }, [result]);

  useEffect(() => {
    if (!focusRequest || !result) return;
    if (!findNodeByPath(result.root, focusRequest.path)) return;
    setFocusPath(focusRequest.path);
    setSelectedPath(focusRequest.path);
    setExpanded((current) => {
      const next = new Set(current);
      for (const node of pathToNode(result.root, focusRequest.path)) next.add(node.path);
      return next;
    });
  }, [focusRequest, result]);

  const focusNode = useMemo(() => {
    if (!result) return null;
    return findNodeByPath(result.root, focusPath ?? result.root.path) ?? result.root;
  }, [result, focusPath]);

  const trail = useMemo(
    () => (result && focusNode ? pathToNode(result.root, focusNode.path) : []),
    [result, focusNode],
  );

  const rows = useMemo(() => {
    if (!focusNode) return [];
    const output: Row[] = [];
    const walk = (node: ScanNode, depth: number, parentSize: number) => {
      output.push({
        node,
        depth,
        parentSize,
        expanded: expanded.has(node.path),
      });
      if (expanded.has(node.path)) {
        for (const child of sortNodes(node.children, sortMode)) {
          walk(child, depth + 1, node.size);
        }
      }
    };
    walk(focusNode, 0, focusNode.size);
    return output;
  }, [focusNode, expanded, sortMode]);

  const searchResults = useMemo(() => {
    if (!result || query.trim().length === 0) return null;
    const needle = query.trim().toLowerCase();
    return collectFolders(result.root)
      .filter((node) => node.name.toLowerCase().includes(needle))
      .slice(0, 300);
  }, [result, query]);

  const selected = useMemo(() => {
    if (!result || !selectedPath) return null;
    return findNodeByPath(result.root, selectedPath);
  }, [result, selectedPath]);

  if (!result) {
    return (
      <Panel>
        <EmptyState
          icon={<Folder className="h-6 w-6" aria-hidden />}
          title="No folder tree yet"
          description="Scan a folder from the Overview screen and its directory structure will appear here."
        />
      </Panel>
    );
  }

  const toggle = (path: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const expandAll = () => {
    const next = new Set<string>();
    const walk = (node: ScanNode) => {
      if (node.children.length > 0) {
        next.add(node.path);
        for (const child of node.children) walk(child);
      }
    };
    walk(focusNode ?? result.root);
    setExpanded(next);
  };

  const collapseAll = () => {
    setExpanded(new Set(focusNode ? [focusNode.path] : []));
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
      <Panel
        title="Folder tree"
        subtitle={
          focusNode
            ? `${formatBytes(focusNode.size)} · ${formatCount(focusNode.fileCount)} files · ${formatCount(focusNode.dirCount)} folders`
            : undefined
        }
        actions={
          <>
            <IconButton label="Expand all folders" onClick={expandAll}>
              <ChevronsUpDown className="h-4 w-4" aria-hidden />
            </IconButton>
            <IconButton label="Collapse all folders" onClick={collapseAll}>
              <ChevronsDownUp className="h-4 w-4" aria-hidden />
            </IconButton>
          </>
        }
        padded={false}
      >
        <div className="border-b border-line px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[12rem] flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-subtle"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search folder names"
                aria-label="Search folder names"
                className="input pl-8"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-subtle">
              <span className="sr-only">Sort folders</span>
              <select
                value={sortMode}
                onChange={(event) => setSortMode(event.target.value as FolderSortMode)}
                className="input w-auto py-1.5 text-xs"
                aria-label="Sort folders"
              >
                {Object.entries(SORT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <nav aria-label="Folder location" className="mt-2.5 flex flex-wrap items-center gap-1 text-xs">
            {trail.map((node, index) => {
              const isLast = index === trail.length - 1;
              return (
                <span key={node.path} className="flex min-w-0 items-center gap-1">
                  {index > 0 && <ChevronRight className="h-3 w-3 text-subtle" aria-hidden />}
                  <button
                    type="button"
                    onClick={() => {
                      setFocusPath(node.path);
                      setSelectedPath(node.path);
                      setExpanded((current) => new Set(current).add(node.path));
                    }}
                    disabled={isLast}
                    className={`max-w-[14rem] truncate rounded px-1 py-0.5 ${
                      isLast
                        ? "font-semibold text-content"
                        : "text-muted hover:bg-surface-muted hover:text-content"
                    }`}
                  >
                    {node.name}
                  </button>
                </span>
              );
            })}
            {trail.length > 1 && (
              <Button
                size="sm"
                variant="ghost"
                icon={<CornerUpLeft className="h-3.5 w-3.5" aria-hidden />}
                onClick={() => {
                  const parent = trail[trail.length - 2];
                  if (parent) {
                    setFocusPath(parent.path);
                    setSelectedPath(parent.path);
                  }
                }}
              >
                Up one level
              </Button>
            )}
          </nav>
        </div>

        <div className="max-h-[calc(100vh-20rem)] overflow-auto scroll-thin py-2">
          {searchResults ? (
            searchResults.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-subtle">
                No folders match “{query.trim()}”.
              </p>
            ) : (
              <ul role="tree" aria-label="Folder search results">
                {searchResults.map((node) => (
                  <li key={node.path} role="none">
                    <button
                      type="button"
                      role="treeitem"
                      aria-selected={selectedPath === node.path}
                      onClick={() => {
                        setSelectedPath(node.path);
                        setFocusPath(node.path);
                        setQuery("");
                      }}
                      className="flex w-full items-center gap-2 px-4 py-1.5 text-left hover:bg-surface-muted"
                    >
                      <Folder className="h-4 w-4 shrink-0 text-accent" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-content">{node.name}</span>
                        <span className="block truncate font-mono text-[0.625rem] text-subtle">
                          {node.path}
                        </span>
                      </span>
                      <span className="tabular shrink-0 text-xs text-muted">
                        {formatBytes(node.size)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <ul role="tree" aria-label="Folder tree">
              {rows.map((row) => (
                <TreeRow
                  key={row.node.path}
                  row={row}
                  selected={selectedPath === row.node.path}
                  onToggle={() => toggle(row.node.path)}
                  onSelect={() => setSelectedPath(row.node.path)}
                />
              ))}
            </ul>
          )}
        </div>
      </Panel>

      <div className="flex flex-col gap-4">
        {selected ? (
          <>
            <Panel title={selected.name} subtitle="Folder details">
              <div className="space-y-3">
                <div>
                  <div className="flex items-baseline justify-between">
                    <span className="tabular text-2xl font-semibold tracking-tight text-content">
                      {formatBytes(selected.size)}
                    </span>
                    <span className="tabular text-xs text-muted">
                      {formatPercent(result.totalSize ? selected.size / result.totalSize : 0)} of
                      scan
                    </span>
                  </div>
                  <ProgressBar
                    className="mt-2"
                    value={result.totalSize ? selected.size / result.totalSize : 0}
                    tone="violet"
                  />
                </div>
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <Detail label="Files" value={formatCount(selected.fileCount)} />
                  <Detail label="Subfolders" value={formatCount(selected.dirCount)} />
                  <Detail
                    label="Direct files"
                    value={formatCount(selected.directFileCount)}
                  />
                  <Detail label="Direct size" value={formatBytes(selected.ownSize)} />
                </dl>
                <PathBar path={selected.path} />
                {selected.children.length > 0 && (
                  <Button
                    variant="secondary"
                    className="w-full"
                    icon={<ArrowUpRight className="h-4 w-4" aria-hidden />}
                    onClick={() => {
                      setFocusPath(selected.path);
                      setExpanded((current) => new Set(current).add(selected.path));
                    }}
                  >
                    Open this folder as the tree root
                  </Button>
                )}
                {selected.inaccessible && (
                  <p className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
                    This folder could not be read completely. Sizes may be incomplete.
                  </p>
                )}
              </div>
            </Panel>

            <Panel
              title="Biggest subfolders"
              subtitle={`${selected.children.length} in total`}
              bodyClassName="max-h-[320px] overflow-auto scroll-thin"
            >
              <FolderList
                nodes={sortNodes(selected.children, "size-desc").slice(0, 10)}
                total={selected.size}
                onOpen={(node) => {
                  setSelectedPath(node.path);
                  setExpanded((current) => new Set(current).add(selected.path));
                }}
              />
            </Panel>
          </>
        ) : (
          <Panel>
            <EmptyState
              compact
              icon={<FolderOpen className="h-5 w-5" aria-hidden />}
              title="Pick a folder"
              description="Select a folder in the tree to see its details."
            />
          </Panel>
        )}
      </div>
    </div>
  );
}

function TreeRow({
  row,
  selected,
  onToggle,
  onSelect,
}: {
  row: Row;
  selected: boolean;
  onToggle: () => void;
  onSelect: () => void;
}) {
  const { node, depth, parentSize, expanded } = row;
  const hasChildren = node.children.length > 0;
  const share = parentSize > 0 ? node.size / parentSize : 0;

  return (
    <li role="none">
      <div
        role="treeitem"
        aria-expanded={hasChildren ? expanded : undefined}
        aria-selected={selected}
        aria-level={depth + 1}
        tabIndex={0}
        onClick={onSelect}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" && hasChildren && !expanded) {
            event.preventDefault();
            onToggle();
          } else if (event.key === "ArrowLeft" && hasChildren && expanded) {
            event.preventDefault();
            onToggle();
          } else if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onSelect();
          }
        }}
        className={`group flex cursor-pointer items-center gap-1.5 py-1.5 pr-4 transition-colors ${
          selected ? "bg-accent-soft" : "hover:bg-surface-muted"
        }`}
        style={{ paddingLeft: `${8 + depth * 18}px` }}
      >
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            if (hasChildren) onToggle();
          }}
          aria-label={expanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-subtle transition-colors ${
            hasChildren ? "hover:bg-surface hover:text-content" : "opacity-0"
          }`}
          tabIndex={-1}
        >
          {hasChildren &&
            (expanded ? (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            ))}
        </button>
        {expanded && hasChildren ? (
          <FolderOpen className="h-4 w-4 shrink-0 text-accent" aria-hidden />
        ) : (
          <Folder className="h-4 w-4 shrink-0 text-subtle" aria-hidden />
        )}
        <span className="min-w-0 flex-1 truncate text-sm text-content">{node.name}</span>
        {node.inaccessible && (
          <span className="chip border-transparent bg-danger-soft px-1.5 py-0 text-[0.625rem] text-danger">
            unreadable
          </span>
        )}
        <span className="tabular hidden shrink-0 text-[0.6875rem] text-subtle sm:inline">
          {formatCount(node.fileCount)} files
        </span>
        <span className="tabular w-12 shrink-0 text-right text-[0.6875rem] text-muted">
          {formatPercent(share)}
        </span>
        <span className="tabular w-20 shrink-0 text-right text-sm font-medium text-content">
          {formatBytes(node.size)}
        </span>
        <div className="hidden w-24 shrink-0 sm:block">
          <ProgressBar value={share} />
        </div>
      </div>
    </li>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface-muted px-2.5 py-2">
      <dt className="label">{label}</dt>
      <dd className="tabular mt-0.5 text-sm font-medium text-content">{value}</dd>
    </div>
  );
}
