import type { FolderSortMode, ThemePreference } from "@space-holder/shared";

/** Harmless UI preferences. Scan results are never persisted. */
export interface AppSettings {
  theme: ThemePreference;
  /** How many of the largest files a scan keeps in memory. */
  maxTopFiles: number;
  defaultFolderSort: FolderSortMode;
  filesPerPage: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "system",
  maxTopFiles: 500,
  defaultFolderSort: "size-desc",
  filesPerPage: 50,
};

const STORAGE_KEY = "wddmsg.settings.v1";

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return sanitise({ ...DEFAULT_SETTINGS, ...parsed });
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitise(settings)));
  } catch {
    // Storage can be unavailable; preferences are not critical.
  }
}

function sanitise(settings: AppSettings): AppSettings {
  const theme: ThemePreference = ["light", "dark", "system"].includes(settings.theme)
    ? settings.theme
    : DEFAULT_SETTINGS.theme;
  const maxTopFiles = [100, 500, 2000].includes(settings.maxTopFiles)
    ? settings.maxTopFiles
    : DEFAULT_SETTINGS.maxTopFiles;
  const filesPerPage = [25, 50, 100].includes(settings.filesPerPage)
    ? settings.filesPerPage
    : DEFAULT_SETTINGS.filesPerPage;
  const defaultFolderSort: FolderSortMode = [
    "size-desc",
    "size-asc",
    "name-asc",
    "name-desc",
  ].includes(settings.defaultFolderSort)
    ? settings.defaultFolderSort
    : DEFAULT_SETTINGS.defaultFolderSort;

  return { theme, maxTopFiles, defaultFolderSort, filesPerPage };
}
