import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, List, LayoutGrid, RotateCcw } from "lucide-react";
import {
  formatBytes,
  formatCount,
  formatPercent,
  findNodeByPath,
  pathToNode,
  squarify,
  treemapItems,
  type ScanNode,
} from "@space-holder/shared";
import { IconButton } from "./Button";
import { EmptyState } from "./EmptyState";

const PALETTE = [
  "var(--tm-1)",
  "var(--tm-2)",
  "var(--tm-3)",
  "var(--tm-4)",
  "var(--tm-5)",
  "var(--tm-6)",
  "var(--tm-7)",
  "var(--tm-8)",
];

const MAX_CELLS = 26;

interface TreemapProps {
  root: ScanNode;
  height?: number;
  onExplore?: (node: ScanNode) => void;
  className?: string;
}

interface HoverState {
  label: string;
  value: number;
  share: number;
  detail: string;
  x: number;
  y: number;
}

export function Treemap({ root, height = 340, onExplore, className = "" }: TreemapProps) {
  const [zoomPath, setZoomPath] = useState<string>(root.path);
  const [mode, setMode] = useState<"chart" | "list">("chart");
  const [hover, setHover] = useState<HoverState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);

  useEffect(() => {
    setZoomPath(root.path);
    setHover(null);
    setMode("chart");
  }, [root]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setWidth(Math.max(240, Math.floor(entry.contentRect.width)));
    });
    observer.observe(element);
    setWidth(Math.max(240, Math.floor(element.clientWidth)));
    return () => observer.disconnect();
  }, []);

  const current = useMemo(
    () => findNodeByPath(root, zoomPath) ?? root,
    [root, zoomPath],
  );
  const trail = useMemo(() => pathToNode(root, current.path), [root, current.path]);

  const items = useMemo(() => treemapItems(current), [current]);

  const displayItems = useMemo(() => {
    if (items.length <= MAX_CELLS) return items;
    const visible = items.slice(0, MAX_CELLS - 1);
    const rest = items.slice(MAX_CELLS - 1);
    const restValue = rest.reduce((sum, item) => sum + item.value, 0);
    return [
      ...visible,
      {
        id: `${current.path}::other`,
        label: `Other (${rest.length})`,
        value: restValue,
        isFiles: false,
      },
    ];
  }, [items, current.path]);

  const rects = useMemo(
    () => squarify(displayItems, { x: 0, y: 0, w: width, h: height }),
    [displayItems, width, height],
  );

  const drillInto = useCallback(
    (id: string) => {
      const child = current.children.find((node) => node.path === id);
      if (child && child.size > 0) {
        setZoomPath(child.path);
        setHover(null);
      }
    },
    [current],
  );

  if (current.size === 0) {
    return (
      <div className={className} ref={containerRef}>
        <EmptyState
          compact
          icon={<LayoutGrid className="h-6 w-6" aria-hidden />}
          title="Nothing to visualise here"
          description="This folder contains no readable files, so there is no space to break down."
        />
      </div>
    );
  }

  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <nav
          aria-label="Treemap location"
          className="flex min-w-0 flex-wrap items-center gap-1 text-xs"
        >
          {trail.map((node, index) => {
            const isLast = index === trail.length - 1;
            return (
              <span key={node.path} className="flex min-w-0 items-center gap-1">
                {index > 0 && (
                  <ChevronRight className="h-3 w-3 shrink-0 text-subtle" aria-hidden />
                )}
                <button
                  type="button"
                  disabled={isLast}
                  onClick={() => setZoomPath(node.path)}
                  className={`max-w-[12rem] truncate rounded px-1.5 py-0.5 transition-colors ${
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
        </nav>
        <div className="flex items-center gap-1">
          {onExplore && (
            <button
              type="button"
              onClick={() => onExplore(current)}
              className="btn btn-ghost btn-sm"
            >
              Open in explorer
            </button>
          )}
          <IconButton
            label={mode === "chart" ? "Show as list" : "Show as treemap"}
            onClick={() => setMode(mode === "chart" ? "list" : "chart")}
          >
            {mode === "chart" ? (
              <List className="h-4 w-4" aria-hidden />
            ) : (
              <LayoutGrid className="h-4 w-4" aria-hidden />
            )}
          </IconButton>
          {zoomPath !== root.path && (
            <IconButton label="Back to the scanned folder" onClick={() => setZoomPath(root.path)}>
              <RotateCcw className="h-4 w-4" aria-hidden />
            </IconButton>
          )}
        </div>
      </div>

      {mode === "chart" ? (
        <div ref={containerRef} className="relative w-full">
          <svg
            width={width}
            height={height}
            role="group"
            aria-label={`Storage treemap for ${current.name}`}
            className="block"
          >
            {rects.map((rect, index) => {
              const isFolder = !rect.id.endsWith("::files") && !rect.id.endsWith("::other");
              const canDrill = current.children.some((node) => node.path === rect.id);
              const color = PALETTE[index % PALETTE.length];
              const pad = rect.w < 20 || rect.h < 20 ? 1 : 2;
              const x = rect.x + pad;
              const y = rect.y + pad;
              const w = Math.max(0, rect.w - pad * 2);
              const h = Math.max(0, rect.h - pad * 2);
              const showLabel = w > 62 && h > 30;
              const showValue = w > 74 && h > 48;
              const label = fitText(rect.label, w - 12, 11);

              return (
                <g key={rect.id}>
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx={Math.min(6, w / 4, h / 4)}
                    fill={color}
                    fillOpacity={hover && hover.label === rect.label ? 1 : 0.86}
                    stroke="var(--surface)"
                    strokeWidth={1}
                    className={canDrill || isFolder ? "cursor-pointer" : "cursor-default"}
                    tabIndex={canDrill ? 0 : -1}
                    role={canDrill ? "button" : undefined}
                    aria-label={`${rect.label}, ${formatBytes(rect.value)}, ${formatPercent(rect.share)} of ${current.name}`}
                    onMouseMove={(event) => {
                      const bounds = event.currentTarget
                        .ownerSVGElement?.getBoundingClientRect();
                      setHover({
                        label: rect.label,
                        value: rect.value,
                        share: rect.share,
                        detail: isFolder
                          ? canDrill
                            ? "Click to explore this folder"
                            : "Folder"
                          : "Files stored directly here",
                        x: bounds ? event.clientX - bounds.left : 0,
                        y: bounds ? event.clientY - bounds.top : 0,
                      });
                    }}
                    onMouseLeave={() => setHover(null)}
                    onClick={() => canDrill && drillInto(rect.id)}
                    onKeyDown={(event) => {
                      if ((event.key === "Enter" || event.key === " ") && canDrill) {
                        event.preventDefault();
                        drillInto(rect.id);
                      }
                    }}
                  />
                  {showLabel && (
                    <text
                      x={x + 7}
                      y={y + 17}
                      fill="#f8fafc"
                      fontSize={11}
                      fontWeight={600}
                      pointerEvents="none"
                    >
                      {label}
                    </text>
                  )}
                  {showValue && (
                    <text
                      x={x + 7}
                      y={y + 32}
                      fill="rgba(248,250,252,0.78)"
                      fontSize={10}
                      pointerEvents="none"
                    >
                      {formatBytes(rect.value)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          {hover && (
            <div
              className="pointer-events-none absolute z-20 max-w-[16rem] rounded-lg border border-line bg-surface-raised px-3 py-2 text-xs shadow-lg"
              style={{
                left: Math.min(Math.max(hover.x + 12, 0), Math.max(width - 180, 0)),
                top: Math.max(hover.y - 56, 0),
              }}
            >
              <div className="truncate font-semibold text-content">{hover.label}</div>
              <div className="tabular mt-0.5 text-muted">
                {formatBytes(hover.value)} · {formatPercent(hover.share)} of {current.name}
              </div>
              <div className="mt-1 text-[0.6875rem] text-subtle">{hover.detail}</div>
            </div>
          )}
        </div>
      ) : (
        <div className="max-h-[340px] overflow-auto scroll-thin pr-1">
          <ul className="space-y-1">
            {items.map((item, index) => (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={item.isFiles}
                  onClick={() => !item.isFiles && drillInto(item.id)}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors enabled:hover:bg-surface-muted disabled:cursor-default"
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded"
                    style={{ backgroundColor: PALETTE[index % PALETTE.length] }}
                  />
                  <span className="min-w-0 flex-1 truncate text-sm text-content">
                    {item.label}
                  </span>
                  <span className="tabular shrink-0 text-xs text-muted">
                    {formatPercent(item.value / Math.max(current.size, 1))}
                  </span>
                  <span className="tabular w-20 shrink-0 text-right text-xs font-medium text-content">
                    {formatBytes(item.value)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-subtle">
        <span>
          {formatBytes(current.size)} in {current.name}
        </span>
        <span>
          {formatCount(current.fileCount)} files · {formatCount(current.dirCount)} folders
        </span>
        {current.ownSize > 0 && (
          <span>{formatBytes(current.ownSize)} stored directly in this folder</span>
        )}
        {current.inaccessible && (
          <span className="text-warning">Some contents could not be read</span>
        )}
      </div>
    </div>
  );
}

function fitText(text: string, maxWidth: number, fontSize: number): string {
  const perCharacter = fontSize * 0.56;
  const maxCharacters = Math.floor(maxWidth / perCharacter);
  if (maxCharacters <= 1) return "";
  if (text.length <= maxCharacters) return text;
  return `${text.slice(0, Math.max(1, maxCharacters - 1))}…`;
}
