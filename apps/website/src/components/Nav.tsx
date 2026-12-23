import { useEffect, useState } from "react";
import { Download, Github, Menu, X } from "lucide-react";
import { REPOSITORY_URL } from "@space-holder/shared";
import { Wordmark } from "./Logo";
import type { ReleaseState } from "../hooks/useWindowsRelease";

const LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#download", label: "Download" },
];

interface NavProps {
  release: ReleaseState;
}

export function Nav({ release }: NavProps) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const downloadHref = release.status === "available" ? release.downloadUrl ?? "#download" : "#download";
  const downloadLabel =
    release.status === "available" ? "Download" : "Download";
  const downloadNote =
    release.status === "available"
      ? "Get the Windows installer"
      : "Windows installer in progress";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled || open
          ? "border-b border-line bg-app/85 backdrop-blur-xl"
          : "border-b border-transparent"
      }`}
    >
      <div className="container-x flex h-[68px] items-center justify-between gap-4">
        <a href="#top" className="shrink-0" aria-label="Where Did My Disk Space Go? home">
          <Wordmark />
        </a>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-white/5 hover:text-content"
            >
              {link.label}
            </a>
          ))}
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noreferrer noopener"
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-white/5 hover:text-content"
          >
            <Github className="h-4 w-4" aria-hidden />
            GitHub
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={downloadHref}
            className="btn btn-primary hidden md:inline-flex"
            title={downloadNote}
          >
            <Download className="h-4 w-4" aria-hidden />
            {downloadLabel}
          </a>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line text-muted md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="h-4 w-4" aria-hidden /> : <Menu className="h-4 w-4" aria-hidden />}
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-nav" className="border-t border-line bg-app/95 px-5 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:bg-white/5 hover:text-content"
              >
                {link.label}
              </a>
            ))}
            <a
              href={REPOSITORY_URL}
              target="_blank"
              rel="noreferrer noopener"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:bg-white/5 hover:text-content"
            >
              <Github className="h-4 w-4" aria-hidden />
              GitHub
            </a>
            <a
              href={downloadHref}
              onClick={() => setOpen(false)}
              className="btn btn-primary mt-2"
              title={downloadNote}
            >
              <Download className="h-4 w-4" aria-hidden />
              Download for Windows
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
