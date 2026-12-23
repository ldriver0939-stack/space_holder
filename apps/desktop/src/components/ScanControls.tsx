import { FolderOpen, Play, RotateCw, Square, Loader2 } from "lucide-react";
import type { ScanController } from "../hooks/useScanController";
import { Button } from "./Button";
import { PathBar } from "./PathBar";
import { ProgressBar } from "./ProgressBar";
import { formatBytes, formatCount } from "@space-holder/shared";

interface ScanControlsProps {
  controller: ScanController;
  className?: string;
}

export function ScanControls({ controller, className = "" }: ScanControlsProps) {
  const scanning = controller.status === "scanning";
  const canScan = Boolean(controller.selectedPath) && !scanning;

  return (
    <div className={`panel p-3.5 ${className}`}>
      <div className="flex flex-wrap items-start gap-2">
        <Button
          variant="secondary"
          icon={<FolderOpen className="h-4 w-4" aria-hidden />}
          onClick={() => void controller.chooseFolder()}
          disabled={scanning || !controller.isDesktop}
        >
          Select folder
        </Button>

        {scanning ? (
          <Button
            variant="danger"
            icon={<Square className="h-3.5 w-3.5" aria-hidden />}
            onClick={() => void controller.cancel()}
          >
            Cancel scan
          </Button>
        ) : (
          <Button
            variant="primary"
            icon={<Play className="h-4 w-4" aria-hidden />}
            onClick={() => void controller.scan()}
            disabled={!canScan}
          >
            Scan folder
          </Button>
        )}

        {controller.status === "complete" && (
          <Button
            variant="ghost"
            icon={<RotateCw className="h-4 w-4" aria-hidden />}
            onClick={() => void controller.rescan()}
          >
            Rescan
          </Button>
        )}

        <div className="min-w-[14rem] flex-1">
          {controller.selectedPath ? (
            <PathBar path={controller.selectedPath} label="Selected folder" />
          ) : (
            <div className="flex h-full min-h-[3rem] items-center rounded-xl border border-dashed border-line px-3 text-xs text-subtle">
              No folder selected yet — choose one to begin.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface ScanProgressPanelProps {
  controller: ScanController;
}

export function ScanProgressPanel({ controller }: ScanProgressPanelProps) {
  const progress = controller.progress;
  const finalising = progress?.phase === "finalizing";
  const folderName = controller.selectedPath
    ? controller.selectedPath.split(/[\\/]/).filter(Boolean).pop() ?? controller.selectedPath
    : "";

  return (
    <div className="panel animate-fade-in p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden />
          <div>
            <p className="text-sm font-semibold text-content">
              {finalising ? "Calculating folder sizes…" : `Scanning ${folderName}…`}
            </p>
            <p className="mt-0.5 font-mono text-[0.6875rem] text-subtle">
              {progress?.currentPath ?? controller.selectedPath ?? ""}
            </p>
          </div>
        </div>
        <Button
          variant="danger"
          size="sm"
          icon={<Square className="h-3 w-3" aria-hidden />}
          onClick={() => void controller.cancel()}
        >
          Cancel
        </Button>
      </div>

      <ProgressBar value={null} className="mt-4" />

      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <ProgressCounter label="Files analysed" value={formatCount(progress?.filesScanned ?? 0)} />
        <ProgressCounter label="Folders analysed" value={formatCount(progress?.dirsScanned ?? 0)} />
        <ProgressCounter
          label="Data seen"
          value={formatBytes(progress?.bytesScanned ?? 0)}
        />
        <ProgressCounter
          label="Phase"
          value={finalising ? "Finalising" : "Reading metadata"}
        />
      </dl>
    </div>
  );
}

function ProgressCounter({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface-muted px-3 py-2.5">
      <dt className="label">{label}</dt>
      <dd className="tabular mt-1 text-sm font-semibold text-content">{value}</dd>
    </div>
  );
}
