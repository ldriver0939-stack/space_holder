import { useEffect, useState } from "react";
import { Info, Monitor, Moon, ShieldCheck, Sun, Trash2 } from "lucide-react";
import {
  PRIVACY_POINTS,
  PRODUCT_NAME,
  formatBytes,
  formatCount,
  formatDateTime,
  type FolderSortMode,
  type ThemePreference,
} from "@space-holder/shared";
import type { ScanController } from "../../hooks/useScanController";
import { useSettings } from "../../hooks/useSettings";
import { Button } from "../../components/Button";
import { Panel } from "../../components/Panel";
import { LogoMark } from "../../components/Logo";
import { getAppInfo, type AppInfo } from "../../services/backend";

const THEMES: Array<{ id: ThemePreference; label: string; icon: typeof Sun }> = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "Match system", icon: Monitor },
];

const SORT_OPTIONS: Array<{ id: FolderSortMode; label: string }> = [
  { id: "size-desc", label: "Largest folders first" },
  { id: "size-asc", label: "Smallest folders first" },
  { id: "name-asc", label: "Name A → Z" },
  { id: "name-desc", label: "Name Z → A" },
];

interface SettingsViewProps {
  controller: ScanController;
}

export function SettingsView({ controller }: SettingsViewProps) {
  const { settings, update } = useSettings();
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getAppInfo().then((info) => {
      if (!cancelled) setAppInfo(info);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <Panel title="Appearance" subtitle="Choose how the app looks on this computer.">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Theme">
          {THEMES.map((theme) => {
            const Icon = theme.icon;
            const active = settings.theme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => update({ theme: theme.id })}
                className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? "border-accent bg-accent-soft"
                    : "border-line bg-surface-muted hover:border-line-strong"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-accent" : "text-muted"}`} aria-hidden />
                <span className="text-sm font-medium text-content">{theme.label}</span>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel title="Scanning" subtitle="Tune what a scan keeps in memory. Nothing is written to disk.">
        <div className="space-y-4">
          <Field
            label="Largest files to track"
            hint="A higher number finds more big files but uses a little more memory."
          >
            <select
              className="input w-auto py-1.5 text-sm"
              value={settings.maxTopFiles}
              onChange={(event) => update({ maxTopFiles: Number(event.target.value) })}
              aria-label="Largest files to track"
            >
              <option value={100}>Top 100</option>
              <option value={500}>Top 500</option>
              <option value={2000}>Top 2,000</option>
            </select>
          </Field>

          <Field label="Default folder sorting" hint="Used by the Folder Explorer.">
            <select
              className="input w-auto py-1.5 text-sm"
              value={settings.defaultFolderSort}
              onChange={(event) =>
                update({ defaultFolderSort: event.target.value as FolderSortMode })
              }
              aria-label="Default folder sorting"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Files per page" hint="Applies to the Largest Files table.">
            <select
              className="input w-auto py-1.5 text-sm"
              value={settings.filesPerPage}
              onChange={(event) => update({ filesPerPage: Number(event.target.value) })}
              aria-label="Files per page"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </Field>

          <p className="text-xs text-subtle">
            Changes to these options apply to the next scan you start.
          </p>
        </div>
      </Panel>

      <Panel title="Your data" subtitle="Scan results are kept in memory for this session only.">
        <div className="space-y-3">
          {controller.result ? (
            <div className="rounded-xl border border-line bg-surface-muted p-3">
              <p className="text-sm text-content">
                {formatBytes(controller.result.totalSize)} ·{" "}
                {formatCount(controller.result.totalFiles)} files ·{" "}
                {formatCount(controller.result.totalDirs)} folders
              </p>
              <p className="mt-1 truncate font-mono text-[0.6875rem] text-subtle">
                {controller.result.root.path}
              </p>
              <p className="mt-1 text-xs text-subtle">
                Scanned {formatDateTime(controller.result.finishedAt)}
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted">No scan results are held in memory right now.</p>
          )}
          <Button
            variant="danger"
            icon={<Trash2 className="h-4 w-4" aria-hidden />}
            onClick={controller.reset}
            disabled={!controller.result && !controller.selectedPath}
          >
            Clear results and start over
          </Button>
          <p className="text-xs text-subtle">
            Clearing removes the in-memory result. No files on disk are touched — this app never
            deletes or modifies your files.
          </p>
        </div>
      </Panel>

      <Panel title="Privacy" subtitle="How scanning works.">
        <ul className="space-y-2">
          {PRIVACY_POINTS.map((point) => (
            <li key={point} className="flex items-start gap-2 text-sm text-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden />
              {point}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="About" className="xl:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <LogoMark size={44} />
            <div>
              <p className="text-sm font-semibold text-content">{PRODUCT_NAME}</p>
              <p className="text-xs text-subtle">
                Version {appInfo?.version ?? "1.0.0"}
                {appInfo ? ` · ${appInfo.platform}/${appInfo.arch}` : ""}
              </p>
              <p className="text-xs text-subtle">
                {appInfo
                  ? `Tauri ${appInfo.tauriVersion}`
                  : "Running in a browser — start the desktop app for local scanning"}
              </p>
            </div>
          </div>
          <p className="flex max-w-md items-start gap-2 text-xs text-subtle">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            This build is an analysis tool. It reads file metadata only and never deletes, moves or
            uploads anything.
          </p>
        </div>
      </Panel>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="min-w-0">
        <p className="text-sm font-medium text-content">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-subtle">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
