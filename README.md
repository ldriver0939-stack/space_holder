# Where Did My Disk Space Go?

**Find out what's eating your storage.**

Select a folder and instantly discover which subfolders and files consume the most disk space.
The product has two parts that live in this one repository:

- a **marketing website** (React + Vite + Tailwind) deployed to Cloudflare Pages, and
- a **desktop application** (React + Tauri v2 + Rust) that scans the real filesystem and ships as a
  Windows installer through GitHub Releases.

Everything the desktop app does happens locally. There is no account system, no backend, no
telemetry, and no network access at runtime.

---

## Table of contents

1. [What the product does](#what-the-product-does)
2. [Technology stack](#technology-stack)
3. [Repository structure](#repository-structure)
4. [Prerequisites](#prerequisites)
5. [Install dependencies](#install-dependencies)
6. [Run the website](#run-the-website)
7. [Run the desktop app](#run-the-desktop-app)
8. [Build the Windows installer](#build-the-windows-installer)
9. [Tests and quality checks](#tests-and-quality-checks)
10. [Deploy the website to Cloudflare Pages](#deploy-the-website-to-cloudflare-pages)
11. [GitHub Actions](#github-actions)
12. [Publish a new release](#publish-a-new-release)
13. [Update the website download link](#update-the-website-download-link)
14. [macOS and Linux support](#macos-and-linux-support)
15. [How the scanner works](#how-the-scanner-works)
16. [Privacy and security](#privacy-and-security)
17. [Troubleshooting](#troubleshooting)

---

## What the product does

The desktop app lets you pick any folder you can read, then answers one question: where did the
space go?

- **Folder size visualization** — a treemap where every tile is a folder or a group of files,
  sized proportionally to how much space it uses.
- **Smart folder sorting** — largest first by default, with smallest-first and A–Z orderings.
- **Interactive folder tree** — cumulative sizes, share of the parent folder, file counts, and
  drill-down into any subfolder.
- **Largest files** — a sortable, searchable table of the biggest files with type, location and
  last-modified date, plus a button that opens the containing folder in your file manager.
- **Scan progress and cancellation** — live counters while the Rust scanner walks the tree, and a
  cancel button that stops it immediately.
- **Privacy first** — the scan never uploads anything, never reads file contents, and never
  deletes or modifies files.

The app is an analysis tool. It never cleans up files for you.

## Technology stack

| Layer | Choice |
| --- | --- |
| Website | React 19, TypeScript, Vite 7, Tailwind CSS 4, Lucide icons |
| Desktop UI | React 19, TypeScript, Vite 7, Tailwind CSS 4, Lucide icons |
| Desktop shell | Tauri v2 (Rust), `tauri-plugin-dialog`, `tauri-plugin-opener` |
| Scanner | Rust crate `disk-scanner` in `packages/scanner-core` |
| Shared code | TypeScript package `@space-holder/shared` (types, formatting, treemap layout, release config) |
| Hosting | Cloudflare Pages (website), GitHub Releases (installers) |
| Automation | GitHub Actions (CI, website deploy, Windows release) |

## Repository structure

```
.
├── apps/
│   ├── website/                 # marketing site, deployed to Cloudflare Pages
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── components/      # Nav, mockups, buttons
│   │   │   ├── sections/        # Hero, Features, Showcase, HowItWorks, Privacy, Download, Footer
│   │   │   ├── hooks/           # useWindowsRelease (reads the latest GitHub release)
│   │   │   ├── data/            # sample data used only to draw preview mockups
│   │   │   └── styles/
│   │   ├── index.html
│   │   └── vite.config.ts
│   └── desktop/                 # Tauri v2 desktop application
│       ├── src/
│       │   ├── components/      # Logo, Button, Panel, Treemap, FolderList, FileList, ...
│       │   ├── features/        # OverviewView, ExplorerView, LargestFilesView, SettingsView
│       │   ├── hooks/           # useSettings, useScanController
│       │   ├── services/        # Tauri backend bridge, persisted preferences
│       │   └── types/  styles/
│       ├── src-tauri/
│       │   ├── src/
│       │   │   ├── lib.rs       # Tauri commands (start_scan, cancel_scan, app_info) + run()
│       │   │   ├── main.rs
│       │   ├── capabilities/    # minimum permissions granted to the main window
│       │   ├── icons/
│       │   ├── Cargo.toml
│       │   └── tauri.conf.json
│       └── vite.config.ts
├── packages/
│   ├── shared/                  # types + pure helpers used by both apps
│   └── scanner-core/            # Rust scanning engine + its tests
├── .github/workflows/
│   ├── ci.yml                   # typecheck, tests, clippy, builds
│   ├── deploy-website.yml       # Cloudflare Pages deploy
│   └── release-desktop.yml      # tag → Windows installer → GitHub Release
├── package.json                 # npm workspaces root
└── README.md
```

Both apps build independently: the website never imports Tauri code, and the desktop app embeds its
own frontend build.

## Prerequisites

| Tool | Version | Needed for |
| --- | --- | --- |
| Node.js | 20 or newer (24 works) | both apps |
| npm | 10 or newer | workspaces |
| Rust (stable) | 1.77+ (install via [rustup](https://rustup.rs)) | desktop app |
| Platform build tools | see below | desktop app |

Platform build tools for Tauri v2:

- **Windows** — Visual Studio Build Tools with the "Desktop development with C++" workload, plus
  WebView2 (preinstalled on Windows 10/11). NSIS installers are produced automatically; the Tauri
  CLI downloads NSIS on first use.
- **Linux** — `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`,
  `librsvg2-dev`, `patchelf`, `build-essential`, `libssl-dev`, `libxdo-dev`.
- **macOS** — Xcode command line tools.

Building a Windows installer requires Windows. Linux and macOS cannot cross-compile the NSIS
installer.

## Install dependencies

From the repository root:

```bash
npm ci        # or: npm install
```

This installs the workspaces `apps/website`, `apps/desktop`, `packages/shared` and
`packages/scanner-core` (Rust crates are fetched by Cargo when you build).

## Run the website

```bash
npm run dev:website      # http://localhost:12000
npm run build:website    # production build into apps/website/dist
npm run preview:website  # serve the production build locally
```

The website has no build-time dependency on Rust or Tauri.

## Run the desktop app

```bash
npm run dev:desktop      # Tauri dev window with hot reload (starts Vite on port 1420)
```

The desktop Vite server uses port **1420** because that is the `devUrl` configured in
`apps/desktop/src-tauri/tauri.conf.json`. The website dev server uses 12000 to stay out of the way.

To work on the UI without a Rust toolchain, run `npm run dev:web --workspace @space-holder/desktop`
and open http://localhost:1420 in a browser. The UI renders its empty states there; scanning needs
the Tauri window because the scanner is a native Rust command.

Useful Cargo shortcuts (from `apps/desktop/src-tauri`):

```bash
cargo build                                        # debug build, loads the Vite dev server
cargo build --release --features custom-protocol   # production build, embeds ../dist
cargo clippy --all-targets -- -D warnings
cargo fmt -- --check
```

The `custom-protocol` feature is what switches the app from the dev server to the bundled
frontend. `tauri build` enables it for you; a bare `cargo build --release` without it produces a
binary that still looks for `devUrl`.

## Build the Windows installer

On a Windows machine with the prerequisites installed:

```bash
npm ci
npm run tauri:build --workspace @space-holder/desktop -- --bundles nsis
```

The installer is written to:

```
apps/desktop/src-tauri/target/release/bundle/nsis/WhereDidMyDiskSpaceGo_1.0.0_x64-setup.exe
```

The `_1.0.0_` part comes from `version` in `apps/desktop/src-tauri/tauri.conf.json`. The release
workflow renames a copy to `WhereDidMyDiskSpaceGo_x64-setup.exe` so the website can use a stable
`/releases/latest/download/...` URL.

On Linux/macOS the same command produces `.AppImage`/`.deb` or `.dmg` bundles instead.

## Tests and quality checks

```bash
npm run typecheck                     # every workspace
npm test                              # shared package unit tests (Vitest)
cargo test --manifest-path packages/scanner-core/Cargo.toml
cargo clippy --manifest-path packages/scanner-core/Cargo.toml --all-targets -- -D warnings
cargo fmt --manifest-path packages/scanner-core/Cargo.toml -- --check
```

The Rust test suite covers the scanner against temporary directories: nested trees, cumulative
sizes, single-child chains, empty folders, permission-denied folders, vanishing files, symbolic
links (including loops), cancellation, progress reporting and invalid paths. Tests never touch real
user data.

## Deploy the website to Cloudflare Pages

The site is a static Vite build. Cloudflare only ever sees `apps/website/dist`, so the desktop app
and Rust toolchain are not part of any deploy.

### Option A — Git integration (simplest)

1. Create a Cloudflare Pages project named `where-did-my-disk-space-go` (any name works; keep it in
   sync with `CLOUDFLARE_PAGES_PROJECT` if you use the workflow).
2. Connect the GitHub repository.
3. Use these build settings:

   | Setting | Value |
   | --- | --- |
   | Framework preset | None |
   | Root directory | *(repository root — leave empty)* |
   | Build command | `npm ci && npm run build --workspace @space-holder/website` |
   | Build output directory | `apps/website/dist` |
   | Environment variables | `NODE_VERSION=20` (recommended) |

   The root directory must be the repo root because the website depends on the
   `@space-holder/shared` workspace package. Building from `apps/website` alone would miss that
   dependency.
4. Production branch: `main`. Every pull request gets a preview deployment automatically.

### Option B — GitHub Actions (`.github/workflows/deploy-website.yml`)

The workflow always typechecks and builds the site. To publish it, add:

| Kind | Name | Value |
| --- | --- | --- |
| Secret | `CLOUDFLARE_API_TOKEN` | API token with the **Cloudflare Pages: Edit** permission |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account id |
| Variable (optional) | `CLOUDFLARE_PAGES_PROJECT` | Pages project name, defaults to `where-did-my-disk-space-go` |

Without the secrets the workflow still runs, notices that the deploy is skipped, and passes — so
pull requests from forks never fail. No other Cloudflare credentials are required.

The site is a single-page document, so no SPA rewrite rule is needed. If you ever add client-side
routing, add a `_redirects` file in `apps/website/public` containing
`/*  /index.html  200`.

## GitHub Actions

| Workflow | Trigger | What it does |
| --- | --- | --- |
| `ci.yml` | pushes to `main`, pull requests | typechecks both apps, runs Vitest, runs `cargo fmt --check`, `cargo clippy -D warnings`, scanner tests, builds the website and the desktop binary |
| `deploy-website.yml` | website-related pushes to `main`, PRs touching the website | builds the site, uploads `website-dist`, deploys to Cloudflare Pages when secrets exist (preview deployment for PRs) |
| `release-desktop.yml` | push of a `v*` tag, or manual dispatch | builds and tests everything, produces the NSIS installer, publishes a GitHub Release |

`release-desktop.yml` runs with `permissions: contents: write` so it can create the release. It
fails before publishing if the tag and `tauri.conf.json` version disagree, or if the build or tests
fail — a broken build can never produce a release.

## Publish a new release

1. Bump the version in `apps/desktop/src-tauri/tauri.conf.json` (this drives the installer name).
2. Optionally bump the `version` fields in the workspace `package.json` files to match.
3. Commit and push to `main`.
4. Tag and push:

   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

5. Watch the **Release desktop app** workflow. When it finishes, the release contains:

   - `WhereDidMyDiskSpaceGo_1.0.0_x64-setup.exe` — the user-facing installer
   - `WhereDidMyDiskSpaceGo_x64-setup.exe` — stable alias that keeps `latest/download` working

No website deploy is needed: the site reads the latest release from the GitHub API when a visitor
loads it.

## Update the website download link

Normally you don't have to do anything. The download section calls
`https://api.github.com/repos/<owner>/<repo>/releases/latest`, picks the Windows asset, and links to
`https://github.com/<owner>/<repo>/releases/latest/download/<real-asset-name>`. If no release (or no
Windows asset) exists, the page shows the "First release in progress" state instead of a dead
button.

Manual configuration lives in `packages/shared/src/download.ts`:

```ts
export const REPOSITORY_OWNER = "ldriver0939-stack";
export const REPOSITORY_NAME = "space_holder";
```

Update those two values if the repository is renamed or transferred, and adjust
`PLATFORM_DOWNLOADS` when another platform becomes available (`available: true` plus the asset name
pattern). The release workflow uploads the stable Windows alias
`WhereDidMyDiskSpaceGo_x64-setup.exe`, so a hard-coded fallback URL always resolves.

## macOS and Linux support

The repository is already set up for other platforms:

- `bundle.targets` is `"all"`, so the Tauri CLI picks the right bundle per operating system.
- `packages/shared/src/download.ts` contains entries for macOS (`.dmg`) and Linux
  (`.AppImage`/`.deb`); they are marked `available: false`, which the site renders as "Planned".
- `release-desktop.yml` contains a `unix` job that builds Linux and macOS bundles. It only runs
  when the repository variable `BUILD_UNIX` is set to `true`, so the first Windows release is not
  blocked by unsigned macOS artifacts.

To enable them: add Apple signing/notarisation credentials for macOS, set `BUILD_UNIX=true`, tag a
release, then flip `available` to `true` for those platforms in `download.ts`.

## How the scanner works

`packages/scanner-core` is a reusable Rust library (crate name `disk-scanner`, no Tauri
dependency), so it can be unit tested and reused by future frontends.

- It walks directories iteratively with an explicit stack (no recursion depth limits), reading only
  metadata — file contents are never opened.
- Sizes are cumulative: a folder's size is its own files plus everything below it.
- Symbolic links are never followed and never counted as files or bytes (their length is just the
  target path). They are reported as skipped entries, so loops and cycles cannot hang a scan.
- Unreadable entries (permission denied, vanished files, invalid names) are counted and reported as
  `ScanIssue`s; the scan continues instead of failing.
- Progress callbacks fire every N entries with phase (`Walking`, `Finalising`), file/folder counts,
  bytes seen and the current directory, and the scanner checks a cancellation flag on every batch.
- The result is a `ScanResult` tree (`ScanNode` with children, `ownSize`, `fileCount`, `dirCount`)
  plus a bounded list of the largest files.

`apps/desktop/src-tauri/src/lib.rs` exposes this to the webview:

| Command / event | Purpose |
| --- | --- |
| `start_scan` (command) | validates the path, registers the scan, starts a worker thread |
| `cancel_scan` (command) | sets the cancellation flag of the running scan |
| `app_info` (command) | app version, Tauri version, platform and architecture |
| `scan-progress` (event) | throttled progress payloads |
| `scan-complete` / `scan-failed` / `scan-cancelled` (events) | terminal states |

The native folder picker and "reveal file in folder" come from the `@tauri-apps/plugin-dialog` and
`@tauri-apps/plugin-opener` frontend plugins, gated by the capability file.

The frontend calls only these commands. It has no general filesystem access: the capability file
grants `core:default`, `dialog:allow-open`, `opener:allow-reveal-item-in-dir` and window theming
only.

## Privacy and security

- No network calls from the desktop app. The CSP allows only `self` and the Tauri IPC origins.
- File contents are never read; only names, sizes and modification times.
- Nothing is persisted except UI preferences (theme, sorting, page size), stored locally in
  `localStorage`. Scan results live in memory and disappear when the app closes.
- Paths are validated in Rust before scanning, so the frontend cannot make Rust read a path the
  user never selected.
- No shell execution, no arbitrary file writes, no automatic deletion of files.
- Website: the only external requests are the GitHub API call for release information and the
  GitHub links themselves.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `npm run dev:desktop` shows a white window with "Connection refused" | The Vite dev server is not running. Start `npm run dev:desktop` (it launches Vite) or run the halves separately: `npm run dev:web --workspace @space-holder/desktop`, then `cargo run`. |
| Linux build fails on `webkit2gtk` / `glib-sys` | Install the Linux packages listed in [Prerequisites](#prerequisites). |
| `cargo` not found | Install Rust with rustup and restart the shell. |
| Installer build fails on Windows with a WiX/NSIS error | Build only the NSIS target: `npm run tauri:build --workspace @space-holder/desktop -- --bundles nsis`. |
| Release workflow fails with "version does not match tag" | Bump `version` in `apps/desktop/src-tauri/tauri.conf.json` to match the tag, commit, then re-tag. |
| Website shows "First release in progress" | Expected until the first `v*` tag publishes a release with a Windows installer asset. |
| Cloudflare deploy step skipped | Add the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets (see [Deploy the website](#deploy-the-website-to-cloudflare-pages)). |
| Workflow jobs fail within seconds, with no logs and no runner assigned | GitHub Actions is not available for the repository: enable Actions under **Settings → Actions → General**, and check the account's Actions minutes/billing. Private repositories consume included minutes; public repositories are free. |
| Production binary shows "Could not connect to localhost" | It was built without the `custom-protocol` feature. Use `npm run tauri -- build` or add `--features custom-protocol`. |

## License

MIT — see [LICENSE](LICENSE).
