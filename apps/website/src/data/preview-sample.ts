import type { LargestFile, ScanNode } from "@space-holder/shared";

/**
 * Illustrative data for the marketing mockup only.
 *
 * The desktop app never ships sample data: this file is imported exclusively by
 * the website so the product screenshots on the landing page mirror the real
 * interface with realistic-looking numbers.
 */

const GB = 1_000_000_000;

interface Spec {
  name: string;
  ownSize: number;
  directFiles: number;
  children?: Spec[];
}

function build(spec: Spec, parentPath: string): ScanNode {
  const path = `${parentPath}\\${spec.name}`;
  const children = (spec.children ?? []).map((child) => build(child, path));
  const childSize = children.reduce((sum, child) => sum + child.size, 0);
  const childFiles = children.reduce((sum, child) => sum + child.fileCount, 0);
  const childDirs = children.reduce((sum, child) => sum + child.dirCount, 0);

  return {
    name: spec.name,
    path,
    ownSize: spec.ownSize,
    size: spec.ownSize + childSize,
    directFileCount: spec.directFiles,
    fileCount: spec.directFiles + childFiles,
    dirCount: children.length + childDirs,
    children,
    inaccessible: false,
  };
}

export const PREVIEW_ROOT: ScanNode = build(
  {
    name: "alex",
    ownSize: 0.2 * GB,
    directFiles: 14,
    children: [
      {
        name: "Videos",
        ownSize: 0.1 * GB,
        directFiles: 6,
        children: [
          { name: "Screen recordings", ownSize: 3.4 * GB, directFiles: 22 },
          { name: "Exports", ownSize: 2.1 * GB, directFiles: 9 },
          { name: "Clips", ownSize: 0.8 * GB, directFiles: 31 },
        ],
      },
      {
        name: "node_modules",
        ownSize: 0.05 * GB,
        directFiles: 88,
        children: [
          { name: "electron", ownSize: 2.6 * GB, directFiles: 1_840 },
          { name: "@types", ownSize: 1.1 * GB, directFiles: 920 },
          { name: "next", ownSize: 0.9 * GB, directFiles: 610 },
        ],
      },
      {
        name: "Docker",
        ownSize: 0.4 * GB,
        directFiles: 12,
        children: [
          { name: "overlay2", ownSize: 3.1 * GB, directFiles: 240 },
          { name: "volumes", ownSize: 1.2 * GB, directFiles: 65 },
        ],
      },
      {
        name: "Adobe",
        ownSize: 0.3 * GB,
        directFiles: 40,
        children: [
          { name: "Media Cache", ownSize: 2.4 * GB, directFiles: 512 },
          { name: "Preview Files", ownSize: 1.0 * GB, directFiles: 88 },
        ],
      },
      {
        name: "Chrome",
        ownSize: 0.1 * GB,
        directFiles: 24,
        children: [
          { name: "Default", ownSize: 1.6 * GB, directFiles: 410 },
          { name: "Service Worker", ownSize: 0.4 * GB, directFiles: 96 },
        ],
      },
      {
        name: "Documents",
        ownSize: 0.7 * GB,
        directFiles: 220,
        children: [
          { name: "Invoices", ownSize: 0.2 * GB, directFiles: 64 },
          { name: "Design", ownSize: 0.5 * GB, directFiles: 130 },
        ],
      },
      { name: "Downloads", ownSize: 1.9 * GB, directFiles: 184 },
      { name: "Music", ownSize: 0.6 * GB, directFiles: 96 },
      { name: "Pictures", ownSize: 1.2 * GB, directFiles: 940 },
    ],
  },
  "C:",
);

export const PREVIEW_FILES: LargestFile[] = [
  {
    name: "product-demo-4k.mov",
    path: "C:\\alex\\Videos\\Screen recordings\\product-demo-4k.mov",
    size: 1_840_000_000,
    extension: "mov",
    parentDir: "C:\\alex\\Videos\\Screen recordings",
    modifiedMs: Date.UTC(2025, 10, 2, 9, 14),
  },
  {
    name: "electron-v38.0.0-win32-x64.zip",
    path: "C:\\alex\\node_modules\\electron\\dist\\electron-v38.0.0-win32-x64.zip",
    size: 1_220_000_000,
    extension: "zip",
    parentDir: "C:\\alex\\node_modules\\electron\\dist",
    modifiedMs: Date.UTC(2025, 9, 21, 16, 48),
  },
  {
    name: "launch-film-final.mp4",
    path: "C:\\alex\\Videos\\Exports\\launch-film-final.mp4",
    size: 980_000_000,
    extension: "mp4",
    parentDir: "C:\\alex\\Videos\\Exports",
    modifiedMs: Date.UTC(2025, 8, 30, 11, 2),
  },
  {
    name: "cache-00034.blob",
    path: "C:\\alex\\Adobe\\Media Cache\\cache-00034.blob",
    size: 640_000_000,
    extension: "blob",
    parentDir: "C:\\alex\\Adobe\\Media Cache",
    modifiedMs: Date.UTC(2025, 10, 14, 8, 26),
  },
  {
    name: "disk-image-backup.iso",
    path: "C:\\alex\\Downloads\\disk-image-backup.iso",
    size: 470_000_000,
    extension: "iso",
    parentDir: "C:\\alex\\Downloads",
    modifiedMs: Date.UTC(2025, 6, 12, 19, 40),
  },
  {
    name: "brand-assets.sketch",
    path: "C:\\alex\\Documents\\Design\\brand-assets.sketch",
    size: 220_000_000,
    extension: "sketch",
    parentDir: "C:\\alex\\Documents\\Design",
    modifiedMs: Date.UTC(2025, 7, 4, 13, 11),
  },
];

export const PREVIEW_SCAN_TIME_MS = 3_820;
