/**
 * Download configuration for the marketing site.
 *
 * `REPOSITORY_OWNER` / `REPOSITORY_NAME` are the real coordinates of this
 * repository. The release workflow uploads the Tauri installer under a stable
 * alias (see `stableAssetName`) so that the `releases/latest/download/...` URL
 * keeps working across versions. Update the values below if the repository is
 * renamed or moved.
 */
export const REPOSITORY_OWNER = "ldriver0939-stack";
export const REPOSITORY_NAME = "space_holder";

export const REPOSITORY_URL = `https://github.com/${REPOSITORY_OWNER}/${REPOSITORY_NAME}`;
export const RELEASES_URL = `${REPOSITORY_URL}/releases`;
export const LATEST_RELEASE_API_URL = `https://api.github.com/repos/${REPOSITORY_OWNER}/${REPOSITORY_NAME}/releases/latest`;

export type PlatformId = "windows" | "macos" | "linux";

export interface PlatformDownload {
  id: PlatformId;
  label: string;
  /** Stable asset name produced by the release workflow. */
  stableAssetName: string;
  /** Matches the versioned Tauri artifact, e.g. `WhereDidMyDiskSpaceGo_1.0.0_x64-setup.exe`. */
  versionedPattern: RegExp;
  /** False until the platform has a published build. */
  available: boolean;
}

export const PLATFORM_DOWNLOADS: Record<PlatformId, PlatformDownload> = {
  windows: {
    id: "windows",
    label: "Windows 10 / 11 (64-bit)",
    stableAssetName: "WhereDidMyDiskSpaceGo_x64-setup.exe",
    versionedPattern: /^WhereDidMyDiskSpaceGo_[0-9][^/]*_x64-setup\.exe$/i,
    available: true,
  },
  macos: {
    id: "macos",
    label: "macOS (Apple silicon / Intel)",
    stableAssetName: "WhereDidMyDiskSpaceGo_universal.dmg",
    versionedPattern: /\.dmg$/i,
    available: false,
  },
  linux: {
    id: "linux",
    label: "Linux (AppImage / .deb)",
    stableAssetName: "WhereDidMyDiskSpaceGo_amd64.AppImage",
    versionedPattern: /(_amd64\.AppImage|_amd64\.deb)$/i,
    available: false,
  },
};

export function latestDownloadUrl(stableAssetName: string): string {
  return `${RELEASES_URL}/latest/download/${encodeURIComponent(stableAssetName)}`;
}

/** True when the given release asset list contains a build for this platform. */
export function hasPlatformAsset(
  platform: PlatformDownload,
  assetNames: string[],
): boolean {
  return assetNames.some(
    (name) =>
      name.toLowerCase() === platform.stableAssetName.toLowerCase() ||
      platform.versionedPattern.test(name),
  );
}

/** Picks the asset to link to from a release asset list, preferring the stable alias. */
export function pickAssetName(
  platform: PlatformDownload,
  assetNames: string[],
): string | null {
  const stable = assetNames.find(
    (name) => name.toLowerCase() === platform.stableAssetName.toLowerCase(),
  );
  if (stable) return stable;
  return assetNames.find((name) => platform.versionedPattern.test(name)) ?? null;
}

export const INSTALLER_SIZE_HINT = "~4 MB installer";
