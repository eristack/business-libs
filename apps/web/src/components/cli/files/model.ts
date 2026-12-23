import type { FileOrigin } from "@eristack/cli";
import type { App, AppChange } from "@/lib/cli/app";

export type FileMark = "added" | "changed" | "removed";

export type FileEntry = {
  path: string;
  name: string;
  layer: string;
  origin: FileOrigin | undefined;
  mark: FileMark | null;
  text: string;
};

export type FolderNode = {
  kind: "folder";
  name: string;
  path: string;
  fileCount: number;
  changedInside: boolean;
  children: TreeNode[];
};

export type FileNode = {
  kind: "file";
  name: string;
  path: string;
  layer: string;
  mark: FileMark | null;
};

export type TreeNode = FolderNode | FileNode;

export type TreeRow = {
  node: TreeNode;
  depth: number;
  open: boolean;
};

export const DEFAULT_FILE = "apps/api/src/app.ts";
export const FALLBACK_FILE = "eristack.json";

export function defaultFile(app: App): string {
  return app.files[DEFAULT_FILE] != null ? DEFAULT_FILE : FALLBACK_FILE;
}

export function fileText(path: string, app: App, before: App | null): string | undefined {
  return app.files[path] ?? before?.files[path];
}

export function originOf(path: string, app: App, before: App | null): FileOrigin | undefined {
  return app.origins[path] ?? before?.origins[path];
}

export function markOf(path: string, change: AppChange | null): FileMark | null {
  if (!change) return null;
  if (change.files.added.includes(path)) return "added";
  if (change.files.changed.includes(path)) return "changed";
  if (change.files.removed.includes(path)) return "removed";
  return null;
}

export function allPaths(app: App, change: AppChange | null): string[] {
  const paths = new Set(Object.keys(app.files));
  if (change) for (const path of change.files.removed) paths.add(path);
  return [...paths];
}

export function layersOf(paths: string[], app: App, before: App | null): string[] {
  const layers = new Set<string>();
  for (const path of paths) {
    const origin = originOf(path, app, before);
    if (!origin) continue;
    layers.add(origin.layer);
    for (const layer of origin.changedBy) layers.add(layer);
  }
  return [...layers].sort((a, b) => a.localeCompare(b));
}

export function matchesFind(
  entry: FileEntry,
  query: string,
  layer: string,
  onlyChanged: boolean,
): boolean {
  if (onlyChanged && !entry.mark) return false;
  if (layer && entry.origin?.layer !== layer && !entry.origin?.changedBy.includes(layer)) return false;
  if (query && !entry.path.toLowerCase().includes(query.toLowerCase())) return false;
  return true;
}

function sortNodes(nodes: TreeNode[]) {
  nodes.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  for (const node of nodes) if (node.kind === "folder") sortNodes(node.children);
}

function countFiles(node: FolderNode): number {
  let count = 0;
  for (const child of node.children) {
    count += child.kind === "file" ? 1 : child.fileCount;
  }
  return count;
}

function markFolders(node: FolderNode): boolean {
  let changed = false;
  for (const child of node.children) {
    if (child.kind === "file" ? child.mark : markFolders(child)) changed = true;
  }
  node.changedInside = changed;
  node.fileCount = countFiles(node);
  return changed;
}

export function buildTree(entries: FileEntry[]): TreeNode[] {
  const root: FolderNode = {
    kind: "folder",
    name: "",
    path: "",
    fileCount: 0,
    changedInside: false,
    children: [],
  };
  const folders = new Map<string, FolderNode>([["", root]]);

  const folderAt = (path: string, name: string, parent: FolderNode) => {
    const known = folders.get(path);
    if (known) return known;
    const node: FolderNode = {
      kind: "folder",
      name,
      path,
      fileCount: 0,
      changedInside: false,
      children: [],
    };
    folders.set(path, node);
    parent.children.push(node);
    return node;
  };

  for (const entry of entries) {
    const parts = entry.path.split("/");
    let parent = root;
    let walked = "";
    for (let i = 0; i < parts.length - 1; i += 1) {
      const name = parts[i]!;
      walked = walked ? `${walked}/${name}` : name;
      parent = folderAt(walked, name, parent);
    }
    parent.children.push({
      kind: "file",
      name: entry.name,
      path: entry.path,
      layer: entry.layer,
      mark: entry.mark,
    });
  }

  sortNodes(root.children);
  markFolders(root);
  return root.children;
}

export function ancestorsOf(path: string): string[] {
  const parts = path.split("/");
  const folders: string[] = [];
  let walked = "";
  for (let i = 0; i < parts.length - 1; i += 1) {
    walked = walked ? `${walked}/${parts[i]}` : parts[i]!;
    folders.push(walked);
  }
  return folders;
}

export function startsOpen(folder: FolderNode, openPath: string, changePaths: string[]): boolean {
  if (openPath === folder.path || openPath.startsWith(`${folder.path}/`)) return true;
  if (changePaths.some((path) => path === folder.path || path.startsWith(`${folder.path}/`))) return true;
  return folder.fileCount <= 12;
}

export function flattenTree(
  nodes: TreeNode[],
  isOpen: (folder: FolderNode) => boolean,
  depth = 0,
): TreeRow[] {
  const rows: TreeRow[] = [];
  for (const node of nodes) {
    if (node.kind === "file") {
      rows.push({ node, depth, open: false });
      continue;
    }
    const open = isOpen(node);
    rows.push({ node, depth, open });
    if (open) rows.push(...flattenTree(node.children, isOpen, depth + 1));
  }
  return rows;
}
