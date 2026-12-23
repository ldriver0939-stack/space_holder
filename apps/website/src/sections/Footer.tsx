import { Github } from "lucide-react";
import { PRODUCT_NAME, REPOSITORY_URL } from "@space-holder/shared";
import { Wordmark } from "../components/Logo";

const YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="border-t border-line py-12">
      <div className="container-x">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <a href="#top" aria-label="Back to top">
              <Wordmark />
            </a>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              A privacy-first disk usage analyser for Windows. Scan any folder, see where the space
              went, decide what to do about it yourself.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-3">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-subtle">
                Product
              </h2>
              <ul className="mt-3 space-y-2">
                <li>
                  <a href="#features" className="text-muted hover:text-content">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="text-muted hover:text-content">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="#download" className="text-muted hover:text-content">
                    Download
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-subtle">
                Resources
              </h2>
              <ul className="mt-3 space-y-2">
                <li>
                  <a
                    href={REPOSITORY_URL}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 text-muted hover:text-content"
                  >
                    <Github className="h-3.5 w-3.5" aria-hidden />
                    GitHub repository
                  </a>
                </li>
                <li>
                  <a href="#privacy" className="text-muted hover:text-content">
                    Privacy
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-subtle">
                Privacy
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                Scans run locally. No file contents, folder names or paths are uploaded, and there is
                no telemetry or account system.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-line pt-6 text-xs text-subtle sm:flex-row sm:items-center">
          <p>
            © {YEAR} {PRODUCT_NAME} contributors. Released under the MIT licence.
          </p>
          <p>Built with React, Tauri and Rust.</p>
        </div>
      </div>
    </footer>
  );
}
