import { useCallback, useEffect, useRef, useState } from "react";
import type { ScanErrorPayload, ScanProgress, ScanResult } from "@space-holder/shared";
import {
  cancelScan,
  isDesktopApp,
  pickFolder,
  startScan,
  subscribeToScanEvents,
} from "../services/backend";

export type ScanStatus =
  | "idle"
  | "ready"
  | "scanning"
  | "complete"
  | "cancelled"
  | "error";

export interface ScanController {
  status: ScanStatus;
  selectedPath: string | null;
  progress: ScanProgress | null;
  result: ScanResult | null;
  error: ScanErrorPayload | null;
  scannedPath: string | null;
  isDesktop: boolean;
  chooseFolder: () => Promise<void>;
  scan: () => Promise<void>;
  cancel: () => Promise<void>;
  rescan: () => Promise<void>;
  reset: () => void;
}

export function useScanController(maxTopFiles: number): ScanController {
  const [status, setStatus] = useState<ScanStatus>("idle");
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [progress, setProgress] = useState<ScanProgress | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<ScanErrorPayload | null>(null);
  const [scannedPath, setScannedPath] = useState<string | null>(null);

  const activeScanId = useRef<string | null>(null);
  const maxTopFilesRef = useRef(maxTopFiles);
  maxTopFilesRef.current = maxTopFiles;

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    let disposed = false;

    void subscribeToScanEvents({
      onProgress: (payload) => {
        if (payload.scanId !== activeScanId.current) return;
        setProgress(payload);
      },
      onComplete: (payload) => {
        if (payload.scanId !== activeScanId.current) return;
        activeScanId.current = null;
        setProgress(null);
        setResult(payload.result);
        setScannedPath(payload.result.root.path);
        setError(null);
        setStatus("complete");
      },
      onCancelled: (payload) => {
        if (payload.scanId !== activeScanId.current) return;
        activeScanId.current = null;
        setProgress(null);
        setStatus("cancelled");
      },
      onFailed: (payload) => {
        if (payload.scanId !== activeScanId.current) return;
        activeScanId.current = null;
        setProgress(null);
        setError(payload.error);
        setStatus("error");
      },
    }).then((cleanup) => {
      if (disposed && cleanup) {
        cleanup();
        return;
      }
      unlisten = cleanup;
    });

    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);

  const chooseFolder = useCallback(async () => {
    try {
      const folder = await pickFolder();
      if (!folder) return;
      setSelectedPath(folder);
      setError(null);
      setStatus((current) => (current === "scanning" ? current : "ready"));
    } catch (cause) {
      setError({
        code: "io",
        message: cause instanceof Error ? cause.message : "Could not open the folder picker.",
      });
      setStatus("error");
    }
  }, []);

  const runScan = useCallback(async (path: string | null) => {
    if (!path) return;
    const scanId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    activeScanId.current = scanId;
    setError(null);
    setResult(null);
    setScannedPath(path);
    setProgress({
      scanId,
      phase: "scanning",
      filesScanned: 0,
      dirsScanned: 0,
      bytesScanned: 0,
      currentPath: path,
    });
    setStatus("scanning");
    try {
      await startScan(scanId, path, maxTopFilesRef.current);
    } catch (cause) {
      activeScanId.current = null;
      setProgress(null);
      const payload = cause as Partial<ScanErrorPayload> | undefined;
      setError({
        code: payload?.code ?? "io",
        message: payload?.message ?? "The scan could not be started.",
      });
      setStatus("error");
    }
  }, []);

  const scan = useCallback(() => runScan(selectedPath), [runScan, selectedPath]);
  const rescan = useCallback(
    () => runScan(scannedPath ?? selectedPath),
    [runScan, scannedPath, selectedPath],
  );

  const cancel = useCallback(async () => {
    const scanId = activeScanId.current;
    if (!scanId) return;
    try {
      await cancelScan(scanId);
    } catch {
      // Cancelling is best effort; the Rust side also stops on its own flag.
    }
  }, []);

  const reset = useCallback(() => {
    activeScanId.current = null;
    setSelectedPath(null);
    setResult(null);
    setProgress(null);
    setError(null);
    setScannedPath(null);
    setStatus("idle");
  }, []);

  return {
    status,
    selectedPath,
    progress,
    result,
    error,
    scannedPath,
    isDesktop: isDesktopApp(),
    chooseFolder,
    scan,
    cancel,
    rescan,
    reset,
  };
}
