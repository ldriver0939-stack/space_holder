import {
  Apple,
  Check,
  Clock,
  ExternalLink,
  Github,
  HardDrive,
  Laptop,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import {
  PLATFORM_DOWNLOADS,
  RELEASES_URL,
  REPOSITORY_URL,
  formatDate,
  type PlatformId,
} from "@space-holder/shared";
import type { ReleaseState } from "../hooks/useWindowsRelease";
import { DownloadButton, ReleaseHint } from "../components/DownloadButton";

const PLATFORM_ICONS = {
  windows: Laptop,
  macos: Apple,
  linux: Terminal,
} as const;

const PLATFORM_ORDER: PlatformId[] = ["windows", "macos", "linux"];

const REQUIREMENTS = [
  "Windows 10 or Windows 11, 64-bit",
  "No account, subscription or internet connection required",
  "Installs per user — no administrator rights needed",
];

interface DownloadSectionProps {
  release: ReleaseState;
}

export function DownloadSection({ release }: DownloadSectionProps) {
  return (
    <section id="download" className="relative border-t border-line py-20 sm:py-24">
      <div className="container-x">
        <div className="relative overflow-hidden rounded-3xl border border-line bg-surface p-7 sm:p-11">
          <div
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              background:
                "radial-gradient(32rem 18rem at 12% 0%, rgba(34,211,238,0.14), transparent 62%), radial-gradient(28rem 16rem at 88% 100%, rgba(99,102,241,0.16), transparent 60%)",
            }}
            aria-hidden
          />

          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)]">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
                Download
              </div>
              <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight sm:text-[2.5rem] sm:leading-[1.1]">
                Take Back Your Disk Space.
              </h2>
              <p className="mt-4 max-w-xl text-pretty text-base leading-relaxed text-muted">
                Install the desktop app, pick a folder, and see what&apos;s using your storage in
                seconds. Everything runs on your computer.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <DownloadButton release={release} size="lg" />
                <a
                  href={RELEASES_URL}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="btn btn-secondary"
                >
                  All releases
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
              </div>

              <p className="mt-3 text-xs text-subtle">
                <ReleaseHint release={release} />
              </p>

              <ul className="mt-6 space-y-2">
                {REQUIREMENTS.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-muted">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-line bg-surface-muted p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-subtle">
                <Github className="h-3.5 w-3.5" aria-hidden />
                Latest release
              </div>

              {release.status === "available" ? (
                <dl className="mt-4 space-y-3 text-sm">
                  <Row label="Version" value={release.version ?? "Latest"} />
                  <Row label="Installer" value={release.installerName ?? "Windows installer"} mono />
                  {release.publishedAt && (
                    <Row label="Published" value={formatDate(Date.parse(release.publishedAt))} />
                  )}
                  <Row label="Hosted on" value="GitHub Releases" />
                  <div className="pt-1">
                    <a
                      href={release.releaseUrl ?? RELEASES_URL}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1.5 text-xs text-accent hover:underline"
                    >
                      View release notes
                      <ExternalLink className="h-3 w-3" aria-hidden />
                    </a>
                  </div>
                </dl>
              ) : release.status === "loading" ? (
                <p className="mt-4 text-sm text-muted">Checking GitHub for the newest build…</p>
              ) : release.status === "unreachable" ? (
                <div className="mt-4 space-y-3">
                  <p className="text-sm text-muted">
                    GitHub could not be reached from this browser, so the download link cannot be
                    verified right now.
                  </p>
                  <a
                    href={RELEASES_URL}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="btn btn-secondary w-full"
                  >
                    Open GitHub Releases
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  </a>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  <p className="flex items-center gap-2 text-sm font-medium text-content">
                    <Clock className="h-4 w-4 text-warning" aria-hidden />
                    First release in progress
                  </p>
                  <p className="text-sm leading-relaxed text-muted">
                    The Windows installer is being built and has not been published yet. Until a
                    release exists there is no download link — this page will link to it
                    automatically the moment it does.
                  </p>
                  <a
                    href={RELEASES_URL}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="btn btn-secondary w-full"
                  >
                    Watch GitHub Releases
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  </a>
                </div>
              )}
            </div>
          </div>

          <div className="mt-9 grid gap-3 border-t border-line pt-7 sm:grid-cols-3">
            {PLATFORM_ORDER.map((platform) => {
              const config = PLATFORM_DOWNLOADS[platform];
              const Icon = PLATFORM_ICONS[platform];
              const available = platform === "windows"
                ? release.status === "available"
                : config.available;
              return (
                <div
                  key={platform}
                  className="flex items-center gap-3 rounded-xl border border-line bg-surface/60 px-4 py-3"
                >
                  <Icon className="h-5 w-5 shrink-0 text-muted" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-content">{config.label}</div>
                    <div className="text-xs text-subtle">
                      {available ? "Available" : platform === "windows" ? "Coming soon" : "Planned"}
                    </div>
                  </div>
                  {available ? (
                    <Check className="h-4 w-4 shrink-0 text-success" aria-hidden />
                  ) : (
                    <Clock className="h-4 w-4 shrink-0 text-subtle" aria-hidden />
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs text-subtle">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden />
              Installers are published as GitHub Release assets, never through a third party.
            </span>
            <a
              href={REPOSITORY_URL}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 text-muted hover:text-content"
            >
              <HardDrive className="h-3.5 w-3.5" aria-hidden />
              Source code on GitHub
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Row({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  if (mono) {
    // Installer filenames are longer than a 60% column, so let them use the full
    // width instead of breaking mid-word.
    return (
      <div className="space-y-1">
        <dt className="text-xs uppercase tracking-wider text-subtle">{label}</dt>
        <dd className="break-all font-mono text-[11px] leading-relaxed text-content">{value}</dd>
      </div>
    );
  }

  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="text-xs uppercase tracking-wider text-subtle">{label}</dt>
      <dd className="max-w-[60%] break-words text-right text-xs text-content">{value}</dd>
    </div>
  );
}
