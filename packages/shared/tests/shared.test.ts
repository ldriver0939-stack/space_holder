import { describe, expect, it } from "vitest";
import {
  PLATFORM_DOWNLOADS,
  REPOSITORY_OWNER,
  REPOSITORY_NAME,
  filterFiles,
  formatBytes,
  formatCount,
  formatDuration,
  formatPercent,
  hasPlatformAsset,
  latestDownloadUrl,
  pickAssetName,
  sortFiles,
  sortNodes,
  squarify,
  treemapItems,
  uniqueExtensions,
  type LargestFile,
  type ScanNode,
} from "../src/index";

function node(overrides: Partial<ScanNode> & { name: string; size: number }): ScanNode {
  return {
    path: `C:\\demo\\${overrides.name}`,
    ownSize: 0,
    directFileCount: 0,
    fileCount: 0,
    dirCount: 0,
    children: [],
    inaccessible: false,
    ...overrides,
  };
}

function file(name: string, size: number, modifiedMs?: number): LargestFile {
  return {
    name,
    path: `C:\\demo\\${name}`,
    size,
    extension: name.includes(".") ? name.split(".").pop()!.toLowerCase() : "",
    parentDir: "C:\\demo",
    modifiedMs,
  };
}

describe("format helpers", () => {
  it("formats byte counts with base-1000 units", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(999)).toBe("999 B");
    expect(formatBytes(1_500)).toBe("1.50 KB");
    expect(formatBytes(26_850_000_000)).toBe("26.9 GB");
    expect(formatBytes(-1)).toBe("—");
    expect(formatBytes(Number.NaN)).toBe("—");
  });

  it("formats counts, percentages and durations", () => {
    expect(formatCount(12345)).toBe("12,345");
    expect(formatPercent(0.5)).toBe("50.0%");
    expect(formatPercent(0.00001)).toBe("< 0.1%");
    expect(formatDuration(420)).toBe("420 ms");
    expect(formatDuration(3_800)).toBe("3.8s");
    expect(formatDuration(75_000)).toBe("1m 15s");
  });
});

describe("sortNodes", () => {
  const nodes = [node({ name: "beta", size: 300 }), node({ name: "alpha", size: 100 }), node({ name: "gamma", size: 200 })];

  it("sorts by size descending by default", () => {
    expect(sortNodes(nodes, "size-desc").map((n) => n.name)).toEqual(["beta", "gamma", "alpha"]);
  });

  it("sorts by size ascending", () => {
    expect(sortNodes(nodes, "size-asc").map((n) => n.name)).toEqual(["alpha", "gamma", "beta"]);
  });

  it("sorts by name in both directions", () => {
    expect(sortNodes(nodes, "name-asc").map((n) => n.name)).toEqual(["alpha", "beta", "gamma"]);
    expect(sortNodes(nodes, "name-desc").map((n) => n.name)).toEqual(["gamma", "beta", "alpha"]);
  });

  it("does not mutate the input array", () => {
    const copy = [...nodes];
    sortNodes(nodes, "name-asc");
    expect(nodes).toEqual(copy);
  });
});

describe("sortFiles and filterFiles", () => {
  const files = [
    file("a.mp4", 500, 30),
    file("b.zip", 900, 10),
    file("c.mp4", 100, 20),
  ];

  it("sorts by size both ways", () => {
    expect(sortFiles(files, { field: "size", direction: "desc" }).map((f) => f.name)).toEqual([
      "b.zip",
      "a.mp4",
      "c.mp4",
    ]);
    expect(sortFiles(files, { field: "size", direction: "asc" }).map((f) => f.name)).toEqual([
      "c.mp4",
      "a.mp4",
      "b.zip",
    ]);
  });

  it("sorts by modification date", () => {
    expect(sortFiles(files, { field: "modified", direction: "desc" }).map((f) => f.name)).toEqual([
      "a.mp4",
      "c.mp4",
      "b.zip",
    ]);
  });

  it("filters by file type and search text", () => {
    expect(filterFiles(files, { extension: "mp4" }).map((f) => f.name)).toEqual(["a.mp4", "c.mp4"]);
    expect(filterFiles(files, { query: "b." }).map((f) => f.name)).toEqual(["b.zip"]);
    expect(filterFiles(files, { query: "  " })).toHaveLength(3);
    expect(filterFiles(files, { query: "nope" })).toHaveLength(0);
  });

  it("lists distinct extensions in alphabetical order", () => {
    expect(uniqueExtensions(files)).toEqual(["mp4", "zip"]);
  });
});

describe("treemapItems", () => {
  const direct = node({ name: "direct", ownSize: 50, directFileCount: 2, size: 50 });
  const child = node({ name: "child", size: 950 });

  it("includes children plus a bucket for directly stored files", () => {
    const parent = node({ name: "parent", size: 1000, ownSize: 50, directFileCount: 2, children: [child] });
    const items = treemapItems(parent);
    expect(items.map((item) => item.label)).toEqual(["child", "2 files"]);
    expect(items.reduce((sum, item) => sum + item.value, 0)).toBe(1000);
    expect(items.find((item) => item.isFiles)?.id).toBe(`${parent.path}::files`);
    expect(treemapItems(direct)).toHaveLength(1);
  });

  it("omits the direct-files bucket when a folder holds no files itself", () => {
    const parent = node({ name: "parent", size: 950, children: [child] });
    expect(treemapItems(parent)).toHaveLength(1);
  });
});

describe("squarify", () => {
  const bounds = { x: 0, y: 0, w: 400, h: 200 };
  const items = [
    { id: "a", label: "a", value: 500 },
    { id: "b", label: "b", value: 300 },
    { id: "c", label: "c", value: 150 },
    { id: "d", label: "d", value: 50 },
  ];

  it("fills the bounds without leaving the area", () => {
    const rects = squarify(items, bounds);
    const area = rects.reduce((sum, rect) => sum + rect.w * rect.h, 0);
    expect(area).toBeCloseTo(bounds.w * bounds.h, 5);
    for (const rect of rects) {
      expect(rect.x).toBeGreaterThanOrEqual(-1e-6);
      expect(rect.y).toBeGreaterThanOrEqual(-1e-6);
      expect(rect.x + rect.w).toBeLessThanOrEqual(bounds.w + 1e-6);
      expect(rect.y + rect.h).toBeLessThanOrEqual(bounds.h + 1e-6);
    }
  });

  it("gives every item an area proportional to its value", () => {
    const rects = squarify(items, bounds);
    const total = items.reduce((sum, item) => sum + item.value, 0);
    const totalArea = bounds.w * bounds.h;
    for (const item of items) {
      const rect = rects.find((candidate) => candidate.id === item.id)!;
      expect(rect.w * rect.h).toBeCloseTo((item.value / total) * totalArea, 5);
      expect(rect.share).toBeCloseTo(item.value / total, 10);
    }
  });

  it("returns nothing for empty input or empty bounds", () => {
    expect(squarify([], bounds)).toEqual([]);
    expect(squarify(items, { x: 0, y: 0, w: 0, h: 0 })).toEqual([]);
    expect(squarify([{ id: "z", label: "z", value: 0 }], bounds)).toEqual([]);
  });

  it("never produces overlapping rectangles", () => {
    const rects = squarify(items, bounds);
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        const a = rects[i];
        const b = rects[j];
        const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        expect(overlapX > 1e-6 && overlapY > 1e-6).toBe(false);
      }
    }
  });
});

describe("release helpers", () => {
  const windows = PLATFORM_DOWNLOADS.windows;

  it("detects versioned and stable Windows assets", () => {
    expect(hasPlatformAsset(windows, ["WhereDidMyDiskSpaceGo_1.0.0_x64-setup.exe"])).toBe(true);
    expect(hasPlatformAsset(windows, [windows.stableAssetName])).toBe(true);
    expect(hasPlatformAsset(windows, ["something-else.zip"])).toBe(false);
  });

  it("prefers the stable alias when both names exist", () => {
    const names = ["WhereDidMyDiskSpaceGo_1.0.0_x64-setup.exe", windows.stableAssetName];
    expect(pickAssetName(windows, names)).toBe(windows.stableAssetName);
    expect(pickAssetName(windows, ["nothing"])).toBeNull();
  });

  it("builds the stable latest-download URL", () => {
    expect(latestDownloadUrl("WhereDidMyDiskSpaceGo_x64-setup.exe")).toBe(
      `https://github.com/${REPOSITORY_OWNER}/${REPOSITORY_NAME}/releases/latest/download/WhereDidMyDiskSpaceGo_x64-setup.exe`,
    );
  });
});
