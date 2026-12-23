import { useCallback, useEffect, useState } from "react";
import {
  PLATFORM_DOWNLOADS,
  hasPlatformAsset,
  latestDownloadUrl,
  LATEST_RELEASE_API_URL,
  pickAssetName,
  type PlatformId,
} from "@space-holder/shared";

/**
 * Resolves the real Windows download from the GitHub Releases API.
 *
 * The CTA is only ever rendered as a working link when a release asset actually
 * exists; otherwise the site shows a "first release in progress" state.
 */

export type ReleaseStatus = "loading" | "available" | "unpublished" | "unreachable";

export interface ReleaseState {
  status: ReleaseStatus;
  downloadUrl: string | null;
  version: string | null;
  publishedAt: string | null;
  installerName: string | null;
  releaseUrl: string | null;
}

const ENV = import.meta.env as Record<string, string | undefined>;

/** Optional escape hatch: `VITE_DOWNLOAD_URL=https://... npm run build`. */
const OVERRIDE_URL = ENV.VITE_DOWNLOAD_URL?.trim();
const OVERRIDE_VERSION = ENV.VITE_RELEASE_VERSION?.trim();
const PLATFORM: PlatformId = "windows";

interface GithubRelease {
  tag_name?: string;
  name?: string;
  published_at?: string;
  html_url?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: Array<{ name?: string; browser_download_url?: string }>;
}

export async function fetchReleaseState(signal?: AbortSignal): Promise<ReleaseState> {
  if (OVERRIDE_URL) {
    return {
      status: "available",
      downloadUrl: OVERRIDE_URL,
      version: OVERRIDE_VERSION ?? null,
      publishedAt: null,
      installerName: OVERRIDE_URL.split("/").pop() ?? null,
      releaseUrl: null,
    };
  }

  const platform = PLATFORM_DOWNLOADS[PLATFORM];
  let response: Response;
  try {
    response = await fetch(LATEST_RELEASE_API_URL, {
      headers: { Accept: "application/vnd.github+json" },
      signal,
    });
  } catch {
    return emptyState("unreachable");
  }

  if (response.status === 404) {
    return emptyState("unpublished");
  }
  if (!response.ok) {
    // Rate limiting or a private repository: we cannot promise a valid link.
    return emptyState("unreachable");
  }

  const release = (await response.json()) as GithubRelease;
  const assetNames = (release.assets ?? [])
    .map((asset) => asset.name ?? "")
    .filter(Boolean);

  if (release.draft || !hasPlatformAsset(platform, assetNames)) {
    return emptyState("unpublished", release.published_at ?? null, release.html_url ?? null);
  }

  const installerName = pickAssetName(platform, assetNames);
  if (!installerName) return emptyState("unpublished");

  return {
    status: "available",
    // The stable "latest" URL keeps working across releases; the filename is the
    // real asset name reported by the API, never a guess.
    downloadUrl: latestDownloadUrl(installerName),
    version: release.tag_name ?? release.name ?? null,
    publishedAt: release.published_at ?? null,
    installerName,
    releaseUrl: release.html_url ?? null,
  };
}

function emptyState(
  status: ReleaseStatus,
  publishedAt: string | null = null,
  releaseUrl: string | null = null,
): ReleaseState {
  return {
    status,
    downloadUrl: null,
    version: null,
    publishedAt,
    installerName: null,
    releaseUrl,
  };
}

const INITIAL: ReleaseState = {
  status: "loading",
  downloadUrl: null,
  version: null,
  publishedAt: null,
  installerName: null,
  releaseUrl: null,
};

export function useWindowsRelease() {
  const [state, setState] = useState<ReleaseState>(INITIAL);

  const check = useCallback(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    setState((current) => (current.status === "loading" ? current : INITIAL));

    fetchReleaseState(controller.signal)
      .then((next) => setState(next))
      .catch(() => setState(emptyState("unreachable")))
      .finally(() => window.clearTimeout(timeout));

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  useEffect(() => check(), [check]);

  return { state, refresh: check };
}
