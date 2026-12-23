import { ArrowDown, Github, ShieldCheck, Sparkles } from "lucide-react";
import { PRODUCT_TAGLINE, REPOSITORY_URL } from "@space-holder/shared";
import type { ReleaseState } from "../hooks/useWindowsRelease";
import { DownloadButton, ReleaseHint } from "../components/DownloadButton";
import { OverviewMockup } from "../components/AppMockup";

export function Hero({ release }: { release: ReleaseState }) {
  return (
    <section id="top" className="relative overflow-hidden pb-16 pt-28 sm:pt-36">
      <div className="pointer-events-none absolute inset-0 glow-accent" aria-hidden />
      <div className="pointer-events-none absolute inset-0 grid-lines" aria-hidden />

      <div className="container-x relative">
        <div className="mx-auto max-w-3xl text-center">
          <span className="eyebrow">
            <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden />
            {PRODUCT_TAGLINE}
          </span>

          <h1 className="mt-6 text-balance text-[2.5rem] font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            Where Did My <span className="text-gradient">Disk Space</span> Go?
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-relaxed text-muted sm:text-lg">
            Find out exactly what&apos;s taking up space on your computer. Scan any folder,
            visualize storage usage, and discover the files eating your disk.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <DownloadButton release={release} size="lg" className="w-full sm:w-auto" />
            <a href="#how-it-works" className="btn btn-secondary w-full px-6 py-3 text-base sm:w-auto">
              See How It Works
              <ArrowDown className="h-4 w-4" aria-hidden />
            </a>
          </div>

          <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-subtle">
            <li className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden />
              100% local scanning
            </li>
            <li>No account required</li>
            <li>Works offline</li>
            <li className="text-muted">
              <ReleaseHint release={release} />
            </li>
          </ul>
        </div>

        <div className="relative mt-14 animate-fade-up sm:mt-16">
          <div
            className="pointer-events-none absolute -inset-x-10 -top-10 bottom-10 -z-10 rounded-[3rem] blur-3xl"
            style={{ background: "rgba(34,211,238,0.09)" }}
            aria-hidden
          />
          <OverviewMockup />
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-xs text-subtle">
            <span>Real interface — treemap, folder sizes and largest files on one screen.</span>
            <a
              href={REPOSITORY_URL}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1.5 text-muted transition-colors hover:text-content"
            >
              <Github className="h-3.5 w-3.5" aria-hidden />
              Open source on GitHub
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
