import {
  FileSearch,
  FolderTree,
  LayoutDashboard,
  Monitor,
  Moon,
  Settings as SettingsIcon,
  Sun,
  Loader2,
} from "lucide-react";
import type { ScanStatus } from "../hooks/useScanController";
import type { ThemePreference } from "@space-holder/shared";
import { formatBytes, formatCount } from "@space-holder/shared";
import { Wordmark } from "./Logo";
import { useSettings } from "../hooks/useSettings";

export type ViewId = "overview" | "explorer" | "largest" | "settings";

interface SidebarProps {
  view: ViewId;
  onChange: (view: ViewId) => void;
  status: ScanStatus;
  totalSize: number | null;
  fileCount: number | null;
  folderCount: number | null;
  selectedPath: string | null;
  hasResult: boolean;
}

const NAV_ITEMS: Array<{ id: ViewId; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "explorer", label: "Folder Explorer", icon: FolderTree },
  { id: "largest", label: "Largest Files", icon: FileSearch },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

export function Sidebar({
  view,
  onChange,
  status,
  totalSize,
  fileCount,
  folderCount,
  selectedPath,
  hasResult,
}: SidebarProps) {
  return (
    <aside className="flex w-[250px] shrink-0 flex-col border-r border-line bg-surface-raised">
      <div className="px-5 pt-5 pb-4">
        <Wordmark />
      </div>

      <nav className="px-3" aria-label="Main">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            const disabled = item.id !== "settings" && item.id !== "overview" && !hasResult;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onChange(item.id)}
                  disabled={disabled}
                  aria-current={active ? "page" : undefined}
                  className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-accent-soft text-accent"
                      : disabled
                        ? "text-subtle opacity-60"
                        : "text-muted hover:bg-surface-muted hover:text-content"
                  }`}
                  title={disabled ? "Scan a folder first" : item.label}
                >
                  {active && (
                    <span
                      className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-accent"
                      aria-hidden
                    />
                  )}
                  <Icon className="h-4 w-4" aria-hidden />
                  {item.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto space-y-3 p-3">
        <div className="rounded-xl border border-line bg-surface p-3">
          <div className="flex items-center justify-between">
            <span className="label">Scan status</span>
            {status === "scanning" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" aria-hidden />
            ) : (
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  status === "complete"
                    ? "bg-success"
                    : status === "error"
                      ? "bg-danger"
                      : "bg-subtle"
                }`}
                aria-hidden
              />
            )}
          </div>
          {status === "scanning" ? (
            <p className="mt-1.5 text-xs text-muted">Analysing your folder…</p>
          ) : hasResult ? (
            <>
              <p className="tabular mt-1.5 text-sm font-semibold text-content">
                {totalSize !== null ? formatBytes(totalSize) : "—"}
              </p>
              <p className="tabular mt-0.5 text-[0.6875rem] text-subtle">
                {formatCount(fileCount ?? 0)} files · {formatCount(folderCount ?? 0)} folders
              </p>
            </>
          ) : (
            <p className="mt-1.5 text-xs text-muted">No folder scanned yet.</p>
          )}
          {selectedPath && status !== "scanning" && (
            <p
              className="mt-1.5 truncate font-mono text-[0.625rem] text-subtle"
              title={selectedPath}
            >
              {selectedPath}
            </p>
          )}
        </div>
        <ThemeToggle />
      </div>
    </aside>
  );
}

export function ThemeToggle() {
  const { settings, setTheme } = useSettings();
  const options: Array<{ id: ThemePreference; label: string; icon: typeof Sun }> = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Monitor },
  ];

  return (
    <div
      className="flex items-center gap-1 rounded-xl border border-line bg-surface p-1"
      role="radiogroup"
      aria-label="Colour theme"
    >
      {options.map((option) => {
        const Icon = option.icon;
        const active = settings.theme === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(option.id)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
              active
                ? "bg-surface-muted text-content"
                : "text-subtle hover:text-content"
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
