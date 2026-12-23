import type {
  FileSortField,
  FolderSortMode,
  LargestFile,
  ScanNode,
  SortState,
} from "./types";
import { fileExtension } from "./format";

export function sortNodes(nodes: ScanNode[], mode: FolderSortMode): ScanNode[] {
  const copy = [...nodes];
  switch (mode) {
    case "size-asc":
      return copy.sort((a, b) => a.size - b.size || a.name.localeCompare(b.name));
    case "name-asc":
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    case "name-desc":
      return copy.sort((a, b) => b.name.localeCompare(a.name));
    case "size-desc":
    default:
      return copy.sort((a, b) => b.size - a.size || a.name.localeCompare(b.name));
  }
}

export function findNodeByPath(root: ScanNode, path: string): ScanNode | null {
  if (root.path === path) return root;
  const stack: ScanNode[] = [root];
  while (stack.length > 0) {
    const node = stack.pop() as ScanNode;
    if (node.path === path) return node;
    for (const child of node.children) stack.push(child);
  }
  return null;
}

/** Nodes from the root down to `path`, inclusive. Empty when the path is unknown. */
export function pathToNode(root: ScanNode, path: string): ScanNode[] {
  const stack: Array<{ node: ScanNode; trail: ScanNode[] }> = [{ node: root, trail: [root] }];
  while (stack.length > 0) {
    const { node, trail } = stack.pop() as { node: ScanNode; trail: ScanNode[] };
    if (node.path === path) return trail;
    for (const child of node.children) {
      stack.push({ node: child, trail: [...trail, child] });
    }
  }
  return [];
}

/** Every folder below `root` (excluding the root itself), sorted largest first. */
export function collectFolders(root: ScanNode): ScanNode[] {
  const folders: ScanNode[] = [];
  const stack: ScanNode[] = [...root.children];
  while (stack.length > 0) {
    const node = stack.pop() as ScanNode;
    folders.push(node);
    for (const child of node.children) stack.push(child);
  }
  return folders.sort((a, b) => b.size - a.size);
}

export function childShare(child: ScanNode, parent: ScanNode): number {
  if (!parent.size) return 0;
  return child.size / parent.size;
}

export interface FileFilter {
  query?: string;
  extension?: string | null;
}

export function filterFiles(files: LargestFile[], filter: FileFilter): LargestFile[] {
  const query = filter.query?.trim().toLowerCase() ?? "";
  const extension = filter.extension?.trim().toLowerCase() ?? "";
  if (!query && !extension) return files;

  return files.filter((file) => {
    if (extension && file.extension !== extension) return false;
    if (!query) return true;
    return (
      file.name.toLowerCase().includes(query) ||
      file.path.toLowerCase().includes(query)
    );
  });
}

export function sortFiles(files: LargestFile[], sort: SortState): LargestFile[] {
  const factor = sort.direction === "asc" ? 1 : -1;
  const copy = [...files];
  copy.sort((a, b) => compareFiles(a, b, sort.field) * factor || a.path.localeCompare(b.path));
  return copy;
}

function compareFiles(a: LargestFile, b: LargestFile, field: FileSortField): number {
  switch (field) {
    case "name":
      return a.name.localeCompare(b.name);
    case "extension":
      return a.extension.localeCompare(b.extension) || a.name.localeCompare(b.name);
    case "modified":
      return (a.modifiedMs ?? 0) - (b.modifiedMs ?? 0);
    case "size":
    default:
      return a.size - b.size;
  }
}

/** Distinct extensions present in the file list, largest total first. */
export function extensionBreakdown(files: LargestFile[]): Array<{ extension: string; count: number; size: number }> {
  const map = new Map<string, { extension: string; count: number; size: number }>();
  for (const file of files) {
    const key = file.extension || "";
    const current = map.get(key) ?? { extension: key, count: 0, size: 0 };
    current.count += 1;
    current.size += file.size;
    map.set(key, current);
  }
  return [...map.values()].sort((a, b) => b.size - a.size);
}

export function totalFileCount(node: ScanNode): number {
  return node.fileCount;
}

export function uniqueExtensions(files: LargestFile[]): string[] {
  const set = new Set<string>();
  for (const file of files) {
    const extension = file.extension || fileExtension(file.name);
    if (extension) set.add(extension);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

export interface TreemapItem {
  id: string;
  label: string;
  value: number;
  isFiles: boolean;
}

/**
 * Children of a folder plus a synthetic bucket for the files stored directly in
 * that folder, so the treemap always fills the whole rectangle.
 */
export function treemapItems(node: ScanNode): TreemapItem[] {
  const items: TreemapItem[] = node.children
    .filter((child) => child.size > 0)
    .map((child) => ({ id: child.path, label: child.name, value: child.size, isFiles: false }));

  if (node.ownSize > 0) {
    items.push({
      id: `${node.path}::files`,
      label: node.directFileCount === 1 ? "1 file" : `${node.directFileCount} files`,
      value: node.ownSize,
      isFiles: true,
    });
  }

  return items.sort((a, b) => b.value - a.value);
}
