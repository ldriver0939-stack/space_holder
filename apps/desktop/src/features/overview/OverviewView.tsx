import { useState } from "react";
import {
  AlertTriangle,
  Clock,
  FolderOpen,
  HardDrive,
  Files,
  FolderTree,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import {
  formatBytes,
  formatCount,
  formatDateTime,
  formatDuration,
  sortNodes,
  type ScanNode,
} from "@space-holder/shared";
import type { ScanController } from "../../hooks/useScanController";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { FolderList } from "../../components/FolderList";
import { FileList } from "../../components/FileList";
import { Panel } from "../../components/Panel";
import { Stat } from "../../components/Stat";
import { Treemap } from "../../components/Treemap";
import { ScanControls, ScanProgressPanel } from "../../components/ScanControls";
import { LogoMark } from "../../components/Logo";

interface OverviewViewProps {
  controller: ScanController;
  onOpenFolder: (node: ScanNode) => void;
  onOpenExplorer: () => void;
  onOpenLargest: () => void;
}

export function OverviewView({
  controller,
  onOpenFolder,
  onOpenExplorer,
  onOpenLargest,
}: OverviewViewProps) {
  const { result, status, error } = controller;
  const [showIssues, setShowIssues] = useState(false);

  return (
    <div className="space-y-4">
      <ScanControls controller={controller} />

      {status === "scanning" && <ScanProgressPanel controller={controller} />}

      {status === "error" && error && (
        <div className="panel border-danger/40 bg-danger-soft/40 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-content">
                {error.code === "cancelled" ? "Scan cancelled" : "The scan could not finish"}
              </p>
              <p className="mt-1 text-sm text-muted">{error.message}</p>
              <div className="mt-3 flex gap-2">
                {controller.selectedPath && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden />}
                    onClick={() => void controller.scan()}
                  >
                    Try again
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => void controller.chooseFolder()}>
                  Choose another folder
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {status === "cancelled" && !result && (
        <div className="panel p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-4 w-4 text-warning" aria-hidden />
            <p className="flex-1 text-sm text-muted">
              Scan cancelled. Nothing was saved — choose a folder and start again whenever you
              like.
            </p>
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw className="h-3.5 w-3.5" aria-hidden />}
              onClick={() => void controller.rescan()}
            >
              Rescan
            </Button>
          </div>
        </div>
      )}

      {!result && status !== "scanning" && (
        <Panel className="overflow-hidden">
          <EmptyState
            icon={<HardDrive className="h-6 w-6" aria-hidden />}
            title="Where did your disk space go?"
            description="Pick any folder — your downloads, a projects directory, or a whole drive — and the app will add up every subfolder and file so you can see what is really using the space."
            actions={
              <>
                <Button
                  variant="primary"
                  icon={<FolderOpen className="h-4 w-4" aria-hidden />}
                  onClick={() => void controller.chooseFolder()}
                  disabled={!controller.isDesktop}
                >
                  Select a folder
                </Button>
                <span className="flex items-center gap-1.5 text-xs text-subtle">
                  <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden />
                  Everything stays on this computer
                </span>
              </>
            }
            footer={
              <span className="inline-flex items-center gap-2 text-subtle">
                <LogoMark size={18} /> Files are measured from metadata only — contents are never
                read.
              </span>
            }
          />
        </Panel>
      )}

      {result && (
        <div className="animate-rise space-y-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat
              label="Total size"
              value={formatBytes(result.totalSize)}
              hint={result.root.name}
              icon={<HardDrive className="h-4 w-4" aria-hidden />}
              accent="accent"
            />
            <Stat
              label="Files"
              value={formatCount(result.totalFiles)}
              hint={`${formatCount(result.totalDirs)} folders scanned`}
              icon={<Files className="h-4 w-4" aria-hidden />}
            />
            <Stat
              label="Largest folder"
              value={formatBytes(result.root.children[0]?.size ?? 0)}
              hint={result.root.children[0]?.name ?? "No subfolders"}
              icon={<FolderTree className="h-4 w-4" aria-hidden />}
              accent="violet"
            />
            <Stat
              label="Scan time"
              value={formatDuration(result.durationMs)}
              hint={`Finished ${formatDateTime(result.finishedAt)}`}
              icon={<Clock className="h-4 w-4" aria-hidden />}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
            <Panel
              title="Storage map"
              subtitle="Each rectangle is a folder; bigger means more space. Click to drill in."
              actions={
                <Button
                  size="sm"
                  variant="ghost"
                  iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden />}
                  onClick={onOpenExplorer}
                >
                  Explorer
                </Button>
              }
            >
              <Treemap root={result.root} height={320} onExplore={onOpenFolder} />
            </Panel>

            <div className="flex min-w-0 flex-col gap-4">
              <Panel
                title="Largest folders"
                subtitle={`Inside ${result.root.name}`}
                actions={
                  <Button size="sm" variant="ghost" onClick={onOpenExplorer}>
                    View all
                  </Button>
                }
                bodyClassName="max-h-[280px] overflow-auto scroll-thin"
              >
                <FolderList
                  nodes={sortNodes(result.root.children, "size-desc").slice(0, 8)}
                  total={result.totalSize}
                  onOpen={onOpenFolder}
                />
              </Panel>

              <Panel
                title="Largest files"
                subtitle={`Top ${Math.min(5, result.largestFiles.length)} of ${formatCount(result.largestFiles.length)} tracked`}
                actions={
                  <Button size="sm" variant="ghost" onClick={onOpenLargest}>
                    View all
                  </Button>
                }
                bodyClassName="max-h-[300px] overflow-auto scroll-thin"
              >
                <FileList files={result.largestFiles.slice(0, 5)} />
              </Panel>
            </div>
          </div>

          {(result.skippedEntries > 0 || result.issues.length > 0) && (
            <div className="panel p-4">
              <button
                type="button"
                onClick={() => setShowIssues((value) => !value)}
                className="flex w-full items-center gap-2 text-left"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-warning" aria-hidden />
                <span className="flex-1 text-sm text-content">
                  {formatCount(result.skippedEntries)} item
                  {result.skippedEntries === 1 ? "" : "s"} could not be read and{" "}
                  {result.skippedEntries === 1 ? "was" : "were"} skipped.
                </span>
                <span className="text-xs text-subtle">{showIssues ? "Hide" : "Show details"}</span>
              </button>
              {showIssues && (
                <ul className="mt-3 max-h-52 space-y-2 overflow-auto scroll-thin border-t border-line pt-3">
                  {result.issues.map((issue) => (
                    <li key={`${issue.path}-${issue.message}`} className="text-xs">
                      <div className="font-mono text-content">{issue.path}</div>
                      <div className="text-subtle">{issue.message}</div>
                    </li>
                  ))}
                  {result.issues.length === 0 && (
                    <li className="text-xs text-subtle">
                      No further details are available for these items.
                    </li>
                  )}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
