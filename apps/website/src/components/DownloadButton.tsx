import { Clock, Download, Loader2, TriangleAlert } from "lucide-react";
import type { ReleaseState } from "../hooks/useWindowsRelease";

interface DownloadButtonProps {
  release: ReleaseState;
  size?: "md" | "lg";
  className?: string;
}

/**
 * The single source of truth for the Windows CTA.
 *
 * A real download link is rendered only when the GitHub release actually
 * contains an installer asset; every other state explains itself instead of
 * pointing at a file that does not exist.
 */
export function DownloadButton({ release, size = "md", className = "" }: DownloadButtonProps) {
  const sizing = size === "lg" ? "px-6 py-3 text-base" : "";

  if (release.status === "loading") {
    return (
      <span
        className={`btn btn-secondary ${sizing} ${className}`}
        aria-disabled="true"
        aria-busy="true"
      >
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        Checking latest release…
      </span>
    );
  }

  if (release.status === "available" && release.downloadUrl) {
    return (
      <a
        href={release.downloadUrl}
        className={`btn btn-primary ${sizing} ${className}`}
        aria-label="Download the Windows installer from GitHub Releases"
      >
        <Download className="h-4 w-4" aria-hidden />
        Download for Windows
      </a>
    );
  }

  return (
    <a href="#download" className={`btn btn-primary ${sizing} ${className}`}>
      <Clock className="h-4 w-4" aria-hidden />
      Coming Soon
    </a>
  );
}

export function ReleaseHint({ release }: { release: ReleaseState }) {
  if (release.status === "loading") {
    return <span>Looking up the newest build on GitHub…</span>;
  }
  if (release.status === "available") {
    return (
      <span>
        Windows 10 / 11 · 64-bit
        {release.version ? ` · ${release.version}` : ""} · hosted on GitHub Releases
      </span>
    );
  }
  if (release.status === "unreachable") {
    return (
      <span className="inline-flex items-center gap-1.5">
        <TriangleAlert className="h-3.5 w-3.5 text-warning" aria-hidden />
        Couldn&apos;t check GitHub just now
      </span>
    );
  }
  return <span>First release in progress — the Windows installer is being built.</span>;
}
