import type { ReactNode } from "react";
import {
  ChevronDown,
  ChevronRight,
  FileSearch,
  Folder,
  FolderOpen,
  FolderTree,
  LayoutDashboard,
  Search,
  Settings,
  ShieldCheck,
} from "lucide-react";
import {
  formatBytes,
  formatCount,
  formatDateTime,
  formatDuration,
  formatPercent,
  squarify,
  treemapItems,
  type ScanNode,
} from "@space-holder/shared";
import {
  PREVIEW_FILES,
  PREVIEW_ROOT,
  PREVIEW_SCAN_TIME_MS,
} from "../data/preview-sample";
import { LogoMark } from "./Logo";

const PALETTE = [
  "#0891b2",
  "#2563eb",
  "#7c3aed",
  "#0d9488",
  "#ca8a04",
  "#e11d48",
  "#4f46e5",
  "#475569",
];

const NAV: Array<{ label: string; icon: typeof LayoutDashboard }> = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Folder Explorer", icon: FolderTree },
  { label: "Largest Files", icon: FileSearch },
  { label: "Settings", icon: Settings },
];

function WindowFrame({
  active,
  children,
}: {
  active: string;
  children: ReactNode;
}) {
  return (
    <div className="window-frame overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line bg-surface-raised px-3 py-2">
        <div className="flex gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#ff5f57]" />
          <span className="h-2 w-2 rounded-full bg-[#febc2e]" />
          <span className="h-2 w-2 rounded-full bg-[#28c840]" />
        </div>
        <div className="mx-auto flex items-center gap-1.5 text-[0.625rem] text-subtle">
          <LogoMark size={13} />
          Where Did My Disk Space Go?
        </div>
        <div className="w-12" />
      </div>

      <div className="flex">
        <div className="hidden w-[152px] shrink-0 flex-col border-r border-line bg-surface-raised px-2 py-3 sm:flex">
          <div className="mb-3 flex items-center gap-1.5 px-2">
            <LogoMark size={18} />
            <span className="text-[0.625rem] font-semibold leading-tight text-content">
              Disk Space Go
            </span>
          </div>
          <ul className="space-y-0.5">
            {NAV.map((item) => {
              const Icon = item.icon;
              const isActive = item.label === active;
              return (
                <li
                  key={item.label}
                  className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-[0.625rem] ${
                    isActive
                      ? "bg-accent-soft text-accent"
                      : "text-subtle"
                  }`}
                >
                  <Icon className="h-3 w-3" aria-hidden />
                  {item.label}
                </li>
              );
            })}
          </ul>
          <div className="mt-4 rounded-md border border-line bg-surface px-2 py-1.5">
            <div className="text-[0.5rem] uppercase tracking-wider text-subtle">Scan status</div>
            <div className="tabular mt-0.5 text-[0.6875rem] font-semibold text-content">
              {formatBytes(PREVIEW_ROOT.size)}
            </div>
            <div className="tabular text-[0.5rem] text-subtle">
              {formatCount(PREVIEW_ROOT.fileCount)} files · {formatCount(PREVIEW_ROOT.dirCount)} folders
            </div>
          </div>
          <div className="mt-auto flex items-center gap-1 rounded-md border border-line bg-surface p-0.5">
            <span className="flex-1 rounded bg-surface-muted py-1 text-center text-[0.5rem] text-subtle">
              Light
            </span>
            <span className="flex-1 rounded py-1 text-center text-[0.5rem] text-content">Dark</span>
            <span className="flex-1 py-1 text-center text-[0.5rem] text-subtle">System</span>
          </div>
        </div>

        <div className="min-w-0 flex-1 bg-app p-3">{children}</div>
      </div>
    </div>
  );
}

function MockTopBar({ title, status }: { title: string; status: string }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2 border-b border-line pb-2">
      <div>
        <div className="text-[0.6875rem] font-semibold text-content">{title}</div>
        <div className="text-[0.5rem] text-subtle">
          {formatBytes(PREVIEW_ROOT.size)} in {PREVIEW_ROOT.name} · scanned just now
        </div>
      </div>
      <span className="chip gap-1 border-transparent bg-surface-muted px-1.5 py-0 text-[0.5rem] text-success">
        <span className="h-1 w-1 rounded-full bg-success" />
        {status}
      </span>
    </div>
  );
}

function MockStat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface px-2 py-1.5">
      <div className="text-[0.5rem] uppercase tracking-wider text-subtle">{label}</div>
      <div className="tabular mt-0.5 text-[0.75rem] font-semibold text-content">{value}</div>
      <div className="truncate text-[0.5rem] text-subtle">{hint}</div>
    </div>
  );
}

function MiniTreemap({ node, height = 150 }: { node: ScanNode; height?: number }) {
  const width = 460;
  const rects = squarify(treemapItems(node), { x: 0, y: 0, w: width, h: height });
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height={height}
      role="img"
      aria-label="Storage treemap showing folder sizes"
      className="block"
    >
      {rects.map((rect, index) => {
        const w = Math.max(0, rect.w - 2);
        const h = Math.max(0, rect.h - 2);
        const showLabel = w > 52 && h > 22;
        const showSize = w > 60 && h > 36;
        return (
          <g key={rect.id}>
            <rect
              x={rect.x + 1}
              y={rect.y + 1}
              width={w}
              height={h}
              rx={3}
              fill={PALETTE[index % PALETTE.length]}
              fillOpacity={0.88}
            />
            {showLabel && (
              <text x={rect.x + 6} y={rect.y + 14} fill="#f8fafc" fontSize={8} fontWeight={600}>
                {rect.label.length > Math.floor(w / 5) ? `${rect.label.slice(0, Math.floor(w / 5) - 1)}…` : rect.label}
              </text>
            )}
            {showSize && (
              <text x={rect.x + 6} y={rect.y + 24} fill="rgba(248,250,252,0.75)" fontSize={7}>
                {formatBytes(rect.value)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function MiniFolders({ nodes, total, limit = 6 }: { nodes: ScanNode[]; total: number; limit?: number }) {
  return (
    <ul className="space-y-1">
      {nodes.slice(0, limit).map((node) => {
        const share = total > 0 ? node.size / total : 0;
        return (
          <li key={node.path}>
            <div className="flex items-center gap-1.5">
              <FolderOpen className="h-2.5 w-2.5 shrink-0 text-accent" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-[0.5625rem] text-content">
                {node.name}
              </span>
              <span className="tabular text-[0.5rem] text-subtle">{formatPercent(share)}</span>
              <span className="tabular w-9 text-right text-[0.5625rem] font-medium text-content">
                {formatBytes(node.size)}
              </span>
            </div>
            <div className="mt-0.5 h-[2px] w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#22d3ee] to-[#6366f1]"
                style={{ width: `${Math.max(share * 100, 1)}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function OverviewMockup() {
  const folders = [...PREVIEW_ROOT.children].sort((a, b) => b.size - a.size);
  const largest = folders[0];

  return (
    <WindowFrame active="Overview">
      <MockTopBar title="Overview" status="Scan complete" />

      <div className="mb-2 flex items-center gap-1.5">
        <span className="rounded-md border border-line bg-surface px-2 py-1 text-[0.5rem] text-content">
          Select folder
        </span>
        <span className="rounded-md bg-accent px-2 py-1 text-[0.5rem] font-semibold text-[#04141a]">
          Scan folder
        </span>
        <span className="ml-auto max-w-[45%] truncate rounded-md border border-line bg-surface-muted px-2 py-1 font-mono text-[0.5rem] text-subtle">
          C:\alex
        </span>
      </div>

      <div className="mb-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <MockStat label="Total size" value={formatBytes(PREVIEW_ROOT.size)} hint={PREVIEW_ROOT.name} />
        <MockStat
          label="Files"
          value={formatCount(PREVIEW_ROOT.fileCount)}
          hint={`${formatCount(PREVIEW_ROOT.dirCount)} folders`}
        />
        <MockStat label="Largest folder" value={formatBytes(largest?.size ?? 0)} hint={largest?.name ?? ""} />
        <MockStat label="Scan time" value={formatDuration(PREVIEW_SCAN_TIME_MS)} hint="metadata only" />
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-[1.6fr_1fr]">
        <div className="rounded-lg border border-line bg-surface p-2">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[0.5625rem] font-semibold text-content">Storage map</span>
            <span className="flex items-center gap-1 text-[0.5rem] text-subtle">
              alex <ChevronRight className="h-2 w-2" aria-hidden /> Videos
            </span>
          </div>
          <MiniTreemap node={PREVIEW_ROOT} />
        </div>
        <div className="rounded-lg border border-line bg-surface p-2">
          <div className="mb-1 text-[0.5625rem] font-semibold text-content">Largest folders</div>
          <MiniFolders nodes={folders} total={PREVIEW_ROOT.size} />
        </div>
      </div>

      <div className="mt-1.5 rounded-lg border border-line bg-surface p-2">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-[0.5625rem] font-semibold text-content">Largest files</span>
          <span className="text-[0.5rem] text-subtle">top 500 tracked</span>
        </div>
        <ul className="space-y-0.5">
          {PREVIEW_FILES.slice(0, 3).map((file) => (
            <li key={file.path} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-violet/70" />
              <span className="min-w-0 flex-1 truncate text-[0.5625rem] text-content">
                {file.name}
              </span>
              <span className="tabular text-[0.5625rem] font-medium text-content">
                {formatBytes(file.size)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </WindowFrame>
  );
}

export function ExplorerMockup() {
  const rows: Array<{ node: ScanNode; depth: number; open: boolean; parentSize: number }> = [];
  const push = (node: ScanNode, depth: number, open: boolean, parentSize: number) => {
    rows.push({ node, depth, open, parentSize });
    if (open) {
      for (const child of [...node.children].sort((a, b) => b.size - a.size)) {
        push(child, depth + 1, false, node.size);
      }
    }
  };
  push(PREVIEW_ROOT, 0, true, PREVIEW_ROOT.size);
  const videos = PREVIEW_ROOT.children.find((child) => child.name === "Videos");
  if (videos) push(videos, 1, true, PREVIEW_ROOT.size);

  return (
    <WindowFrame active="Folder Explorer">
      <MockTopBar title="Folder Explorer" status="Scan complete" />

      <div className="mb-2 flex items-center gap-1.5">
        <span className="flex flex-1 items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 text-[0.5rem] text-subtle">
          <Search className="h-2.5 w-2.5" aria-hidden />
          Search folder names
        </span>
        <span className="flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 text-[0.5rem] text-subtle">
          Largest first <ChevronDown className="h-2 w-2" aria-hidden />
        </span>
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-[1.7fr_1fr]">
        <div className="rounded-lg border border-line bg-surface p-1.5">
          <ul>
            {rows.map(({ node, depth, open, parentSize }) => {
              const share = parentSize > 0 ? node.size / parentSize : 1;
              return (
                <li
                  key={node.path}
                  className={`flex items-center gap-1 rounded py-0.5 pr-1 ${
                    node.name === "alex" ? "bg-accent-soft" : ""
                  }`}
                  style={{ paddingLeft: `${3 + depth * 10}px` }}
                >
                  {node.children.length > 0 ? (
                    open ? (
                      <ChevronDown className="h-2 w-2 shrink-0 text-subtle" aria-hidden />
                    ) : (
                      <ChevronRight className="h-2 w-2 shrink-0 text-subtle" aria-hidden />
                    )
                  ) : (
                    <span className="w-2 shrink-0" />
                  )}
                  {open ? (
                    <FolderOpen className="h-2.5 w-2.5 shrink-0 text-accent" aria-hidden />
                  ) : (
                    <Folder className="h-2.5 w-2.5 shrink-0 text-subtle" aria-hidden />
                  )}
                  <span className="min-w-0 flex-1 truncate text-[0.5625rem] text-content">
                    {node.name}
                  </span>
                  <span className="tabular w-6 text-right text-[0.5rem] text-subtle">
                    {formatPercent(share)}
                  </span>
                  <span className="tabular w-9 text-right text-[0.5625rem] font-medium text-content">
                    {formatBytes(node.size)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="space-y-1.5">
          <div className="rounded-lg border border-line bg-surface p-2">
            <div className="text-[0.5625rem] font-semibold text-content">Videos</div>
            <div className="tabular mt-1 text-[0.875rem] font-semibold text-content">
              {formatBytes(videos?.size ?? 0)}
            </div>
            <div className="text-[0.5rem] text-subtle">
              {formatCount(videos?.fileCount ?? 0)} files · {formatCount(videos?.dirCount ?? 0)} subfolders
            </div>
            <div className="mt-1 h-[3px] w-full overflow-hidden rounded-full bg-surface-muted">
              <div className="h-full w-[24%] rounded-full bg-gradient-to-r from-[#a78bfa] to-[#6366f1]" />
            </div>
          </div>
          <div className="rounded-lg border border-line bg-surface p-2">
            <div className="mb-1 text-[0.5625rem] font-semibold text-content">Biggest subfolders</div>
            <MiniFolders nodes={[...(videos?.children ?? [])].sort((a, b) => b.size - a.size)} total={videos?.size ?? 1} limit={3} />
          </div>
        </div>
      </div>
    </WindowFrame>
  );
}

export function LargestFilesMockup() {
  return (
    <WindowFrame active="Largest Files">
      <MockTopBar title="Largest Files" status="Scan complete" />

      <div className="mb-2 flex items-center gap-1.5">
        <span className="flex flex-1 items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 text-[0.5rem] text-subtle">
          <Search className="h-2.5 w-2.5" aria-hidden />
          Search by file name or path
        </span>
        <span className="rounded-md border border-line bg-surface px-2 py-1 text-[0.5rem] text-subtle">
          All file types
        </span>
      </div>

      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="grid grid-cols-[1.6fr_0.6fr_0.5fr_0.9fr_0.9fr] gap-1 border-b border-line px-2 py-1 text-[0.5rem] uppercase tracking-wider text-subtle">
          <span>File name</span>
          <span className="text-right">Size</span>
          <span>Type</span>
          <span>Modified</span>
          <span>Folder</span>
        </div>
        {PREVIEW_FILES.map((file) => (
          <div
            key={file.path}
            className="grid grid-cols-[1.6fr_0.6fr_0.5fr_0.9fr_0.9fr] items-center gap-1 border-b border-line/60 px-2 py-1 last:border-0"
          >
            <span className="truncate text-[0.5625rem] text-content">{file.name}</span>
            <span className="tabular text-right text-[0.5625rem] font-medium text-content">
              {formatBytes(file.size)}
            </span>
            <span className="w-fit rounded bg-surface-muted px-1 text-[0.5rem] text-muted">
              {file.extension}
            </span>
            <span className="tabular truncate text-[0.5rem] text-subtle">
              {formatDateTime(file.modifiedMs)}
            </span>
            <span className="truncate font-mono text-[0.5rem] text-subtle">
              {file.parentDir.split("\\").slice(-2).join("\\")}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-1.5 flex items-center justify-between text-[0.5rem] text-subtle">
        <span className="flex items-center gap-1">
          <ShieldCheck className="h-2.5 w-2.5 text-success" aria-hidden />
          Analysis only — nothing is deleted or uploaded
        </span>
        <span className="tabular">1–6 of 500</span>
      </div>
    </WindowFrame>
  );
}
