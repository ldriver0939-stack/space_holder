import type { ScanErrorPayload, ScanProgress, ScanResult } from "@space-holder/shared";

/**
 * Thin, typed wrapper around the Tauri bridge.
 *
 * Every entry point checks that the app runs inside the Tauri webview so the
 * same bundle can be opened in a plain browser (used for UI development)
 * without throwing uncaught errors.
 */

export class DesktopUnavailableError extends Error {
  constructor() {
    super(
      "This screen is running in a browser. Start the desktop app with `npm run tauri:dev` to scan real folders.",
    );
    this.name = "DesktopUnavailableError";
  }
}

export function isDesktopApp(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

async function dialogModule() {
  return import("@tauri-apps/plugin-dialog");
}

async function coreModule() {
  return import("@tauri-apps/api/core");
}

async function eventModule() {
  return import("@tauri-apps/api/event");
}

async function openerModule() {
  return import("@tauri-apps/plugin-opener");
}

/** Opens the native folder picker. Returns null when the user cancels. */
export async function pickFolder(): Promise<string | null> {
  if (!isDesktopApp()) throw new DesktopUnavailableError();
  const { open } = await dialogModule();
  const selection = await open({
    directory: true,
    multiple: false,
    title: "Select a folder to analyse",
  });
  if (Array.isArray(selection)) return selection[0] ?? null;
  return selection ?? null;
}

export async function startScan(
  scanId: string,
  path: string,
  maxTopFiles: number,
): Promise<void> {
  if (!isDesktopApp()) throw new DesktopUnavailableError();
  const { invoke } = await coreModule();
  await invoke("start_scan", { scanId, path, maxTopFiles });
}

export async function cancelScan(scanId: string): Promise<boolean> {
  if (!isDesktopApp()) throw new DesktopUnavailableError();
  const { invoke } = await coreModule();
  return invoke<boolean>("cancel_scan", { scanId });
}

/** Reveals a file or folder in the platform file manager. */
export async function revealInFolder(path: string): Promise<void> {
  if (!isDesktopApp()) throw new DesktopUnavailableError();
  const { revealItemInDir } = await openerModule();
  await revealItemInDir(path);
}

export interface AppInfo {
  name: string;
  version: string;
  tauriVersion: string;
  platform: string;
  arch: string;
}

export async function getAppInfo(): Promise<AppInfo | null> {
  if (!isDesktopApp()) return null;
  const { invoke } = await coreModule();
  return invoke<AppInfo>("app_info");
}

export interface ScanEventHandlers {
  onProgress: (payload: { scanId: string } & ScanProgress) => void;
  onComplete: (payload: { scanId: string; result: ScanResult }) => void;
  onCancelled: (payload: { scanId: string }) => void;
  onFailed: (payload: { scanId: string; error: ScanErrorPayload }) => void;
}

/** Subscribes to the scan events emitted by Rust. Returns an unsubscribe fn. */
export async function subscribeToScanEvents(
  handlers: ScanEventHandlers,
): Promise<() => void> {
  if (!isDesktopApp()) return () => {};
  const { listen } = await eventModule();
  const unlisteners = await Promise.all([
    listen<{ scanId: string } & ScanProgress>("scan-progress", (event) =>
      handlers.onProgress(event.payload),
    ),
    listen<{ scanId: string; result: ScanResult }>("scan-complete", (event) =>
      handlers.onComplete(event.payload),
    ),
    listen<{ scanId: string }>("scan-cancelled", (event) =>
      handlers.onCancelled(event.payload),
    ),
    listen<{ scanId: string; error: ScanErrorPayload }>("scan-failed", (event) =>
      handlers.onFailed(event.payload),
    ),
  ]);
  return () => {
    for (const unlisten of unlisteners) unlisten();
  };
}

/** Best effort: keep the native window chrome in sync with the theme. */
export async function setNativeTheme(theme: "light" | "dark"): Promise<void> {
  if (!isDesktopApp()) return;
  try {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    await getCurrentWindow().setTheme(theme);
  } catch {
    // The window theme is cosmetic; ignore platforms that do not support it.
  }
}
