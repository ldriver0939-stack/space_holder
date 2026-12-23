# AGENTS.md

Repository knowledge for future sessions. Read this before making changes.

## What this repo is

`where-did-my-disk-space-go` — a disk-space analyser product with two deliverables in one repo:

- `apps/website` — marketing site (React + Vite + Tailwind), deployed to Cloudflare Pages.
- `apps/desktop` — Tauri v2 app (React + Rust) that scans the real filesystem and ships Windows
  installers through GitHub Releases.

Shared TypeScript helpers live in `packages/shared`; the Rust scanning engine lives in
`packages/scanner-core` (crate `disk-scanner`, no Tauri dependency, so it is unit-testable).

## Commands

```bash
npm ci                                   # workspaces: apps/*, packages/*
npm run dev:website                       # Vite on port 12000
npm run dev:desktop                       # tauri dev, Vite on port 1420 (devUrl in tauri.conf.json)
npm run typecheck                         # tsc --noEmit in every workspace
npm test                                  # Vitest for packages/shared (19 tests)
npm run test:rust                         # cargo test for packages/scanner-core
npm run clippy:rust                       # -D warnings, both crates
npm run fmt:rust                          # rustfmt --check, both crates
npm run build:website                     # apps/website/dist
npm run build:desktop                     # apps/desktop/dist (frontend only)
npm run tauri -- build --bundles nsis     # Windows installer (Windows host only)
```

## Conventions and gotchas

- **TypeScript is strict** with `noUnusedLocals`, `noUnusedParameters` and
  `verbatimModuleSyntax`; use `import type` for type-only imports or the build fails.
- **`packages/shared` is consumed as TypeScript source** (`main`/`exports` point at `src/index.ts`).
  Do not add a build step for it; both Vite apps compile it directly.
- **Tailwind v4** with CSS-first tokens: colours such as `bg-surface`, `text-muted`, `border-line`
  are defined in `apps/*/src/styles/index.css` via `@theme`. Add new tokens there, not in a JS
  config.
- **Desktop dev vs release assets:** debug builds load `devUrl` (http://localhost:1420); release
  builds embed `apps/desktop/dist`. If a debug run shows "Connection refused", serve `dist` on 1420
  or use `npm run dev:desktop`. WebKit caches `http://localhost:1420` responses (Python's
  `http.server` sends no cache headers), so after rebuilding the frontend either clear
  `~/.cache/com.wheredidmydiskspacego.app` or use the Vite dev server.
- **`custom-protocol` feature is required for production:** Tauri computes `dev = !custom_protocol`,
  so a release binary built without it still loads `devUrl`. `tauri build` enables it; plain
  `cargo build --release` needs `--features custom-protocol`.
- **Rust:** run `cargo fmt` before committing; CI fails on `cargo fmt --check` and on clippy
  warnings. `ScanError` must stay `Clone` because it is emitted as an event payload.
- **Symlinks** are never followed and never counted as files or bytes; they are reported through
  `ScanIssue`s and `skipped_entries`. Do not "fix" this by following links — it can duplicate data
  or loop.
- **Scanner state machine** (`ScannerState` in `src-tauri/src/lib.rs`) allows only one concurrent
  scan and returns a `busy` error otherwise.
- **Download URLs** are resolved at page load from the GitHub API; `stableAssetName` in
  `packages/shared/src/download.ts` is the fallback alias the release workflow uploads. Never
  hard-code a versioned installer filename in the site.
- **Release version source of truth:** `apps/desktop/src-tauri/tauri.conf.json` → `version`. The
  release workflow refuses to publish when the pushed tag disagrees.
- **npm may block install scripts** (`npm warn install-scripts`); `esbuild`/`vitest` still work
  because their binaries are already present. If a fresh install breaks, run
  `npm install-scripts approve` for the listed packages.

## Testing notes

- Rust tests use `tempfile` directories and never touch real user data. Permission-denied tests
  only assert when not running as root.
- `packages/shared` tests cover formatting, sorting, filtering, treemap geometry (area
  proportionality, no overlap) and release URL helpers.
- The UI was verified end-to-end under Xvfb: native folder picker → Rust scan → events → overview,
  explorer, largest files, settings, light/dark themes. The picker needs a real desktop session;
  headless GTK starts in "Recent" with an empty list, so click "Home" first, then pick a folder.
