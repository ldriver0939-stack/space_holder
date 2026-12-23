import { useCallback, useEffect, useState } from "react";
import { FolderOpen, Info, Play, RotateCw, Square } from "lucide-react";
import { formatBytes, formatDateTime, type ScanNode } from "@space-holder/shared";
import { SettingsProvider, useSettings } from "./hooks/useSettings";
import { useScanController } from "./hooks/useScanController";
import { Sidebar, type ViewId } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { Button } from "./components/Button";
import { OverviewView } from "./features/overview/OverviewView";
import { ExplorerView } from "./features/explorer/ExplorerView";
import { LargestFilesView } from "./features/largest/LargestFilesView";
import { SettingsView } from "./features/settings/SettingsView";

export default function App() {
  return (
    <SettingsProvider>
      <Workspace />
    </SettingsProvider>
  );
}

const VIEW_TITLES: Record<ViewId, { title: string; subtitle: string }> = {
  overview: { title: "Overview", subtitle: "Analyse any folder on this computer" },
  explorer: { title: "Folder Explorer", subtitle: "Drill into the directory tree" },
  largest: { title: "Largest Files", subtitle: "The biggest files in the scanned folder" },
  settings: { title: "Settings", subtitle: "Appearance, scanning and privacy" },
};

function Workspace() {
  const { settings } = useSettings();
  const controller = useScanController(settings.maxTopFiles);
  const [view, setView] = useState<ViewId>("overview");
  const [focusRequest, setFocusRequest] = useState<{ path: string; token: number } | null>(null);

  const openFolderInExplorer = useCallback((node: ScanNode) => {
    setFocusRequest({ path: node.path, token: Date.now() });
    setView("explorer");
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "o") {
        event.preventDefault();
        if (controller.isDesktop && controller.status !== "scanning") {
          void controller.chooseFolder();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [controller]);

  const header = VIEW_TITLES[view];
  const scanning = controller.status === "scanning";

  const subtitle =
    view === "overview" && controller.result
      ? `${formatBytes(controller.result.totalSize)} in ${controller.result.root.name} · scanned ${formatDateTime(controller.result.finishedAt)}`
      : header.subtitle;

  return (
    <div className="flex h-full min-h-0 bg-app">
      <Sidebar
        view={view}
        onChange={setView}
        status={controller.status}
        totalSize={controller.result?.totalSize ?? null}
        fileCount={controller.result?.totalFiles ?? null}
        folderCount={controller.result?.totalDirs ?? null}
        selectedPath={controller.selectedPath ?? controller.result?.root.path ?? null}
        hasResult={Boolean(controller.result)}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <TopBar
          title={header.title}
          subtitle={subtitle}
          status={controller.status}
          actions={
            view !== "overview" && view !== "settings" ? (
              scanning ? (
                <Button
                  size="sm"
                  variant="danger"
                  icon={<Square className="h-3 w-3" aria-hidden />}
                  onClick={() => void controller.cancel()}
                >
                  Cancel
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<RotateCw className="h-3.5 w-3.5" aria-hidden />}
                  onClick={() => void controller.rescan()}
                  disabled={!controller.result}
                >
                  Rescan
                </Button>
              )
            ) : null
          }
        />

        {!controller.isDesktop && (
          <div className="flex items-center gap-2 border-b border-line bg-accent-soft px-6 py-2 text-xs text-content">
            <Info className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden />
            <span>
              Browser preview: folder scanning needs the desktop app. Run{" "}
              <code className="rounded bg-surface px-1 py-0.5 font-mono">npm run tauri:dev</code>{" "}
              to scan real folders.
            </span>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-auto scroll-thin px-6 py-5">
          {view === "overview" && (
            <OverviewView
              controller={controller}
              onOpenFolder={openFolderInExplorer}
              onOpenExplorer={() => setView("explorer")}
              onOpenLargest={() => setView("largest")}
            />
          )}
          {view === "explorer" && (
            <ExplorerView controller={controller} focusRequest={focusRequest} />
          )}
          {view === "largest" && <LargestFilesView controller={controller} />}
          {view === "settings" && <SettingsView controller={controller} />}
        </div>

        {view === "overview" && !controller.selectedPath && controller.isDesktop && (
          <div className="pointer-events-none fixed bottom-5 right-6 z-10 hidden items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[0.6875rem] text-subtle shadow-sm md:flex">
            <FolderOpen className="h-3 w-3" aria-hidden />
            Tip: press Ctrl / ⌘ + O to pick a folder
            <Play className="h-3 w-3" aria-hidden />
          </div>
        )}
      </main>
    </div>
  );
}
